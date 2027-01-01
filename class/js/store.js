/* ============================================================
   노현주 선생님 자료실 · 과제 & 시험 — 저장소 어댑터
   ------------------------------------------------------------
   · supabase/config.js 의 SUPABASE_URL · SUPABASE_ANON_KEY 가 비어 있으면
     → 데모 모드 (localStorage, 브라우저에만 저장)
   · 두 값이 채워져 있으면
     → Supabase 모드 (REST + Auth + Storage) 로 자동 전환
   앱(app.js)은 아래 window.LMS API만 호출하므로 모드에 상관없이 같은 코드로 동작합니다.
   ============================================================ */
(function () {
  'use strict';

  var CFG = Object.assign({ BUCKET: 'homework-photos' }, window.HYEONJU_LMS_CONFIG || {});
  var SUPABASE_URL = String(CFG.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  var SUPABASE_KEY = String(CFG.SUPABASE_ANON_KEY || '').trim();
  var IS_SUPABASE = !!(SUPABASE_URL && SUPABASE_KEY);

  var DEMO_KEY = 'hyeonju-lms-demo-v2';
  var DEMO_VERSION = 18; /* v3.11: smsLogs(문자 발송 내역)·homeworkChecks.wrongStatus(오답 3상태) · v3.10: homeworkChecks(숙제 체크) · v3.9: classMaterials(강좌 추가자료·시험대비 자료함) · v3.8.1: exams.extraMaterials · v3.4: attendance · v3.2: parentPhone2 · v3.1: isPublished · v3.0: examSessions */
  /* 교재별 전체 단원 수 (v2 진도 단원 스위치 · 복습카드 목록) */
  var UNIT_TOTAL = { guide: 8, didim: 14, elite: 15, prime: 12 };
  var DEMO_PASSWORD = 'teacher';
  var TEACHER_FLAG = 'hyeonju-lms-teacher';
  var SB_SESSION_KEY = 'hyeonju-lms-sb-session';
  var WITHDRAWN_MSG = '수강이 종료되어 입장할 수 없어요. 선생님께 문의해 주세요.';
  var LOGIN_MISMATCH_MSG = '이름과 학부모님 휴대폰 가운데 4자리를 확인해 주세요.';
  /* v4.2: 동명이인 + 학부모님 번호 가운데 4자리까지 같은 충돌(AMBIGUOUS) 시 뒷 4자리 2차 확인 */
  var LOGIN_AMBIGUOUS_MSG = '같은 이름·가운데 4자리 학생이 있어요. 학부모님 휴대폰 뒷 4자리를 한 번 더 입력해 주세요.';
  var NEED_TEACHER_MSG = '선생님께 문의해 주세요.';
  var MID4_MSG = '학부모님 휴대폰 가운데 4자리 숫자를 입력해 주세요.';
  var LAST4_MSG = '학부모님 휴대폰 뒷 4자리 숫자를 입력해 주세요.';

  /* 네트워크 오류(TypeError: Failed to fetch 등)를 학생·학부모가 읽는 한국어 문장으로 바꿉니다. */
  function friendlyNetError(e) {
    if (e && (e.name === 'TypeError' || /Failed to fetch|NetworkError|Load failed|fetch failed|ERR_NETWORK/i.test(String(e.message || '')))) {
      var err = new Error('인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
      err.code = 'NETWORK';
      return err;
    }
    return e;
  }

  /* v4: 로그인 판별 — 이름 + 휴대폰(학생 본인 또는 학부모) 뒷 4자리 */
  function digitOnly(v) {
    return String(v == null ? '' : v).replace(/[^0-9]/g, '');
  }
  function nameKey(v) {
    return String(v == null ? '' : v).replace(/\s+/g, '').toLowerCase();
  }
  function phoneEnds4(phone, last4) {
    var d = digitOnly(phone);
    return d.length >= 4 && d.slice(-4) === last4;
  }
  /* v4.1: 가운데 4자리 — 010-XXXX-YYYY 의 XXXX (끝 4자리 바로 앞 4자리) */
  function phoneMid4(phone, mid4) {
    var d = digitOnly(phone);
    return d.length >= 8 && d.slice(-8, -4) === mid4;
  }
  /* v3.2: 학부모님 번호 두 개(parentPhone · parentPhone2) — 어느 번호든 로그인·문자에 함께 사용 */
  function parentPhonesOf(st) {
    var out = [];
    [st && st.parentPhone, st && st.parentPhone2].forEach(function (p) {
      var d = digitOnly(p);
      if (d && out.indexOf(d) === -1) out.push(d);
    });
    return out;
  }
  function loginError(code, msg) {
    var e = new Error(msg);
    e.code = code;
    return e;
  }

  /* ============================================================
     1. 자동 채점 (객관식 · 단답형) — 데모/서버 공통
     ============================================================ */
  function normText(v) {
    return String(v == null ? '' : v).trim().toLowerCase()
      .replace(/\s+/g, '')
      .replace(/(m\/s²|m\/s2|m\/s|초|개)$/u, '');
  }
  function toNumber(v) {
    var s = String(v == null ? '' : v).replace(/,/g, '').trim();
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    return parseFloat(s);
  }
  function shortCorrect(given, accepted) {
    var g = normText(given);
    if (!g) return false;
    var list = (Array.isArray(accepted) ? accepted : [accepted]).map(normText).filter(Boolean);
    if (list.indexOf(g) !== -1) return true;
    var gn = toNumber(g);
    if (gn !== null) {
      return list.some(function (a) {
        var an = toNumber(a);
        return an !== null && Math.abs(an - gn) < 1e-9;
      });
    }
    return false;
  }
  function gradeAnswers(questions, answers) {
    var detail = (questions || []).map(function (q, i) {
      var given = answers && answers[i] != null ? answers[i] : '';
      var correct = false;
      if (q.kind === 'mc') correct = given !== '' && Number(given) === Number(q.answer);
      else correct = shortCorrect(given, q.answer);
      return { qid: q.id, given: given, correct: correct };
    });
    var total = detail.length;
    var correctCount = detail.filter(function (d) { return d.correct; }).length;
    return {
      detail: detail,
      correctCount: correctCount,
      totalCount: total,
      accuracy: total ? Math.round(correctCount / total * 100) : 0
    };
  }
  function totalScore(sub) {
    return (Number(sub.scoreSubmit) || 0) + (Number(sub.scoreCompletion) || 0) + (Number(sub.scoreAccuracy) || 0);
  }

  /* ============================================================
     2. 데모 어댑터 (localStorage)
     ============================================================ */
  var demo = {
    db: null,

    load: function () {
      if (this.db) return this.db;
      var raw = null;
      try { raw = localStorage.getItem(DEMO_KEY); } catch (e) {}
      if (raw) {
        try { this.db = JSON.parse(raw); } catch (e) { this.db = null; }
      }
      if (this.db && (this.db.version || 0) < DEMO_VERSION) this.migrate();
      if (!this.db || this.db.version !== DEMO_VERSION) {
        this.db = this.buildSeed();
        this.persist();
      }
      return this.db;
    },

    /* v1 저장본(version 3) → v2: 기존 데모 데이터를 지우지 않고 새 필드만 채웁니다. */
    migrate: function () {
      var db = this.db;
      if (!db) return;
      var v = db.version || 0;
      if (v < 7) {
        /* v3: 학원 A 6반 · 학원 B 1반 + 입장 코드 로그인 — 데모 시드는 새로 만듭니다 */
        this.db = this.buildSeed();
        this.persist();
        return;
      }
      if (v < 4) {
        (db.classes || []).forEach(function (c) {
          if (c.unlockedUnit == null) c.unlockedUnit = 1;
        });
        (db.exams || []).forEach(function (e) {
          if (e.paperUrl == null) e.paperUrl = '';
          if (e.paperName == null) e.paperName = '';
          if (e.paperKind == null) e.paperKind = '';
        });
        v = 4;
      }
      if (v < 5) {
        /* v2.1: 데모 강의 1개에 실제 일부 공개 YouTube 연습 클립(SVz1mL1o158) 연결 */
        (db.lessons || []).forEach(function (l) {
          if (l.id === 'les-g-1' && !l.youtubeUrl) l.youtubeUrl = 'https://youtu.be/SVz1mL1o158';
        });
        v = 5;
      }
      if (v < 6) {
        /* v2.2: 문자 수신 대상 분리(학부모·학생) + les-g-1 첫 자료 실제 PDF 연결 */
        (db.students || []).forEach(function (s) {
          if (s.parentPhone == null) s.parentPhone = s.phone || '';
          if (s.studentPhone == null) s.studentPhone = '';
        });
        (db.lessons || []).forEach(function (l) {
          if (l.id === 'les-g-1' && l.resources && l.resources[0] && l.resources[0].kind !== 'link') {
            l.resources[0].title = '1단원 복습 정리 노트 (PDF)';
            l.resources[0].url = './materials/guide-u1-sample-note.pdf';
          }
        });
        v = 6;
      }
      if (v < 8) {
        /* v4: 로그인을 '이름 + 휴대폰 뒷 4자리'로 바꿈 — 반·학생·제출·점수는 그대로 두고
           학생/학부모 번호 필드만 비어 있으면 빈 문자열로 채워 둡니다. */
        (db.students || []).forEach(function (s) {
          if (s.parentPhone == null) s.parentPhone = s.phone || '';
          if (s.studentPhone == null) s.studentPhone = '';
        });
        v = 8;
      }
      if (v < 9) {
        /* v2.6: 강의 시청 진도(lessonProgress) 배열 추가 — 기존 데모 데이터는 그대로 */
        if (!Array.isArray(db.lessonProgress)) db.lessonProgress = [];
        v = 9;
      }
      if (v < 10) {
        /* v2.7: 제출 사진별 채점 오버레이(annotations) 배열 — 기존 제출 기록은 그대로 */
        (db.submissions || []).forEach(function (s) {
          (s.files || []).forEach(function (f) {
            if (!Array.isArray(f.annotations)) f.annotations = [];
          });
        });
        v = 10;
      }
      if (v < 11) {
        /* v3.0: 진행 중인 시험 응시 세션(examSessions) 배열 추가 — 기존 데모 데이터는 그대로 */
        if (!Array.isArray(db.examSessions)) db.examSessions = [];
        v = 11;
      }
      if (v < 12) {
        /* v3.1: 시험 비공개 초안 스위치 — 기존 데모 시험은 모두 공개 중(isPublished=true)으로 유지 */
        (db.exams || []).forEach(function (e) {
          if (e.isPublished == null) e.isPublished = true;
        });
        v = 12;
      }
      if (v < 13) {
        /* v3.2: 두 번째 학부모님 번호(parentPhone2) 필드 추가 — 기존 학생 데이터는 그대로 두고
           데모 시드 학생 오은찬(stu-d-1)만 두 번째 번호 샘플을 채워 둡니다. */
        (db.students || []).forEach(function (s) {
          if (s.parentPhone2 == null) s.parentPhone2 = '';
        });
        var ocDemo = (db.students || []).filter(function (s) { return s.id === 'stu-d-1'; })[0];
        if (ocDemo && ocDemo.parentPhone === '010-0101-0101' && !ocDemo.parentPhone2) ocDemo.parentPhone2 = '010-2201-8801';
        v = 13;
      }
      if (v < 14) {
        /* v3.4: 선생님 출석부(attendance) 배열 추가 — 기존 데모 데이터는 그대로 */
        if (!Array.isArray(db.attendance)) db.attendance = [];
        v = 14;
      }
      if (v < 15) {
        /* v3.8.1: 시험 추가 자료(extraMaterials) 배열 — 기존 데모 데이터는 두고, 샘플 시험(ex-g)에 예시 PDF 1개를 넣습니다 */
        (db.exams || []).forEach(function (e) {
          if (!Array.isArray(e.extraMaterials)) e.extraMaterials = [];
        });
        var exgDemo = (db.exams || []).filter(function (e) { return e.id === 'ex-g'; })[0];
        if (exgDemo && !exgDemo.extraMaterials.length) {
          exgDemo.extraMaterials.push({
            name: '1단원 추가 문제 (정답 포함).pdf', path: 'demo/cls-guide/ex-g/u1-extra.pdf',
            size: 528143, uploadedAt: new Date().toISOString(), url: './materials/guide-u1-sample-note.pdf'
          });
        }
        v = 15;
      }
      if (v < 16) {
        /* v3.9: 강좌 추가자료·시험대비 자료함(classMaterials) 배열 — 기존 데모 데이터는 두고, 샘플 반(cls-guide)에 예시 PDF 2개를 넣습니다 */
        if (!Array.isArray(db.classMaterials)) db.classMaterials = [];
        var hasCm = db.classMaterials.some(function (m) { return m && m.classId === 'cls-guide'; });
        if (!hasCm) {
          db.classMaterials.push(
            { id: 'cm-g-extra-1', classId: 'cls-guide', kind: 'extra', unit: '1단원', name: '물리길라잡이 1단원 핵심요약연습 (카드형).pdf', path: 'demo/cls-guide/extra/u1-card.pdf', size: 518218, sortOrder: 1, uploadedAt: new Date().toISOString(), url: './materials/guide-u1-sample-note.pdf' },
            { id: 'cm-g-prep-1', classId: 'cls-guide', kind: 'prep', unit: '1단원', name: '물리길라잡이 1단원 성취도평가 시험대비자료.pdf', path: 'demo/cls-guide/prep/u1-prep.pdf', size: 446503, sortOrder: 1, uploadedAt: new Date().toISOString(), url: './materials/guide-u1-sample-note.pdf' }
          );
        }
        v = 16;
      }
      if (v < 17) {
        /* v3.10: 숙제 체크(homeworkChecks) 배열 추가 — 기존 데모 데이터는 그대로.
           사이트에 사진으로 제출된 제출(submissions)은 앱이 온라인 제출로 자동으로 보여 줍니다. */
        if (!Array.isArray(db.homeworkChecks)) db.homeworkChecks = [];
        v = 17;
      }
      if (v < 18) {
        /* v3.11: 문자 발송 내역(smsLogs) 배열 추가 + 숙제 체크 오답 3상태(wrongStatus) — 기존 행은 isWrongDone 에서 이어 받음 */
        if (!Array.isArray(db.smsLogs)) db.smsLogs = [];
        (db.homeworkChecks || []).forEach(function (h) {
          if (h && h.wrongStatus == null && h.isWrongDone) h.wrongStatus = 'done';
        });
        v = 18;
      }
      if (v !== db.version) {
        db.version = v;
        this.persist();
      }
    },

    persist: function () {
      try {
        localStorage.setItem(DEMO_KEY, JSON.stringify(this.db));
      } catch (e) {
        var err = new Error('브라우저 저장 공간이 가득 찼어요. 사진 수를 줄여 다시 시도해 주세요.');
        err.code = 'quota';
        throw err;
      }
    },

    buildSeed: function () {
      var seed = window.LMS_DEMO.makeSeed(Date.now());
      seed.attempts = (seed.attempts || []).map(function (a) {
        var qs = seed.questions.filter(function (q) { return q.examId === a.examId; })
          .sort(function (x, y) { return x.order - y.order; });
        var g = gradeAnswers(qs, a.answers);
        return Object.assign({}, a, g);
      });
      (seed.exams || []).forEach(function (e) {
        if (e.isPublished == null) e.isPublished = true;
        if (!Array.isArray(e.extraMaterials)) e.extraMaterials = [];
      });
      if (!Array.isArray(seed.attendance)) seed.attendance = []; /* v3.4: 출석부 */
      if (!Array.isArray(seed.classMaterials)) seed.classMaterials = []; /* v3.9: 강좌 추가자료·시험대비 자료함 */
      if (!Array.isArray(seed.homeworkChecks)) seed.homeworkChecks = []; /* v3.10: 숙제 체크 */
      if (!Array.isArray(seed.smsLogs)) seed.smsLogs = []; /* v3.11: 문자 발송 내역 */
      seed.version = DEMO_VERSION;
      return seed;
    },

    isActiveStudent: function (studentId) {
      var st = this.load().students.filter(function (s) { return s.id === studentId; })[0];
      return !!st && st.active !== false;
    },

    decorateSub: function (sub) {
      return Object.assign({}, sub, {
        files: (sub.files || []).map(function (f) {
          return Object.assign({}, f, {
            src: f.dataUrl || f.src || '',
            annotations: Array.isArray(f.annotations) ? f.annotations.map(function (a) { return JSON.parse(JSON.stringify(a)); }) : []
          });
        })
      });
    },

    byDue: function (a, b) { return new Date(a.dueAt) - new Date(b.dueAt); },

    getClasses: function () {
      return Promise.resolve(this.load().classes.map(function (c) {
        return { id: c.id, name: c.name, textbook: c.textbook, schedule: c.schedule, unlockedUnit: Number(c.unlockedUnit) || 1, academy: c.academy || 'A', studyCode: c.studyCode || '' };
      }));
    },

    /* 입장 코드로 반 찾기 (학생 로그인 1단계 · 해당 코드의 반만 반환) */
    findClassesByCode: function (code) {
      var cd = String(code || '').trim();
      return Promise.resolve(this.load().classes.filter(function (c) { return String(c.code) === cd; }).map(function (c) {
        return { id: c.id, name: c.name, textbook: c.textbook, schedule: c.schedule, unlockedUnit: Number(c.unlockedUnit) || 1, academy: c.academy || 'A', studyCode: c.studyCode || '' };
      }));
    },

    /* 입장 코드 + 이름으로 학생 로그인: 같은 코드의 반이 여러 개면 명단에서 이름으로 내 반을 찾습니다. */
    studentLoginByCode: function (code, name) {
      var db = this.load();
      var cd = String(code || '').trim();
      var nm = String(name || '').trim();
      if (!nm) return Promise.reject(new Error('이름을 입력해 주세요.'));
      var matches = db.classes.filter(function (c) { return String(c.code) === cd; });
      if (!matches.length) return Promise.reject(new Error('입장 코드를 확인해 주세요.'));
      var withStudent = matches.filter(function (c) { return db.students.some(function (s) { return s.classId === c.id && s.name === nm; }); });
      var target = null;
      if (withStudent.length >= 1) target = withStudent[0];
      else if (matches.length === 1) target = matches[0];
      else return Promise.reject(new Error('입장 코드와 이름을 확인해 주세요.'));
      var st = db.students.filter(function (s) { return s.classId === target.id && s.name === nm; })[0];
      if (st && st.active === false) return Promise.reject(new Error(WITHDRAWN_MSG));
      if (!st) {
        st = { id: 'stu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), classId: target.id, name: nm, parentPhone: '', studentPhone: '', active: true, withdrawnAt: null, createdAt: new Date().toISOString() };
        db.students.push(st);
        this.persist();
      }
      return Promise.resolve({
        id: st.id, classId: target.id, name: st.name,
        cls: { id: target.id, name: target.name, textbook: target.textbook, schedule: target.schedule, unlockedUnit: Number(target.unlockedUnit) || 1, academy: target.academy || 'A', studyCode: target.studyCode || '' }
      });
    },

    /* v4.2: 이름 + 학부모님 휴대폰 가운데 4자리 로그인 — 학부모 번호(parentPhone)의 가운데 4자리
       (끝 4자리 바로 앞 4자리)가 일치하는 그 학생의 반 딱 1개만 돌려줍니다. 번호는 밖으로 내보내지 않습니다.
       같은 이름 + 같은 가운데 4자리 충돌(AMBIGUOUS)이면 선택 인자 last4(학부모님 번호 뒷 4자리)로 한 번 더 대조. */
    studentLoginByParent4: function (name, mid4, last4) {
      var db = this.load();
      var key = nameKey(name);
      var mid = digitOnly(mid4);
      var last = digitOnly(last4 || '');
      if (!key) return Promise.reject(new Error('이름을 입력해 주세요.'));
      if (mid.length !== 4) return Promise.reject(new Error(MID4_MSG));
      if (last && last.length !== 4) return Promise.reject(loginError('INVALID_LAST4', LAST4_MSG));
      var hits = db.students.filter(function (s) {
        return nameKey(s.name) === key && parentPhonesOf(s).some(function (p) { return phoneMid4(p, mid); });
      });
      if (!hits.length) return Promise.reject(new Error(LOGIN_MISMATCH_MSG));
      if (hits.length > 1) {
        if (!last) return Promise.reject(loginError('AMBIGUOUS', LOGIN_AMBIGUOUS_MSG));
        /* v3.2: 두 번호 중 같은 번호에서 가운데 4자리·뒷 4자리가 모두 맞아야 함 (서버 RPC 와 같은 규칙) */
        hits = hits.filter(function (s) {
          return parentPhonesOf(s).some(function (p) { return phoneMid4(p, mid) && phoneEnds4(p, last); });
        });
        if (hits.length !== 1) return Promise.reject(loginError('AMBIGUOUS_LAST', NEED_TEACHER_MSG));
      }
      var st = hits[0];
      if (st.active === false) return Promise.reject(new Error(WITHDRAWN_MSG));
      var target = db.classes.filter(function (c) { return c.id === st.classId; })[0];
      if (!target) return Promise.reject(new Error('반을 찾을 수 없어요.'));
      return Promise.resolve({
        id: st.id, classId: target.id, name: st.name,
        cls: { id: target.id, name: target.name, textbook: target.textbook, schedule: target.schedule, unlockedUnit: Number(target.unlockedUnit) || 1, academy: target.academy || 'A', studyCode: target.studyCode || '' }
      });
    },

    /* v2.7: 저장된 로그인 세션의 반을 최신 정보로 다시 확인 — 반이 바뀐 학생은 새 반으로.
       퇴원·삭제된 학생은 WITHDRAWN/NOT_FOUND 로 거절해 로그인 화면으로 보냅니다. */
    refreshStudentSession: function (studentId) {
      var db = this.load();
      var st = db.students.filter(function (s) { return s.id === studentId; })[0];
      if (!st) return Promise.reject(loginError('NOT_FOUND', '로그인 정보를 찾을 수 없어요.'));
      if (st.active === false) return Promise.reject(loginError('WITHDRAWN', WITHDRAWN_MSG));
      var target = db.classes.filter(function (c) { return c.id === st.classId; })[0];
      if (!target) return Promise.reject(new Error('반을 찾을 수 없어요.'));
      return Promise.resolve({
        id: st.id, classId: target.id, name: st.name,
        cls: { id: target.id, name: target.name, textbook: target.textbook, schedule: target.schedule, unlockedUnit: Number(target.unlockedUnit) || 1, academy: target.academy || 'A', studyCode: target.studyCode || '' }
      });
    },

    studentLogin: function (classId, name, code) {
      var db = this.load();
      var cls = db.classes.filter(function (c) { return c.id === classId; })[0];
      if (!cls) return Promise.reject(new Error('반을 찾을 수 없어요.'));
      var nm = String(name || '').trim();
      if (!nm) return Promise.reject(new Error('이름을 입력해 주세요.'));
      if (String(code || '').trim() !== String(cls.code)) return Promise.reject(new Error('출석 코드가 맞지 않습니다.'));
      var st = db.students.filter(function (s) { return s.classId === classId && s.name === nm; })[0];
      if (st && st.active === false) return Promise.reject(new Error(WITHDRAWN_MSG));
      if (!st) {
        st = { id: 'stu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), classId: classId, name: nm, active: true, withdrawnAt: null, createdAt: new Date().toISOString() };
        db.students.push(st);
        this.persist();
      }
      return Promise.resolve({ id: st.id, classId: st.classId, name: st.name });
    },

    getStudentOverview: function (classId, studentId) {
      var self = this;
      var db = this.load();
      if (!this.isActiveStudent(studentId)) return Promise.reject(new Error(WITHDRAWN_MSG));
      var assignments = db.assignments.filter(function (a) { return a.classId === classId; })
        .sort(self.byDue)
        .map(function (a) {
          var sub = db.submissions.filter(function (s) { return s.assignmentId === a.id && s.studentId === studentId; })[0];
          return Object.assign({}, a, { submission: sub ? self.decorateSub(sub) : null });
        });
      var exams = db.exams.filter(function (e) { return e.classId === classId && e.isPublished !== false; })
        .sort(self.byDue)
        .map(function (e) {
          var questions = db.questions.filter(function (q) { return q.examId === e.id; })
            .sort(function (x, y) { return x.order - y.order; })
            .map(function (q) { return Object.assign({}, q); });
          var att = db.attempts.filter(function (a) { return a.examId === e.id && a.studentId === studentId; })[0];
          var sess = att ? null : (db.examSessions || []).filter(function (x) { return x.examId === e.id && x.studentId === studentId; })[0];
          return Object.assign({}, e, { questions: questions, attempt: att ? Object.assign({}, att) : null, session: sess ? demoSessionView(sess, Date.now()) : null });
        });
      var lessons = (db.lessons || []).filter(function (l) { return l.classId === classId; })
        .sort(function (a, b) { return new Date(a.publishAt) - new Date(b.publishAt); })
        .map(function (l) { return Object.assign({}, l, { resources: (l.resources || []).map(function (r) { return Object.assign({}, r); }) }); });
      var clsRow = db.classes.filter(function (c) { return c.id === classId; })[0];
      var progress = (db.lessonProgress || []).filter(function (p) { return p.studentId === studentId; }).map(mapProgress);
      var classMats = (db.classMaterials || []).filter(function (m) { return m.classId === classId; })
        .sort(function (a, b) { return (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0); })
        .map(function (m) { return Object.assign({}, m); });
      return Promise.resolve({ assignments: assignments, exams: exams, lessons: lessons, classMaterials: classMats, unlockedUnit: clsRow ? (Number(clsRow.unlockedUnit) || 1) : 1, lessonProgress: progress });
    },

    /* v2.6: 강의 시청 진도 저장 (데모) — Supabase set_lesson_progress RPC 와 같은 규칙 */
    setLessonProgress: function (p) {
      var db = this.load();
      if (!this.isActiveStudent(p.studentId)) return Promise.reject(new Error(WITHDRAWN_MSG));
      var st = db.students.filter(function (s) { return s.id === p.studentId; })[0];
      var les = (db.lessons || []).filter(function (l) { return l.id === p.lessonId; })[0];
      if (!st || !les || les.classId !== st.classId || new Date(les.publishAt).getTime() > Date.now()) {
        return Promise.reject(new Error('강의를 찾을 수 없어요.'));
      }
      if (p.status != null && p.status !== 'watching' && p.status !== 'completed') {
        return Promise.reject(new Error('시청 상태를 저장하지 못했어요.'));
      }
      if (!Array.isArray(db.lessonProgress)) db.lessonProgress = [];
      var nowIso = new Date().toISOString();
      var cur = db.lessonProgress.filter(function (x) { return x.studentId === p.studentId && x.lessonId === p.lessonId; })[0];
      var exists = !!cur;
      if (!cur) {
        cur = {
          studentId: p.studentId, lessonId: p.lessonId, status: 'watching', completedCount: 0,
          lastPositionSec: 0, durationSec: null, watchedRanges: [], uniqueWatchedSec: 0, isFullWatch: false,
          lastPlaybackRate: 1, maxPlaybackRate: 1, rateWeightedSec: 0, wallWatchedSec: 0,
          startedAt: nowIso, completedAt: null, updatedAt: nowIso
        };
      }
      var status = p.status || cur.status;
      if (cur.status === 'completed' && status === 'watching' && !p.downgrade) status = 'completed';
      var count = Math.max(cur.completedCount + (Number(p.completeDelta) || 0), 0);
      var pos = cur.lastPositionSec;
      if (p.positionSec != null && Number(p.positionSec) > 0) pos = Math.floor(Number(p.positionSec));
      if (p.resetPosition) pos = 0;
      var dur = (p.durationSec != null && Number(p.durationSec) > 0) ? Math.floor(Number(p.durationSec)) : cur.durationSec;
      var ranges = mergeRanges(p.watchedRanges != null ? p.watchedRanges : cur.watchedRanges);
      var unique = rangesLength(ranges);
      if (dur && unique > dur) unique = dur;
      var full = !!(dur && dur > 0 && Math.round(unique / dur * 100) >= 90);
      var rate = Math.min(RATE_MAX, Math.max(RATE_MIN, round2(p.lastPlaybackRate != null ? p.lastPlaybackRate : (cur.lastPlaybackRate || 1))));
      var maxRate = Math.min(RATE_MAX, Math.max(RATE_MIN, Math.max(cur.maxPlaybackRate || 1, rate)));
      var wall = Math.max(p.wallWatchedSec != null ? Number(p.wallWatchedSec) : (cur.wallWatchedSec || 0), 0);
      var rw = Math.max(p.rateWeightedSec != null ? Number(p.rateWeightedSec) : (cur.rateWeightedSec || 0), 0);
      rw = Math.min(rw, wall * 4 + 0.01);
      cur.status = status;
      cur.completedCount = count;
      cur.lastPositionSec = pos;
      cur.durationSec = dur || null;
      cur.watchedRanges = ranges;
      cur.uniqueWatchedSec = unique;
      cur.isFullWatch = full;
      cur.lastPlaybackRate = rate;
      cur.maxPlaybackRate = round2(maxRate);
      cur.rateWeightedSec = round2(rw);
      cur.wallWatchedSec = round2(wall);
      cur.completedAt = status === 'completed' ? (cur.completedAt || nowIso) : null;
      cur.updatedAt = nowIso;
      if (!exists) db.lessonProgress.push(cur);
      this.persist();
      return Promise.resolve(mapProgress(cur));
    },

    submitHomework: function (p) {
      var db = this.load();
      if (!this.isActiveStudent(p.studentId)) return Promise.reject(new Error(WITHDRAWN_MSG));
      var asg = db.assignments.filter(function (a) { return a.id === p.assignmentId; })[0];
      if (!asg) return Promise.reject(new Error('숙제를 찾을 수 없어요.'));
      if (!p.photos || !p.photos.length) return Promise.reject(new Error('사진을 1장 이상 올려 주세요.'));
      var exists = db.submissions.some(function (s) { return s.assignmentId === p.assignmentId && s.studentId === p.studentId; });
      if (exists) return Promise.reject(new Error('이미 제출한 숙제입니다.'));
      var now = new Date();
      var id = 'sub-' + now.getTime().toString(36) + Math.random().toString(36).slice(2, 5);
      var sub = {
        id: id, assignmentId: p.assignmentId, studentId: p.studentId,
        memo: String(p.memo || '').trim(), status: 'submitted',
        submittedAt: now.toISOString(),
        onTime: now.getTime() <= new Date(asg.dueAt).getTime(),
        marks: [], scoreSubmit: null, scoreCompletion: null, scoreAccuracy: null,
        comment: '', gradedAt: null,
        files: p.photos.map(function (dataUrl, i) {
          return { id: id + '-f' + (i + 1), name: '사진' + (i + 1) + '.jpg', mime: 'image/jpeg', dataUrl: dataUrl, annotations: [] };
        })
      };
      db.submissions.push(sub);
      this.persist();
      return Promise.resolve(this.decorateSub(sub));
    },

    saveExamAttempt: function (p) {
      var db = this.load();
      if (!this.isActiveStudent(p.studentId)) return Promise.reject(new Error(WITHDRAWN_MSG));
      var exam = db.exams.filter(function (e) { return e.id === p.examId; })[0];
      if (!exam) return Promise.reject(new Error('시험을 찾을 수 없어요.'));
      if (db.attempts.some(function (a) { return a.examId === p.examId && a.studentId === p.studentId; })) {
        return Promise.reject(new Error('이미 제출한 시험입니다.'));
      }
      var questions = db.questions.filter(function (q) { return q.examId === p.examId; })
        .sort(function (a, b) { return a.order - b.order; });
      var graded = gradeAnswers(questions, p.answers);
      var now = new Date();
      var att = Object.assign({
        id: 'att-' + now.getTime().toString(36) + Math.random().toString(36).slice(2, 5),
        examId: p.examId, studentId: p.studentId, answers: p.answers,
        autoSubmitted: !!p.autoSubmitted,
        startedAt: p.startedAt || now.toISOString(),
        submittedAt: now.toISOString()
      }, graded);
      db.attempts.push(att);
      if (Array.isArray(db.examSessions)) {
        db.examSessions = db.examSessions.filter(function (x) { return !(x.examId === p.examId && x.studentId === p.studentId); });
      }
      this.persist();
      return Promise.resolve(Object.assign({}, att));
    },

    /* v3.0: 데모 — 서버 exam_sessions RPC와 같은 규칙(시작 시각 고정 · 마감 전까지 초안 저장)
       데모는 한 브라우저의 localStorage 가 곧 서버라서 기기 간 동기화는 Supabase 모드에서 동작합니다. */
    startExamSession: function (p) {
      var db = this.load();
      var st = db.students.filter(function (s) { return s.id === p.studentId; })[0];
      if (!st) return Promise.reject(sessionError('NOT_FOUND', '로그인 정보를 찾을 수 없어요.'));
      if (st.active === false) return Promise.reject(sessionError('WITHDRAWN', WITHDRAWN_MSG));
      var exam = db.exams.filter(function (e) { return e.id === p.examId; })[0];
      if (!exam || exam.classId !== st.classId || exam.isPublished === false) return Promise.reject(sessionError('EXAM_NOT_FOUND', '시험을 찾을 수 없어요.'));
      if (!Array.isArray(db.examSessions)) db.examSessions = [];
      var hasAtt = db.attempts.some(function (a) { return a.examId === p.examId && a.studentId === p.studentId; });
      var cur = db.examSessions.filter(function (x) { return x.examId === p.examId && x.studentId === p.studentId; })[0];
      if (cur && hasAtt) {
        db.examSessions = db.examSessions.filter(function (x) { return !(x.examId === p.examId && x.studentId === p.studentId); });
        this.persist();
        return Promise.reject(sessionError('ALREADY_SUBMITTED', '이미 제출한 시험입니다.'));
      }
      /* 이미 시작한 시험 — 시작 시각을 절대 다시 만들지 않습니다 */
      if (cur) return Promise.resolve(demoSessionView(cur, Date.now()));
      if (hasAtt) return Promise.reject(sessionError('ALREADY_SUBMITTED', '이미 제출한 시험입니다.'));
      var now = Date.now();
      if (new Date(exam.dueAt).getTime() <= now) return Promise.reject(sessionError('EXAM_CLOSED', '마감된 시험입니다.'));
      cur = {
        id: 'es-' + now.toString(36) + Math.random().toString(36).slice(2, 5),
        examId: p.examId, studentId: p.studentId,
        startedAt: new Date(now).toISOString(),
        expiresAt: new Date(now + (Number(exam.durationMin) || 0) * 60000).toISOString(),
        answers: [], index: 0, updatedAt: new Date(now).toISOString()
      };
      db.examSessions.push(cur);
      this.persist();
      return Promise.resolve(demoSessionView(cur, now));
    },

    saveExamSession: function (p) {
      var db = this.load();
      var st = db.students.filter(function (s) { return s.id === p.studentId; })[0];
      if (!st) return Promise.reject(sessionError('NOT_FOUND', '로그인 정보를 찾을 수 없어요.'));
      if (st.active === false) return Promise.reject(sessionError('WITHDRAWN', WITHDRAWN_MSG));
      var exam = db.exams.filter(function (e) { return e.id === p.examId; })[0];
      if (!exam || exam.classId !== st.classId || exam.isPublished === false) return Promise.reject(sessionError('EXAM_NOT_FOUND', '시험을 찾을 수 없어요.'));
      if (!Array.isArray(db.examSessions)) db.examSessions = [];
      if (db.attempts.some(function (a) { return a.examId === p.examId && a.studentId === p.studentId; })) {
        db.examSessions = db.examSessions.filter(function (x) { return !(x.examId === p.examId && x.studentId === p.studentId); });
        this.persist();
        return Promise.reject(sessionError('ALREADY_SUBMITTED', '이미 제출한 시험입니다.'));
      }
      var cur = db.examSessions.filter(function (x) { return x.examId === p.examId && x.studentId === p.studentId; })[0];
      if (!cur) return Promise.reject(sessionError('NO_SESSION', '시험 응시 정보를 찾을 수 없어요.'));
      var now = Date.now();
      /* 만료 뒤에는 답안을 더 받지 않습니다 (기존 초안 그대로 · status=expired) */
      if (new Date(cur.expiresAt).getTime() <= now) return Promise.resolve(demoSessionView(cur, now));
      var nq = db.questions.filter(function (q) { return q.examId === p.examId; }).length;
      cur.answers = normExamAnswers(p.answers, nq);
      var idx = p.index != null ? parseInt(p.index, 10) : cur.index;
      if (!isFinite(idx) || idx < 0) idx = 0;
      if (nq > 0 && idx > nq - 1) idx = nq - 1;
      cur.index = idx;
      cur.updatedAt = new Date(now).toISOString();
      this.persist();
      return Promise.resolve(demoSessionView(cur, now));
    },

    getExamSessions: function (studentId) {
      var db = this.load();
      var st = db.students.filter(function (s) { return s.id === studentId; })[0];
      if (!st) return Promise.reject(sessionError('NOT_FOUND', '로그인 정보를 찾을 수 없어요.'));
      if (st.active === false) return Promise.reject(sessionError('WITHDRAWN', WITHDRAWN_MSG));
      if (!Array.isArray(db.examSessions)) db.examSessions = [];
      var before = db.examSessions.length;
      db.examSessions = db.examSessions.filter(function (x) {
        if (x.studentId !== studentId) return true;
        return !db.attempts.some(function (a) { return a.examId === x.examId && a.studentId === studentId; });
      });
      if (db.examSessions.length !== before) this.persist();
      var now = Date.now();
      var list = db.examSessions.filter(function (x) {
        if (x.studentId !== studentId) return false;
        var ex = db.exams.filter(function (e) { return e.id === x.examId; })[0];
        return !!ex && ex.classId === st.classId && ex.isPublished !== false;
      }).map(function (x) { return demoSessionView(x, now); });
      return Promise.resolve({ serverNow: new Date(now).toISOString(), sessions: list });
    },

    finishExamSession: function (p) {
      var db = this.load();
      if (!Array.isArray(db.examSessions)) db.examSessions = [];
      var before = db.examSessions.length;
      db.examSessions = db.examSessions.filter(function (x) {
        if (x.examId !== p.examId || x.studentId !== p.studentId) return true;
        return !db.attempts.some(function (a) { return a.examId === p.examId && a.studentId === p.studentId; });
      });
      if (db.examSessions.length !== before) this.persist();
      return Promise.resolve({ ok: true, deleted: before - db.examSessions.length });
    },

    getTeacherClass: function (classId) {
      var self = this;
      var db = this.load();
      var cls = db.classes.filter(function (c) { return c.id === classId; })[0];
      if (!cls) return Promise.reject(new Error('반을 찾을 수 없어요.'));
      var students = db.students.filter(function (s) { return s.classId === classId; });
      var sIds = students.map(function (s) { return s.id; });
      var examIds = db.exams.filter(function (e) { return e.classId === classId; }).map(function (e) { return e.id; });
      return Promise.resolve({
        'class': { id: cls.id, name: cls.name, textbook: cls.textbook, schedule: cls.schedule, unlockedUnit: Number(cls.unlockedUnit) || 1, academy: cls.academy || 'A', studyCode: cls.studyCode || '' },
        students: students.map(function (s) { return Object.assign({}, s); }),
        assignments: db.assignments.filter(function (a) { return a.classId === classId; }).sort(self.byDue).map(function (a) { return Object.assign({}, a); }),
        exams: db.exams.filter(function (e) { return e.classId === classId; }).sort(self.byDue).map(function (e) { return Object.assign({}, e); }),
        questions: db.questions.filter(function (q) { return examIds.indexOf(q.examId) !== -1; }).map(function (q) { return Object.assign({}, q); }),
        submissions: db.submissions.filter(function (s) { return sIds.indexOf(s.studentId) !== -1; }).map(function (s) { return self.decorateSub(s); }),
        attempts: db.attempts.filter(function (a) { return sIds.indexOf(a.studentId) !== -1; }).map(function (a) { return Object.assign({}, a); }),
        lessons: (db.lessons || []).filter(function (l) { return l.classId === classId; })
          .sort(function (a, b) { return new Date(a.publishAt) - new Date(b.publishAt); })
          .map(function (l) { return Object.assign({}, l, { resources: (l.resources || []).map(function (r) { return Object.assign({}, r); }) }); }),
        lessonProgress: (db.lessonProgress || []).filter(function (p) { return sIds.indexOf(p.studentId) !== -1; }).map(mapProgress),
        classMaterials: (db.classMaterials || []).filter(function (m) { return m.classId === classId; })   /* v3.9: 강좌 추가자료·시험대비 자료함 */
          .sort(function (a, b) { return (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0); })
          .map(function (m) { return Object.assign({}, m); }),
        attendance: (db.attendance || []).filter(function (a) { return a.classId === classId; }).map(function (a) { return Object.assign({}, a); }),   /* v3.4: 선생님 출석부 */
        homeworkChecks: (db.homeworkChecks || []).filter(function (h) { return h.classId === classId; }).map(function (h) { return Object.assign({}, h); }),   /* v3.10: 숙제 체크 */
        hwChecksSupported: true,   /* v3.10: 데모(localStorage)는 항상 저장 가능 */
        smsLogs: (db.smsLogs || []).filter(function (l) { return l.classId === classId; })   /* v3.11: 문자 발송 내역 */
          .sort(function (a, b) { return new Date(b.createdAt || 0) - new Date(a.createdAt || 0); })
          .map(function (l) { return Object.assign({}, l); }),
        smsLogsSupported: true   /* v3.11: 데모(localStorage)는 항상 저장 가능 */
      });
    },

    /* v3.11: 문자 발송 내역 저장 — 한 번에 여러 건(받는 번호 1건 = 1행) append */
    saveSmsLogs: function (classId, rows) {
      var db = this.load();
      if (!Array.isArray(db.smsLogs)) db.smsLogs = [];
      var out = [];
      (rows || []).forEach(function (r, i) {
        if (!r) return;
        var row = {
          id: 'sml-' + Date.now().toString(36) + '-' + i + Math.random().toString(36).slice(2, 4),
          classId: classId || r.classId || null, studentId: r.studentId || null,
          studentName: r.studentName || '', recipientPhone: r.recipientPhone || '',
          category: r.category || 'other', msgType: r.msgType || 'SMS', costWon: Number(r.costWon) || 0,
          message: r.message || '', status: r.status || 'sent', providerMsgId: r.providerMsgId || '',
          sentBy: r.sentBy || 'teacher', createdAt: r.createdAt || new Date().toISOString()
        };
        db.smsLogs.push(row);
        out.push(Object.assign({}, row));
      });
      if (out.length) this.persist();
      return Promise.resolve(out);
    },

    /* v3.10: 숙제 체크 저장 — 행 목록 upsert (homework_id+student_id 기준) */
    saveHomeworkChecks: function (classId, rows) {
      var db = this.load();
      if (!Array.isArray(db.homeworkChecks)) db.homeworkChecks = [];
      var now = new Date().toISOString();
      var out = [];
      (rows || []).forEach(function (r) {
        if (!r || !r.homeworkId || !r.studentId || !r.status) return;
        var cur = db.homeworkChecks.filter(function (h) {
          return h.homeworkId === r.homeworkId && h.studentId === r.studentId;
        })[0];
        if (cur) {
          cur.classId = classId;
          cur.status = r.status; cur.source = r.source || null;
          cur.isGraded = !!r.isGraded; cur.hasSolution = !!r.hasSolution;
          /* v3.11: 오답 3상태 — wrongStatus 가 있으면 그것, 없으면 예전 isWrongDone 으로 */
          cur.wrongStatus = (r.wrongStatus === 'done' || r.wrongStatus === 'not_done' || r.wrongStatus === 'none') ? r.wrongStatus : (r.isWrongDone ? 'done' : null);
          cur.isWrongDone = cur.wrongStatus === 'done';
          cur.completionAmount = r.completionAmount || null;
          cur.memo = r.memo || ''; cur.checkedBy = r.checkedBy || ''; cur.updatedAt = now;
          out.push(Object.assign({}, cur));
        } else {
          var row = {
            id: 'hwc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            classId: classId, homeworkId: r.homeworkId, studentId: r.studentId,
            status: r.status, source: r.source || null,
            isGraded: !!r.isGraded,
            wrongStatus: (r.wrongStatus === 'done' || r.wrongStatus === 'not_done' || r.wrongStatus === 'none') ? r.wrongStatus : (r.isWrongDone ? 'done' : null),
            isWrongDone: r.wrongStatus ? (r.wrongStatus === 'done') : !!r.isWrongDone,
            hasSolution: !!r.hasSolution,
            completionAmount: r.completionAmount || null,
            memo: r.memo || '', checkedBy: r.checkedBy || '', updatedAt: now
          };
          db.homeworkChecks.push(row);
          out.push(Object.assign({}, row));
        }
      });
      this.persist();
      return Promise.resolve(out);
    },

    /* v3.10: 숙제 체크 한 줄 삭제 (선택 해제) */
    deleteHomeworkCheck: function (classId, homeworkId, studentId) {
      var db = this.load();
      if (!Array.isArray(db.homeworkChecks)) db.homeworkChecks = [];
      var before = db.homeworkChecks.length;
      db.homeworkChecks = db.homeworkChecks.filter(function (h) {
        return !(h.homeworkId === homeworkId && h.studentId === studentId);
      });
      if (db.homeworkChecks.length !== before) this.persist();
      return Promise.resolve({ ok: true, deleted: before - db.homeworkChecks.length });
    },

    /* v3.4: 출석부 저장 — 행 목록 upsert (class_id+student_id+session_date 기준) */
    saveAttendance: function (classId, rows) {
      var db = this.load();
      if (!Array.isArray(db.attendance)) db.attendance = [];
      var now = new Date().toISOString();
      var out = [];
      (rows || []).forEach(function (r) {
        if (!r || !r.studentId || !r.sessionDate || !r.status) return;
        var cur = db.attendance.filter(function (a) {
          return a.classId === classId && a.studentId === r.studentId && a.sessionDate === r.sessionDate;
        })[0];
        if (cur) {
          cur.status = r.status; cur.memo = r.memo || ''; cur.updatedAt = now;
          out.push(Object.assign({}, cur));
        } else {
          var row = {
            id: 'att-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            classId: classId, studentId: r.studentId, sessionDate: r.sessionDate,
            status: r.status, memo: r.memo || '', updatedAt: now
          };
          db.attendance.push(row);
          out.push(Object.assign({}, row));
        }
      });
      this.persist();
      return Promise.resolve(out);
    },

    /* v3.4: 출석 한 줄 삭제 (체크 해제) */
    deleteAttendance: function (classId, studentId, sessionDate) {
      var db = this.load();
      if (!Array.isArray(db.attendance)) db.attendance = [];
      var before = db.attendance.length;
      db.attendance = db.attendance.filter(function (a) {
        return !(a.classId === classId && a.studentId === studentId && a.sessionDate === sessionDate);
      });
      if (db.attendance.length !== before) this.persist();
      return Promise.resolve({ ok: true, deleted: before - db.attendance.length });
    },

    /* v3.4: 그날 출석 전체 삭제 (초기화) */
    clearAttendanceDay: function (classId, sessionDate) {
      var db = this.load();
      if (!Array.isArray(db.attendance)) db.attendance = [];
      var before = db.attendance.length;
      db.attendance = db.attendance.filter(function (a) {
        return !(a.classId === classId && a.sessionDate === sessionDate);
      });
      if (db.attendance.length !== before) this.persist();
      return Promise.resolve({ ok: true, deleted: before - db.attendance.length });
    },

    setStudentActive: function (studentId, active) {
      var db = this.load();
      var st = db.students.filter(function (s) { return s.id === studentId; })[0];
      if (!st) return Promise.reject(new Error('학생을 찾을 수 없어요.'));
      st.active = !!active;
      st.withdrawnAt = active ? null : new Date().toISOString();
      this.persist();
      return Promise.resolve(Object.assign({}, st));
    },

    /* v3.2: 학생 추가 — 이름·학부모 번호(1·2)·학생 번호 (같은 반에 같은 이름은 안 됨) */
    addStudent: function (classId, p) {
      var db = this.load();
      var cls = db.classes.filter(function (c) { return c.id === classId; })[0];
      if (!cls) return Promise.reject(new Error('반을 찾을 수 없어요.'));
      var name = String((p && p.name) || '').trim();
      if (!name) return Promise.reject(new Error('이름을 입력해 주세요.'));
      if (db.students.some(function (s) { return s.classId === classId && s.name === name; })) {
        return Promise.reject(new Error('같은 반에 같은 이름의 학생이 이미 있어요.'));
      }
      var st = {
        id: 'stu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        classId: classId, name: name,
        parentPhone: (p && p.parentPhone) || '', parentPhone2: (p && p.parentPhone2) || '',
        studentPhone: (p && p.studentPhone) || '',
        active: true, withdrawnAt: null, createdAt: new Date().toISOString()
      };
      db.students.push(st);
      this.persist();
      return Promise.resolve(Object.assign({}, st));
    },

    /* v3.2: 학생 정보 수정 — 이름·학부모 번호(1·2)·학생 번호 */
    updateStudent: function (studentId, p) {
      var db = this.load();
      var st = db.students.filter(function (s) { return s.id === studentId; })[0];
      if (!st) return Promise.reject(new Error('학생을 찾을 수 없어요.'));
      var name = String((p && p.name) || '').trim();
      if (!name) return Promise.reject(new Error('이름을 입력해 주세요.'));
      if (db.students.some(function (s) { return s.classId === st.classId && s.name === name && s.id !== st.id; })) {
        return Promise.reject(new Error('같은 반에 같은 이름의 학생이 이미 있어요.'));
      }
      st.name = name;
      if (p && p.parentPhone != null) st.parentPhone = p.parentPhone;
      if (p && p.parentPhone2 != null) st.parentPhone2 = p.parentPhone2;
      if (p && p.studentPhone != null) st.studentPhone = p.studentPhone;
      this.persist();
      return Promise.resolve(Object.assign({}, st));
    },

    /* v2: 반별 현재 진도 단원 (1 ~ 교재 전체 단원 수) */
    setUnlockedUnit: function (classId, unit) {
      var db = this.load();
      var cls = db.classes.filter(function (c) { return c.id === classId; })[0];
      if (!cls) return Promise.reject(new Error('반을 찾을 수 없어요.'));
      var max = UNIT_TOTAL[cls.textbook] || 15;
      var u = Math.max(1, Math.min(max, parseInt(unit, 10) || 1));
      cls.unlockedUnit = u;
      this.persist();
      return Promise.resolve({ id: cls.id, unlockedUnit: u });
    },

    createLesson: function (p) {
      var db = this.load();
      if (!db.lessons) db.lessons = [];
      var lesson = {
        id: 'les-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        classId: p.classId, unit: p.unit || '', title: p.title, youtubeUrl: p.youtubeUrl || '',
        publishAt: p.publishAt, description: p.description || '',
        resources: (p.resources || []).map(function (r) { return { title: r.title, url: r.url || '', kind: r.kind || 'pdf' }; }),
        createdAt: new Date().toISOString()
      };
      db.lessons.push(lesson);
      this.persist();
      return Promise.resolve(Object.assign({}, lesson));
    },

    gradeSubmission: function (id, g) {
      var db = this.load();
      var sub = db.submissions.filter(function (s) { return s.id === id; })[0];
      if (!sub) return Promise.reject(new Error('제출을 찾을 수 없어요.'));
      /* v2.7: 사진별 채점 오버레이 — [{ id, annotations }] 를 해당 사진에 저장 (없으면 기존 값 유지) */
      if (Array.isArray(g.files)) {
        g.files.forEach(function (af, i) {
          if (!af) return;
          var f = (af.id && sub.files.filter(function (x) { return x.id === af.id; })[0]) || sub.files[i];
          if (f) f.annotations = Array.isArray(af.annotations) ? JSON.parse(JSON.stringify(af.annotations)) : [];
        });
      }
      sub.marks = g.marks.slice();
      sub.scoreSubmit = g.scoreSubmit;
      sub.scoreCompletion = g.scoreCompletion;
      sub.scoreAccuracy = g.scoreAccuracy;
      sub.comment = g.comment || '';
      sub.status = 'graded';
      sub.gradedAt = new Date().toISOString();
      this.persist();
      return Promise.resolve(this.decorateSub(sub));
    },

    createAssignment: function (p) {
      var db = this.load();
      var asg = {
        id: 'asg-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        classId: p.classId, title: p.title, description: p.description || '',
        dueAt: p.dueAt, required: !!p.required, createdAt: new Date().toISOString()
      };
      db.assignments.push(asg);
      this.persist();
      return Promise.resolve(Object.assign({}, asg));
    },

    createExam: function (p) {
      var db = this.load();
      var now = Date.now().toString(36);
      var exam = {
        id: 'ex-' + now + Math.random().toString(36).slice(2, 4),
        classId: p.classId, title: p.title, description: p.description || '',
        durationMin: p.durationMin, dueAt: p.dueAt, createdAt: new Date().toISOString(),
        paperUrl: p.paperUrl || '', paperName: p.paperName || '', paperKind: p.paperKind || '',
        isPublished: p.isPublished !== false,   /* v3.1: 기본 공개 · 비공개 초안으로 저장하면 false */
        extraMaterials: []   /* v3.8.1: 시험 추가 자료 PDF */
      };
      db.exams.push(exam);
      (p.questions || []).forEach(function (q, i) {
        db.questions.push({
          id: 'q-' + now + '-' + (i + 1) + Math.random().toString(36).slice(2, 4),
          examId: exam.id, order: i + 1, kind: q.kind, prompt: q.prompt,
          options: q.kind === 'mc' ? q.options : [],
          answer: q.answer, explanation: q.explanation || ''
        });
      });
      this.persist();
      return Promise.resolve(Object.assign({}, exam));
    },

    /* v3.1: 시험 공개 / 비공개 초안 전환 (데모) */
    setExamPublished: function (examId, published) {
      var db = this.load();
      var ex = db.exams.filter(function (e) { return e.id === examId; })[0];
      if (!ex) return Promise.reject(new Error('시험을 찾을 수 없어요.'));
      ex.isPublished = !!published;
      this.persist();
      return Promise.resolve(Object.assign({}, ex));
    },

    /* v3.1: 선생님 시험 문항 수정 (데모) — 문항을 통째로 교체 (기존 id 는 유지) */
    updateExamQuestions: function (examId, questions) {
      var db = this.load();
      var ex = db.exams.filter(function (e) { return e.id === examId; })[0];
      if (!ex) return Promise.reject(new Error('시험을 찾을 수 없어요.'));
      var stamp = Date.now().toString(36);
      db.questions = db.questions.filter(function (q) { return q.examId !== examId; });
      (questions || []).forEach(function (q, i) {
        db.questions.push({
          id: q.id || ('q-' + stamp + '-' + (i + 1) + Math.random().toString(36).slice(2, 4)),
          examId: examId, order: i + 1, kind: q.kind, prompt: q.prompt,
          options: q.kind === 'mc' ? (q.options || []).slice() : [],
          answer: q.answer, explanation: q.explanation || ''
        });
      });
      this.persist();
      return Promise.resolve(db.questions.filter(function (q) { return q.examId === examId; }).map(function (q) { return Object.assign({}, q); }));
    },

    /* v3.8.1: 시험 추가 자료 PDF 올리기 (데모) — 브라우저 안에서 data URL 로 저장해 학생 다운로드까지 이어집니다 */
    uploadExamMaterial: function (p) {
      var self = this;
      var db = this.load();
      var ex = db.exams.filter(function (e) { return e.id === p.examId; })[0];
      if (!ex) return Promise.reject(new Error('시험을 찾을 수 없어요.'));
      if (!Array.isArray(ex.extraMaterials)) ex.extraMaterials = [];
      return blobToDataUrl(p.blob).then(function (dataUrl) {
        if (String(dataUrl).length > 2200000) throw new Error('데모 모드에서는 1.5MB 이하 PDF로 시험해 주세요. (실서버에서는 20MB까지)');
        var mat = {
          name: p.name || '추가 자료.pdf',
          path: 'demo/' + p.classId + '/' + p.examId + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '.pdf',
          size: Number(p.size) || 0, uploadedAt: new Date().toISOString(), url: dataUrl
        };
        ex.extraMaterials = ex.extraMaterials.concat([mat]);
        try { self.persist(); } catch (e) { ex.extraMaterials = ex.extraMaterials.filter(function (m) { return m.path !== mat.path; }); throw e; }
        return { exam: Object.assign({}, ex), extraMaterials: ex.extraMaterials.slice() };
      });
    },
    deleteExamMaterial: function (p) {
      var db = this.load();
      var ex = db.exams.filter(function (e) { return e.id === p.examId; })[0];
      if (!ex) return Promise.reject(new Error('시험을 찾을 수 없어요.'));
      ex.extraMaterials = (ex.extraMaterials || []).filter(function (m) { return m.path !== p.path; });
      this.persist();
      return Promise.resolve({ exam: Object.assign({}, ex), extraMaterials: ex.extraMaterials.slice() });
    },

    /* v3.9: 강좌 추가자료(kind='extra') · 시험대비 자료함(kind='prep') PDF 올리기 (데모) — 브라우저 안에서 data URL 로 저장 */
    uploadClassMaterial: function (p) {
      var self = this;
      var db = this.load();
      if (!Array.isArray(db.classMaterials)) db.classMaterials = [];
      var kind = p.kind === 'prep' ? 'prep' : 'extra';
      return blobToDataUrl(p.blob).then(function (dataUrl) {
        if (String(dataUrl).length > 2200000) throw new Error('데모 모드에서는 1.5MB 이하 PDF로 시험해 주세요. (실서버에서는 20MB까지)');
        var same = db.classMaterials.filter(function (m) { return m.classId === p.classId && m.kind === kind; });
        var mat = {
          id: 'cm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          classId: p.classId, kind: kind, unit: p.unit || '', name: p.name || '자료.pdf',
          path: 'demo/' + p.classId + '/' + kind + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '.pdf',
          size: Number(p.size) || 0, sortOrder: same.length + 1, uploadedAt: new Date().toISOString(), url: dataUrl
        };
        db.classMaterials.push(mat);
        try { self.persist(); } catch (e) { db.classMaterials = db.classMaterials.filter(function (m) { return m.id !== mat.id; }); throw e; }
        return { material: Object.assign({}, mat) };
      });
    },
    deleteClassMaterial: function (p) {
      var db = this.load();
      if (!Array.isArray(db.classMaterials)) db.classMaterials = [];
      db.classMaterials = db.classMaterials.filter(function (m) { return m.id !== p.id; });
      this.persist();
      return Promise.resolve({ ok: true, id: p.id });
    },

    /* 데모: LMS.teacherLogin(pw) 또는 LMS.teacherLogin(email, pw, keep) — keep 이면 이 브라우저에 로그인 유지 */
    teacherLogin: function (emailOrPassword, maybePassword, keep) {
      var password = maybePassword !== undefined ? maybePassword : emailOrPassword;
      var keepMsg = (maybePassword !== undefined) ? !!keep : false;
      if (String(password || '') !== DEMO_PASSWORD) return Promise.reject(new Error('비밀번호가 맞지 않습니다.'));
      try { sessionStorage.removeItem(TEACHER_FLAG); } catch (e) {}
      try { localStorage.removeItem(TEACHER_FLAG); } catch (e) {}
      try { (keepMsg ? localStorage : sessionStorage).setItem(TEACHER_FLAG, '1'); } catch (e) {}
      return Promise.resolve({ email: 'teacher (데모)' });
    },
    teacherLogout: function () {
      try { sessionStorage.removeItem(TEACHER_FLAG); } catch (e) {}
      try { localStorage.removeItem(TEACHER_FLAG); } catch (e) {}
      return Promise.resolve();
    },
    isTeacherAuthed: function () {
      try { return sessionStorage.getItem(TEACHER_FLAG) === '1' || localStorage.getItem(TEACHER_FLAG) === '1'; } catch (e) { return false; }
    },
    /* v3.8: 데모 모드에는 Supabase 세션 토큰이 없습니다 — 자동 발송은 데모 미리보기만 */
    teacherToken: function () { return Promise.resolve(''); },
    resetDemo: function () {
      try { localStorage.removeItem(DEMO_KEY); } catch (e) {}
      this.db = null;
    }
  };

  /* ============================================================
     3. Supabase 어댑터 (REST · Auth · Storage)
     ============================================================ */
  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl).split(',');
    var mime = ((parts[0] || '').match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
    var bin = atob(parts[1] || '');
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(new Error('PDF 파일을 읽지 못했어요.')); };
      r.readAsDataURL(blob);
    });
  }
  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /* DB(snake_case) → 앱(camelCase) 변환 */
  function mapClass(r) {
    return { id: r.id, name: r.name, textbook: r.textbook, schedule: r.schedule || '', unlockedUnit: Number(r.unlocked_unit) || 1, academy: r.academy || 'A', studyCode: r.study_code || '' };
  }
  function mapAssignment(r) { return { id: r.id, classId: r.class_id, title: r.title, description: r.description || '', dueAt: r.due_at, required: !!r.required, createdAt: r.created_at }; }
  /* v3.8.1: 시험 추가 자료(extra_materials jsonb) — DB 스네이크 케이스 ↔ 앱 카멜 케이스 */
  function dbMaterials(list) {
    return (Array.isArray(list) ? list : []).filter(function (m) { return m && m.path; }).map(function (m) {
      return { name: m.name || '추가 자료.pdf', path: m.path, size: Number(m.size) || 0, uploaded_at: m.uploadedAt || m.uploaded_at || new Date().toISOString() };
    });
  }
  function mapMaterial(x) {
    return { name: x.name || '추가 자료.pdf', path: x.path || '', size: Number(x.size) || 0, uploadedAt: x.uploaded_at || x.uploadedAt || '', url: x.url || '' };
  }
  function mapExam(r) {
    var mats = Array.isArray(r.extra_materials)
      ? r.extra_materials.filter(function (x) { return x && x.path; }).map(mapMaterial) : [];
    return { id: r.id, classId: r.class_id, title: r.title, description: r.description || '', durationMin: r.duration_min, dueAt: r.due_at, createdAt: r.created_at, paperUrl: r.paper_url || '', paperName: r.paper_name || '', paperKind: r.paper_kind || '', isPublished: r.is_published !== false,
      extraMaterials: mats, extraSupported: Object.prototype.hasOwnProperty.call(r, 'extra_materials') };
  }
  function mapQuestion(r) { return { id: r.id, examId: r.exam_id, order: r.sort_order, kind: r.kind, prompt: r.prompt, options: r.options || [], answer: r.answer, explanation: r.explanation || '' }; }
  function mapFile(r, src) { return { id: r.id, name: r.file_name || '사진', src: src || '', storagePath: r.storage_path, mime: r.mime, size: r.size_bytes, annotations: Array.isArray(r.annotations) ? r.annotations : [] }; }
  function mapSubmission(r, files) {
    return {
      id: r.id, assignmentId: r.assignment_id, studentId: r.student_id, memo: r.memo || '',
      status: r.status, submittedAt: r.submitted_at, onTime: !!r.on_time,
      marks: r.marks || [], scoreSubmit: r.score_submit, scoreCompletion: r.score_completion,
      scoreAccuracy: r.score_accuracy, comment: r.comment || '', gradedAt: r.graded_at,
      files: files || []
    };
  }
  function mapAttempt(r) {
    return {
      id: r.id, examId: r.exam_id, studentId: r.student_id, answers: r.answers || [],
      detail: r.detail || [], correctCount: r.correct_count, totalCount: r.total_count,
      accuracy: r.accuracy, autoSubmitted: !!r.auto_submitted,
      startedAt: r.started_at, submittedAt: r.submitted_at
    };
  }
  function mapStudent(r) {
    return {
      id: r.id, classId: r.class_id, name: r.name,
      parentPhone: r.parent_phone || r.phone || '', parentPhone2: r.parent_phone_2 || '',
      studentPhone: r.student_phone || '',
      phone: r.parent_phone || r.phone || '',
      active: r.is_active !== false, withdrawnAt: r.withdrawn_at || null
    };
  }
  function mapLesson(r) {
    return {
      id: r.id, classId: r.class_id, unit: r.unit || '', title: r.title,
      youtubeUrl: r.youtube_url || '', publishAt: r.publish_at || r.created_at,
      description: r.description || '', resources: r.resources || []
    };
  }
  /* v3.4: 선생님 출석부 — DB(snake_case) ↔ 앱(camelCase) */
  function mapAttendance(r) {
    return {
      id: r.id, classId: r.class_id, studentId: r.student_id,
      sessionDate: typeof r.session_date === 'string' ? r.session_date.slice(0, 10) : r.session_date,
      status: r.status, memo: r.memo || '', updatedAt: r.updated_at || null
    };
  }
  /* v3.10: 선생님 숙제 체크 — DB(snake_case) ↔ 앱(camelCase) */
  function mapHomeworkCheck(r) {
    var ws = (r.wrong_status === 'done' || r.wrong_status === 'not_done' || r.wrong_status === 'none') ? r.wrong_status : (r.is_wrong_done ? 'done' : null);
    return {
      id: r.id, classId: r.class_id, homeworkId: r.homework_id, studentId: r.student_id,
      status: r.status, source: r.source || null,
      isGraded: !!r.is_graded, wrongStatus: ws, isWrongDone: ws === 'done', hasSolution: !!r.has_solution,
      completionAmount: r.completion_amount || null,
      memo: r.memo || '', checkedBy: r.checked_by || '', updatedAt: r.updated_at || null
    };
  }
  /* v3.11: 문자 발송 내역 — DB(snake_case) ↔ 앱(camelCase) */
  function mapSmsLog(r) {
    return {
      id: r.id, classId: r.class_id || null, studentId: r.student_id || null,
      studentName: r.student_name || '', recipientPhone: r.recipient_phone || '',
      category: r.category || 'other', msgType: r.msg_type || 'SMS', costWon: Number(r.cost_won) || 0,
      message: r.message || '', status: r.status || 'sent', providerMsgId: r.provider_msg_id || '',
      sentBy: r.sent_by || 'teacher', createdAt: r.created_at || null
    };
  }
  /* v2.6: 강의 시청 진도 — DB(snake_case) · 데모(camelCase) 모두 같은 모양으로 변환 */
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function round2(v) { return Math.round(Number(v) * 100) / 100; }
  var RATE_MIN = 0.25, RATE_MAX = 4;
  function mergeRanges(list) {
    var arr = [];
    (Array.isArray(list) ? list : []).forEach(function (r) {
      if (!Array.isArray(r) || r.length < 2) return;
      var a = Math.floor(num(r[0], 0)), b = Math.floor(num(r[1], 0));
      if (b > a) arr.push([Math.max(0, a), Math.max(0, b)]);
    });
    arr.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
    var out = [];
    arr.forEach(function (r) {
      if (out.length && r[0] <= out[out.length - 1][1]) {
        if (r[1] > out[out.length - 1][1]) out[out.length - 1][1] = r[1];
      } else {
        out.push([r[0], r[1]]);
      }
    });
    /* 아주 긴 강의에서도 저장본이 무한정 커지지 않게 500구간으로 제한 (가까운 두 구간을 합침) */
    while (out.length > 500) {
      var best = 0, bestGap = Infinity;
      for (var i = 0; i < out.length - 1; i++) {
        var g = out[i + 1][0] - out[i][1];
        if (g < bestGap) { bestGap = g; best = i; }
      }
      out[best] = [out[best][0], out[best + 1][1]];
      out.splice(best + 1, 1);
    }
    return out;
  }
  function rangesLength(list) {
    var s = 0;
    (Array.isArray(list) ? list : []).forEach(function (r) {
      if (Array.isArray(r) && r.length >= 2) s += Math.max(num(r[1], 0) - num(r[0], 0), 0);
    });
    return Math.round(s);
  }
  /* v3.0: 시험 응시 세션(진행 중) — 서버 exam_sessions(jsonb)과 데모 저장본을 같은 모양으로 변환 */
  function sessionError(code, msg) { var e = new Error(msg); e.code = code; return e; }
  function normExamAnswers(list, n) {
    var out = [];
    var src = Array.isArray(list) ? list : [];
    for (var i = 0; i < Math.max(n, 0); i++) {
      var v = src[i];
      if (v === undefined || v === null) out.push(null);
      else out.push(String(v).slice(0, 200));
    }
    return out;
  }
  function mapExamSession(r) {
    if (!r) return null;
    var exp = r.expires_at || r.expiresAt || null;
    var nowIso = r.server_now || r.serverNow || null;
    var remain = r.remaining_sec != null ? r.remaining_sec : r.remainingSec;
    var nowMs = nowIso ? new Date(nowIso).getTime() : Date.now();
    if (remain == null && exp) remain = Math.max(0, Math.round((new Date(exp).getTime() - nowMs) / 1000));
    var st = r.status;
    if (!st) st = (exp && new Date(exp).getTime() <= nowMs) ? 'expired' : 'in_progress';
    var idxRaw = r.index_no != null ? r.index_no : (r.index != null ? r.index : r.indexNo);
    return {
      examId: r.exam_id || r.examId || '',
      studentId: r.student_id || r.studentId || '',
      startedAt: r.started_at || r.startedAt || null,
      expiresAt: exp,
      answers: Array.isArray(r.answers) ? r.answers : [],
      index: Math.max(0, parseInt(idxRaw, 10) || 0),
      remainingSec: Math.max(0, Math.round(Number(remain) || 0)),
      status: st === 'expired' ? 'expired' : 'in_progress',
      serverNow: nowIso
    };
  }
  function demoSessionView(cur, nowMs) {
    return mapExamSession({
      exam_id: cur.examId, student_id: cur.studentId, started_at: cur.startedAt, expires_at: cur.expiresAt,
      answers: cur.answers, index_no: cur.index, server_now: new Date(nowMs).toISOString()
    });
  }
  function examSessionError(e) {
    var msg = String((e && e.message) || '');
    if (/ALREADY_SUBMITTED/.test(msg)) return sessionError('ALREADY_SUBMITTED', '이미 제출한 시험입니다.');
    if (/EXAM_CLOSED/.test(msg)) return sessionError('EXAM_CLOSED', '마감된 시험입니다.');
    if (/EXAM_NOT_FOUND/.test(msg)) return sessionError('EXAM_NOT_FOUND', '시험을 찾을 수 없어요.');
    if (/NO_SESSION/.test(msg)) return sessionError('NO_SESSION', '시험 응시 정보를 찾을 수 없어요.');
    if (/WITHDRAWN/.test(msg)) return sessionError('WITHDRAWN', WITHDRAWN_MSG);
    if (/NOT_FOUND/.test(msg)) return sessionError('NOT_FOUND', '로그인 정보를 찾을 수 없어요.');
    return friendlyNetError(e);
  }
  function mapProgress(r) {
    var ranges = Array.isArray(r.watched_ranges) ? r.watched_ranges : (Array.isArray(r.watchedRanges) ? r.watchedRanges : []);
    var dur = r.duration_sec != null ? r.duration_sec : r.durationSec;
    var durN = dur != null && num(dur, 0) > 0 ? Math.round(num(dur, 0)) : null;
    var count = num(r.completed_count != null ? r.completed_count : r.completedCount, 0);
    var unique = num(r.unique_watched_sec != null ? r.unique_watched_sec : r.uniqueWatchedSec, -1);
    if (unique < 0) unique = rangesLength(ranges);
    if (durN && unique > durN) unique = durN;
    var fullRaw = r.is_full_watch != null ? r.is_full_watch : r.isFullWatch;
    var full = fullRaw != null ? !!fullRaw : (!!durN && Math.round(unique / durN * 100) >= 90);
    return {
      lessonId: r.lesson_id || r.lessonId || '',
      studentId: r.student_id || r.studentId || '',
      status: r.status === 'completed' ? 'completed' : 'watching',
      completedCount: Math.max(0, Math.round(count)),
      lastPositionSec: Math.max(0, Math.round(num(r.last_position_sec != null ? r.last_position_sec : r.lastPositionSec, 0))),
      durationSec: durN,
      watchedRanges: mergeRanges(ranges),
      uniqueWatchedSec: Math.max(0, Math.round(unique)),
      isFullWatch: full,
      lastPlaybackRate: num(r.last_playback_rate != null ? r.last_playback_rate : r.lastPlaybackRate, 1),
      maxPlaybackRate: num(r.max_playback_rate != null ? r.max_playback_rate : r.maxPlaybackRate, 1),
      rateWeightedSec: num(r.rate_weighted_sec != null ? r.rate_weighted_sec : r.rateWeightedSec, 0),
      wallWatchedSec: num(r.wall_watched_sec != null ? r.wall_watched_sec : r.wallWatchedSec, 0),
      startedAt: r.started_at || r.startedAt || null,
      completedAt: r.completed_at || r.completedAt || null,
      updatedAt: r.updated_at || r.updatedAt || null
    };
  }

  var sb = {
    session: null,
    storage: 'session',   /* v3.0: 선생님 '이 기기에서 로그인 유지' — 'session'(기본) | 'local' */
    init: function () {
      /* 부팅 시 sessionStorage → localStorage 순서로 세션 확인 */
      this.session = null; this.storage = 'session';
      try {
        var raw = sessionStorage.getItem(SB_SESSION_KEY);
        if (raw) { this.session = JSON.parse(raw); this.storage = 'session'; return; }
      } catch (e) {}
      try {
        var rawL = localStorage.getItem(SB_SESSION_KEY);
        if (rawL) { this.session = JSON.parse(rawL); this.storage = 'local'; }
      } catch (e) {}
    },
    /* 리프레시 토큰 갱신 등 세션 변경은 처음 저장된 곳(같은 저장소)에 기록 */
    saveSession: function () {
      try {
        var target = this.storage === 'local' ? localStorage : sessionStorage;
        var other = this.storage === 'local' ? sessionStorage : localStorage;
        other.removeItem(SB_SESSION_KEY);
        if (this.session) target.setItem(SB_SESSION_KEY, JSON.stringify(this.session));
        else target.removeItem(SB_SESSION_KEY);
      } catch (e) {}
    },
    clearSession: function () {
      this.session = null;
      try { sessionStorage.removeItem(SB_SESSION_KEY); } catch (e) {}
      try { localStorage.removeItem(SB_SESSION_KEY); } catch (e) {}
    },
    expired: function () {
      var s = this.session;
      if (!s || !s.access_token) return true;
      if (!s.expires_at) return false;
      return (Number(s.expires_at) * 1000) <= Date.now() + 30000;
    },
    /* 액세스 토큰이 만료됐으면 refresh_token 으로 갱신 — 갱신본도 같은 저장소에 기록 */
    refresh: function () {
      var self = this;
      var s = this.session;
      if (!s || !s.refresh_token) return Promise.resolve(false);
      return fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (!res.ok || !j.access_token) { self.clearSession(); return false; }
          self.session = {
            access_token: j.access_token, refresh_token: j.refresh_token || s.refresh_token,
            expires_at: j.expires_at || (j.expires_in ? Math.floor(Date.now() / 1000) + Number(j.expires_in) : null),
            user: j.user || s.user
          };
          self.saveSession();
          return true;
        });
      }).catch(function () { return false; });
    },
    ensureFresh: function () {
      if (!this.session || !this.session.access_token) return Promise.resolve(false);
      if (!this.expired()) return Promise.resolve(true);
      return this.refresh();
    },
    token: function () {
      return this.session && this.session.access_token ? this.session.access_token : SUPABASE_KEY;
    },
    request: function (path, opts) {
      opts = opts || {};
      var headers = Object.assign({
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + this.token()
      }, opts.headers || {});
      var body = opts.body;
      if (body !== undefined && !(body instanceof Blob) && typeof body !== 'string') {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
      }
      return fetch(SUPABASE_URL + path, { method: opts.method || 'GET', headers: headers, body: body })
        .catch(function (e) { throw friendlyNetError(e); })
        .then(function (res) {
          return res.text().then(function (text) {
            if (!res.ok) {
              var detail = '';
              try { var j = JSON.parse(text); detail = j.message || j.error_description || j.error || j.msg || ''; } catch (e) {}
              var err = new Error(detail || ('요청에 실패했어요 (' + res.status + ')'));
              err.status = res.status;
              err.detail = detail;
              throw err;
            }
            if (!text) return null;
            try { return JSON.parse(text); } catch (e) { return text; }
          });
        });
    },
    rest: function (path, opts) { return this.request('/rest/v1/' + path, opts); },
    rpc: function (fn, body) { return this.request('/rest/v1/rpc/' + fn, { method: 'POST', body: body }); },
    encodePath: function (path) {
      return String(path).split('/').map(encodeURIComponent).join('/');
    },
    signPath: function (path) {
      return this.signBucketPath(CFG.BUCKET, path);
    },
    /* v3.8.1: 버킷을 지정한 임시 서명 URL (시험 추가 자료 exam-materials 등) */
    signBucketPath: function (bucket, path) {
      return this.request('/storage/v1/object/sign/' + bucket + '/' + this.encodePath(path), {
        method: 'POST', body: { expiresIn: 3600 }
      }).then(function (r) {
        if (!r || !r.signedURL) return '';
        return SUPABASE_URL + '/storage/v1' + r.signedURL;
      });
    },
    /* v3.8.1: PDF 같은 임의 파일을 지정한 버킷에 올리기 */
    uploadBlob: function (bucket, path, blob, contentType) {
      return fetch(SUPABASE_URL + '/storage/v1/object/' + bucket + '/' + this.encodePath(path), {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + this.token(),
          'Content-Type': contentType || 'application/octet-stream',
          'cache-control': '3600',
          'x-upsert': 'false'
        },
        body: blob
      }).catch(function (e) {
        var net = friendlyNetError(e);
        if (net.code === 'NETWORK') {
          var ne = new Error('추가 자료를 올리지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
          ne.code = 'NETWORK';
          throw ne;
        }
        throw net;
      }).then(function (res) {
        if (!res.ok) {
          if (res.status === 413) throw new Error('추가 자료 PDF가 너무 커요. 20MB 이하로 올려 주세요.');
          if (res.status === 404) throw new Error('추가 자료 저장소가 아직 연결되지 않았어요.');
          throw new Error('추가 자료를 올리지 못했어요. 잠시 후 다시 시도해 주세요.');
        }
        return true;
      });
    },
    /* v3.8.1: 버킷 객체 삭제 — 실패해도 앱 흐름을 막지 않음 */
    removeBucketObject: function (bucket, path) {
      return fetch(SUPABASE_URL + '/storage/v1/object/' + bucket + '/' + this.encodePath(path), {
        method: 'DELETE',
        headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + this.token() }
      }).catch(function () { return null; }).then(function (res) { return !!(res && res.ok); });
    },
    uploadDataUrl: function (path, dataUrl) {
      var blob = dataUrlToBlob(dataUrl);
      return fetch(SUPABASE_URL + '/storage/v1/object/' + CFG.BUCKET + '/' + this.encodePath(path), {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + this.token(),
          'Content-Type': blob.type || 'image/jpeg',
          'cache-control': '3600',
          'x-upsert': 'false'
        },
        body: blob
      }).catch(function (e) {
        var net = friendlyNetError(e);
        if (net.code === 'NETWORK') {
          var ne = new Error('사진을 올리지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
          ne.code = 'NETWORK';
          throw ne;
        }
        throw net;
      }).then(function (res) {
        if (!res.ok) {
          if (res.status === 413) throw new Error('사진 용량이 너무 커요. 사진 수를 줄여 다시 시도해 주세요.');
          throw new Error('사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.');
        }
        return true;
      });
    }
  };

  function hydrateSubmission(row) {
    var files = (row.submission_files || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; });
    return Promise.all(files.map(function (f) {
      return sb.signPath(f.storage_path).then(function (url) { return mapFile(f, url); })
        .catch(function () { return mapFile(f, ''); });
    })).then(function (mapped) { return mapSubmission(row, mapped); });
  }

  /* v3.8.1: 시험 추가 자료(exam-materials 버킷)의 임시 서명 URL 을 채웁니다 — 비공개 버킷 · 1시간 유효 */
  function signExamMaterials(list) {
    var jobs = [];
    (list || []).forEach(function (e) {
      (e.extraMaterials || []).forEach(function (m) {
        if (!m.path) return;
        jobs.push(sb.signBucketPath('exam-materials', m.path).then(function (url) { m.url = url || ''; })
          .catch(function () { m.url = ''; }));
      });
    });
    return jobs.length ? Promise.all(jobs).then(function () { return list; }) : Promise.resolve(list);
  }

  /* v3.9: 강좌 추가자료(kind='extra') · 시험대비 자료함(kind='prep') — class_materials 테이블 + class-materials 버킷 */
  function mapClassMaterial(r) {
    return { id: r.id, classId: r.class_id, kind: r.kind === 'prep' ? 'prep' : 'extra', unit: r.unit || '', name: r.name || '자료.pdf', path: r.path || '', size: Number(r.size) || 0, sortOrder: Number(r.sort_order) || 0, uploadedAt: r.created_at || '', url: r.url || '' };
  }
  function signClassMaterials(list) {
    var jobs = [];
    (list || []).forEach(function (m) {
      if (!m.path) return;
      jobs.push(sb.signBucketPath('class-materials', m.path).then(function (url) { m.url = url || ''; })
        .catch(function () { m.url = ''; }));
    });
    return jobs.length ? Promise.all(jobs).then(function () { return list; }) : Promise.resolve(list);
  }

  var supa = {
    getClasses: function () {
      return sb.rest('classes?select=id,name,textbook,schedule,unlocked_unit,academy,study_code&order=created_at.asc')
        .then(function (rows) { return (rows || []).map(mapClass); });
    },

    findClassesByCode: function (code) {
      var cd = encodeURIComponent(String(code || '').trim());
      return sb.rest('classes?access_code=eq.' + cd + '&select=id,name,textbook,schedule,unlocked_unit,academy,study_code')
        .then(function (rows) { return (rows || []).map(mapClass); });
    },

    studentLoginByCode: function (code, name) {
      return sb.rpc('student_login_code', { p_code: String(code || '').trim(), p_name: String(name || '').trim() })
        .then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          if (!row || !row.id) throw new Error('입장에 실패했어요. 입장 코드와 이름을 확인해 주세요.');
          return { id: row.id, classId: row.classId, name: row.name, cls: row.cls || null };
        })
        .catch(function (e) {
          if (/INVALID_CODE/.test(e.message)) throw new Error('입장 코드를 확인해 주세요.');
          if (/INVALID_NAME/.test(e.message)) throw new Error('이름을 확인해 주세요.');
          if (/WITHDRAWN/.test(e.message)) throw new Error(WITHDRAWN_MSG);
          if (/NOT_FOUND|AMBIGUOUS/.test(e.message)) throw new Error('입장 코드와 이름을 확인해 주세요.');
          throw e;
        });
    },

    /* v4.2: 이름 + 학부모님 휴대폰 가운데 4자리 로그인 — student_login_parent4 RPC(서버에서 번호는 반환하지 않음)
       1차 기준: 학부모 번호(parent_phone)의 가운데 4자리 → RPC p_mid4
       AMBIGUOUS(동명이인 + 가운데 4자리 충돌)면 뒷 4자리 입력칸을 띄우고(last4 → RPC p_last4),
       뒷 4자리로도 특정 못 하면 "선생님께 문의해 주세요." 안내 */
    studentLoginByParent4: function (name, mid4, last4) {
      var params = { p_name: String(name || '').trim(), p_mid4: digitOnly(mid4) };
      var last = digitOnly(last4 || '');
      if (last) params.p_last4 = last;
      return sb.rpc('student_login_parent4', params)
        .then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          if (!row || !row.id) throw new Error(LOGIN_MISMATCH_MSG);
          return { id: row.id, classId: row.classId, name: row.name, cls: row.cls || null };
        })
        .catch(function (e) {
          if (/INVALID_NAME/.test(e.message)) throw new Error('이름을 입력해 주세요.');
          if (/INVALID_MID4/.test(e.message)) throw new Error(MID4_MSG);
          if (/INVALID_LAST4/.test(e.message)) throw new Error(LAST4_MSG);
          if (/WITHDRAWN/.test(e.message)) throw new Error(WITHDRAWN_MSG);
          if (/AMBIGUOUS_LAST/.test(e.message)) throw loginError('AMBIGUOUS_LAST', NEED_TEACHER_MSG);
          if (/AMBIGUOUS/.test(e.message)) {
            if (last) throw loginError('AMBIGUOUS_LAST', NEED_TEACHER_MSG);
            throw loginError('AMBIGUOUS', LOGIN_AMBIGUOUS_MSG);
          }
          if (/NOT_FOUND/.test(e.message)) throw new Error(LOGIN_MISMATCH_MSG);
          throw e;
        });
    },

    /* v2.7: 저장된 로그인 세션의 반 재확인 — student_refresh_session RPC (전화번호 미반환) */
    refreshStudentSession: function (studentId) {
      return sb.rpc('student_refresh_session', { p_student_id: studentId })
        .then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          if (!row || !row.id) throw new Error('로그인 정보를 찾을 수 없어요.');
          return { id: row.id, classId: row.classId, name: row.name, cls: row.cls || null };
        })
        .catch(function (e) {
          if (/WITHDRAWN/.test(e.message || '')) throw loginError('WITHDRAWN', WITHDRAWN_MSG);
          if (/NOT_FOUND/.test(e.message || '')) throw loginError('NOT_FOUND', '로그인 정보를 찾을 수 없어요.');
          throw friendlyNetError(e);
        });
    },

    studentLogin: function (classId, name, code) {
      return sb.rpc('student_login', { p_class_id: classId, p_name: name, p_code: code })
        .then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          if (!row) throw new Error('입장에 실패했어요. 이름과 출석 코드를 확인해 주세요.');
          return { id: row.id, classId: row.class_id, name: row.name };
        })
        .catch(function (e) {
          if (/INVALID_CODE/.test(e.message)) throw new Error('출석 코드가 맞지 않습니다.');
          if (/INVALID_NAME/.test(e.message)) throw new Error('이름을 확인해 주세요.');
          if (/WITHDRAWN/.test(e.message)) throw new Error(WITHDRAWN_MSG);
          throw e;
        });
    },

    getStudentOverview: function (classId, studentId) {
      return Promise.all([
        sb.rest('assignments?class_id=eq.' + classId + '&select=*&order=due_at.asc'),
        sb.rest('exams?class_id=eq.' + classId + '&is_published=eq.true&select=*&order=due_at.asc'),
        sb.rest('submissions?student_id=eq.' + studentId + '&select=*,submission_files(*)'),
        sb.rest('exam_attempts?student_id=eq.' + studentId + '&select=*'),
        sb.rest('lessons?class_id=eq.' + classId + '&select=*&order=publish_at.asc'),
        sb.rest('classes?id=eq.' + classId + '&select=unlocked_unit&limit=1'),
        sb.rpc('get_lesson_progress', { p_student_id: studentId }).catch(function () { return []; }),
        sb.rpc('get_exam_sessions', { p_student_id: studentId }).catch(function () { return null; }),
        sb.rest('class_materials?class_id=eq.' + classId + '&select=*&order=sort_order.asc,created_at.asc').catch(function () { return []; })   /* v3.9 */
      ]).then(function (res) {
        var aRows = res[0] || [], eRows = res[1] || [], sRows = res[2] || [], attRows = res[3] || [], lRows = res[4] || [], cRows = res[5] || [];
        var pRows = res[6] || [];
        var sessRows = (res[7] && Array.isArray(res[7].sessions)) ? res[7].sessions : [];
        var examIds = eRows.map(function (e) { return e.id; });
        var qP = examIds.length
          ? sb.rest('exam_questions?exam_id=in.(' + examIds.join(',') + ')&select=*&order=sort_order.asc')
          : Promise.resolve([]);
        return qP.then(function (qRows) {
          return Promise.all(sRows.map(hydrateSubmission)).then(function (subs) {
            var assignments = aRows.map(mapAssignment).map(function (a) {
              a.submission = subs.filter(function (s) { return s.assignmentId === a.id; })[0] || null;
              return a;
            });
            var exams = eRows.map(mapExam).map(function (e) {
              e.questions = (qRows || []).filter(function (q) { return q.exam_id === e.id; }).map(mapQuestion);
              e.attempt = (attRows || []).filter(function (a) { return a.exam_id === e.id; }).map(mapAttempt)[0] || null;
              var ss = sessRows.filter(function (x) { return x.exam_id === e.id; })[0] || null;
              e.session = (!e.attempt && ss) ? mapExamSession(ss) : null;
              return e;
            });
            return signExamMaterials(exams).then(function (signedExams) {
              var cms = (Array.isArray(res[8]) ? res[8] : []).map(mapClassMaterial);
              return signClassMaterials(cms).then(function (signedMats) {
                return { assignments: assignments, exams: signedExams, lessons: lRows.map(mapLesson), classMaterials: signedMats, unlockedUnit: cRows[0] ? (Number(cRows[0].unlocked_unit) || 1) : 1, lessonProgress: (Array.isArray(pRows) ? pRows : []).map(mapProgress) };
              });
            });
          });
        });
      });
    },

    /* v2.6: 강의 시청 진도 저장 — set_lesson_progress RPC (security definer · 재원 학생 검증) */
    setLessonProgress: function (p) {
      var body = { p_student_id: p.studentId, p_lesson_id: p.lessonId };
      if (p.status != null) body.p_status = p.status;
      if (p.positionSec != null) body.p_position_sec = Math.floor(Number(p.positionSec) || 0);
      if (p.durationSec != null) body.p_duration_sec = Math.floor(Number(p.durationSec) || 0);
      if (p.resetPosition) body.p_reset_position = true;
      if (p.downgrade) body.p_downgrade = true;
      if (p.completeDelta) body.p_complete_delta = Number(p.completeDelta) || 0;
      if (p.watchedRanges != null) body.p_watched_ranges = mergeRanges(p.watchedRanges);
      if (p.lastPlaybackRate != null) body.p_last_playback_rate = round2(p.lastPlaybackRate);
      if (p.rateWeightedSec != null) body.p_rate_weighted_sec = round2(p.rateWeightedSec);
      if (p.wallWatchedSec != null) body.p_wall_watched_sec = round2(p.wallWatchedSec);
      return sb.rpc('set_lesson_progress', body)
        .then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          if (!row) throw new Error('시청 진도를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
          return mapProgress(row);
        })
        .catch(function (e) {
          if (e && /WITHDRAWN/.test(e.message || '')) throw new Error(WITHDRAWN_MSG);
          if (e && /LESSON_NOT_FOUND/.test(e.message || '')) throw new Error('강의를 찾을 수 없어요.');
          if (e && /INVALID_STATUS/.test(e.message || '')) throw new Error('시청 상태를 저장하지 못했어요.');
          throw friendlyNetError(e);
        });
    },

    /* 사진 업로드 → 제출 기록 → 파일 목록 순서로 저장합니다.
       · 사진을 먼저 Storage에 올리므로, 사진 업로드가 실패하면 제출 기록이 남지 않아 그대로 다시 시도할 수 있어요.
       · 예전에 사진 업로드가 중간에 끊겨 비어 있던(파일 0장) 제출 기록이 있으면, 그 기록에 이어서 사진을 붙입니다.
         (그래서 "이미 제출한 숙제입니다."로 막혀 영영 낼 수 없는 상태가 생기지 않습니다.) */
    submitHomework: function (p) {
      var photos = p.photos || [];
      var existingId = null;
      var uploadedPaths = [];
      return sb.rest('submissions?assignment_id=eq.' + p.assignmentId + '&student_id=eq.' + p.studentId + '&select=id,submission_files(id)')
        .then(function (existing) {
          if (existing && existing.length) {
            var row = existing[0];
            if (row.submission_files && row.submission_files.length) throw new Error('이미 제출한 숙제입니다.');
            existingId = row.id; /* 사진이 없는 제출 기록 — 이어서 올립니다 */
          }
          var chain = Promise.resolve();
          photos.forEach(function (dataUrl, i) {
            chain = chain.then(function () {
              var path = p.classId + '/' + p.assignmentId + '/' + p.studentId + '/' + newId() + '.jpg';
              return sb.uploadDataUrl(path, dataUrl).then(function () {
                uploadedPaths.push(path);
                if (typeof p.onProgress === 'function') { try { p.onProgress(i + 1, photos.length); } catch (err) {} }
              });
            });
          });
          return chain;
        })
        .then(function () {
          if (existingId) return { id: existingId };
          var now = new Date();
          return sb.rest('submissions', {
            method: 'POST', headers: { Prefer: 'return=representation' },
            body: {
              assignment_id: p.assignmentId, student_id: p.studentId,
              memo: String(p.memo || '').trim(), status: 'submitted',
              submitted_at: now.toISOString(),
              on_time: p.dueAt ? now.getTime() <= new Date(p.dueAt).getTime() : true
            }
          }).then(function (rows) { return rows[0]; });
        })
        .then(function (subRow) {
          var files = uploadedPaths.map(function (path, i) {
            return {
              submission_id: subRow.id, storage_path: path,
              file_name: '사진' + (i + 1) + '.jpg', mime: 'image/jpeg', sort_order: i
            };
          });
          if (!files.length) return mapSubmission(subRow, []);
          return sb.rest('submission_files', { method: 'POST', body: files }).then(function () {
            return mapSubmission(subRow, files.map(function (f, i) {
              return { id: subRow.id + '-f' + (i + 1), name: f.file_name, src: '', storagePath: f.storage_path, mime: f.mime };
            }));
          });
        })
        .catch(function (e) {
          if (e && (e.status === 403 || /row-level security/i.test(e.message || ''))) throw new Error(WITHDRAWN_MSG);
          throw friendlyNetError(e);
        });
    },

    saveExamAttempt: function (p) {
      return sb.rest('exam_questions?exam_id=eq.' + p.examId + '&select=*&order=sort_order.asc')
        .then(function (qRows) {
          var questions = (qRows || []).map(mapQuestion);
          var graded = gradeAnswers(questions, p.answers);
          return sb.rest('exam_attempts', {
            method: 'POST', headers: { Prefer: 'return=representation' },
            body: {
              exam_id: p.examId, student_id: p.studentId, answers: p.answers,
              detail: graded.detail, correct_count: graded.correctCount,
              total_count: graded.totalCount, accuracy: graded.accuracy,
              auto_submitted: !!p.autoSubmitted, started_at: p.startedAt || null,
              submitted_at: new Date().toISOString()
            }
          }).catch(function (e) {
            if (e.status === 409) throw new Error('이미 제출한 시험입니다.');
            if (e.status === 403 || /row-level security/i.test(e.message || '')) throw new Error(WITHDRAWN_MSG);
            throw e;
          }).then(function (rows) { return mapAttempt(rows[0]); });
        });
    },

    /* v3.0: 서버 기준 시험 응시 세션 — 시작 시각 고정 · 답안 초안 · 기기 간 타이머 동기화 (security definer RPC) */
    startExamSession: function (p) {
      return sb.rpc('start_exam_session', { p_exam_id: p.examId, p_student_id: p.studentId })
        .then(function (r) { return mapExamSession(Array.isArray(r) ? r[0] : r); })
        .catch(function (e) { throw examSessionError(e); });
    },

    saveExamSession: function (p) {
      var body = { p_exam_id: p.examId, p_student_id: p.studentId, p_answers: p.answers || [] };
      if (p.index != null) body.p_index = Math.max(0, parseInt(p.index, 10) || 0);
      return sb.rpc('save_exam_session', body)
        .then(function (r) { return mapExamSession(Array.isArray(r) ? r[0] : r); })
        .catch(function (e) { throw examSessionError(e); });
    },

    getExamSessions: function (studentId) {
      return sb.rpc('get_exam_sessions', { p_student_id: studentId })
        .then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          var list = (row && Array.isArray(row.sessions)) ? row.sessions : [];
          return { serverNow: (row && row.server_now) || null, sessions: list.map(function (x) { return mapExamSession(x); }) };
        })
        .catch(function (e) { throw examSessionError(e); });
    },

    finishExamSession: function (p) {
      return sb.rpc('finish_exam_session', { p_exam_id: p.examId, p_student_id: p.studentId })
        .then(function (r) { return Array.isArray(r) ? r[0] : r; })
        .catch(function (e) { throw examSessionError(e); });
    },

    getTeacherClass: function (classId) {
      return Promise.all([
        sb.rest('classes?id=eq.' + classId + '&select=id,name,textbook,schedule,unlocked_unit,academy,study_code&limit=1'),
        sb.rest('students?class_id=eq.' + classId + '&select=*&order=created_at.asc'),
        sb.rest('assignments?class_id=eq.' + classId + '&select=*&order=due_at.asc'),
        sb.rest('exams?class_id=eq.' + classId + '&select=*&order=due_at.asc')
      ]).then(function (res) {
        var cRows = res[0] || [], stRows = res[1] || [], aRows = res[2] || [], eRows = res[3] || [];
        var students = stRows.map(mapStudent);
        var sIds = students.map(function (s) { return s.id; });
        var examIds = eRows.map(function (e) { return e.id; });
        var qP = examIds.length
          ? sb.rest('exam_questions?exam_id=in.(' + examIds.join(',') + ')&select=*&order=sort_order.asc')
          : Promise.resolve([]);
        var sP = sIds.length
          ? sb.rest('submissions?student_id=in.(' + sIds.join(',') + ')&select=*,submission_files(*)')
          : Promise.resolve([]);
        var attP = sIds.length
          ? sb.rest('exam_attempts?student_id=in.(' + sIds.join(',') + ')&select=*')
          : Promise.resolve([]);
        var lesP = sb.rest('lessons?class_id=eq.' + classId + '&select=*&order=publish_at.asc');
        var progP = sIds.length
          ? sb.rest('lesson_progress?student_id=in.(' + sIds.join(',') + ')&select=*')
          : Promise.resolve([]);
        var attdayP = sb.rest('attendance?class_id=eq.' + classId + '&select=*');   /* v3.4: 선생님 출석부 */
        var cmP = sb.rest('class_materials?class_id=eq.' + classId + '&select=*&order=sort_order.asc,created_at.asc').catch(function () { return []; });   /* v3.9: 강좌 추가자료·시험대비 자료함 */
        /* v3.10: 숙제 체크 — homework_checks 테이블이 아직 없는 DB에서도 화면이 깨지지 않도록 [] 로 대체하고 supported=false 를 남김 */
        var hwcSupported = true;
        var hwcP = sb.rest('homework_checks?class_id=eq.' + classId + '&select=*').catch(function () { hwcSupported = false; return []; });
        /* v3.11: 문자 발송 내역 — sms_logs 테이블이 아직 없는 DB에서도 화면이 깨지지 않도록 [] + supported=false */
        var smsLogsSupported = true;
        var smsLogsP = sb.rest('sms_logs?class_id=eq.' + classId + '&select=*&order=created_at.desc&limit=200').catch(function () { smsLogsSupported = false; return []; });
        return Promise.all([qP, sP, attP, lesP, progP, attdayP, cmP, hwcP, smsLogsP]).then(function (more) {
          return Promise.all((more[1] || []).map(hydrateSubmission)).then(function (subs) {
            var tExams = eRows.map(mapExam);
            var cmsT = (more[6] || []).map(mapClassMaterial);
            return signExamMaterials(tExams).then(function (signedExams) {
              return signClassMaterials(cmsT).then(function (signedMats) {
                return {
                  'class': cRows[0] ? mapClass(cRows[0]) : { id: classId, name: '', textbook: 'guide', schedule: '' },
                  students: students,
                  assignments: aRows.map(mapAssignment),
                  exams: signedExams,
                  questions: (more[0] || []).map(mapQuestion),
                  submissions: subs,
                  attempts: (more[2] || []).map(mapAttempt),
                  lessons: (more[3] || []).map(mapLesson),
                  lessonProgress: (more[4] || []).map(mapProgress),
                  classMaterials: signedMats,
                  attendance: (more[5] || []).map(mapAttendance),
                  homeworkChecks: (more[7] || []).map(mapHomeworkCheck),   /* v3.10: 숙제 체크 */
                  hwChecksSupported: hwcSupported,   /* v3.10: homework_checks 테이블 조회 성공 여부 */
                  smsLogs: (more[8] || []).map(mapSmsLog),   /* v3.11: 문자 발송 내역 */
                  smsLogsSupported: smsLogsSupported   /* v3.11: sms_logs 테이블 조회 성공 여부 */
                };
              });
            });
          });
        });
      });
    },

    /* v3.4: 출석부 저장 — upsert (unique: class_id, student_id, session_date) · 선생님(authenticated · attendance_teacher_all) */
    saveAttendance: function (classId, rows) {
      var now = new Date().toISOString();
      var list = (rows || []).filter(function (r) { return r && r.studentId && r.sessionDate && r.status; }).map(function (r) {
        return {
          class_id: classId, student_id: r.studentId, session_date: r.sessionDate,
          status: r.status, memo: r.memo || '', updated_at: now
        };
      });
      if (!list.length) return Promise.resolve([]);
      return sb.rest('attendance?on_conflict=class_id,student_id,session_date', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: list
      }).then(function (out) { return (out || []).map(mapAttendance); })
        .catch(function (e) { throw friendlyNetError(e); });
    },

    /* v3.4: 출석 한 줄 삭제 (체크 해제) */
    deleteAttendance: function (classId, studentId, sessionDate) {
      return sb.rest('attendance?class_id=eq.' + encodeURIComponent(classId) +
        '&student_id=eq.' + encodeURIComponent(studentId) +
        '&session_date=eq.' + encodeURIComponent(sessionDate), { method: 'DELETE' })
        .then(function () { return { ok: true }; })
        .catch(function (e) { throw friendlyNetError(e); });
    },

    /* v3.4: 그날 출석 전체 삭제 (초기화) */
    clearAttendanceDay: function (classId, sessionDate) {
      return sb.rest('attendance?class_id=eq.' + encodeURIComponent(classId) +
        '&session_date=eq.' + encodeURIComponent(sessionDate), { method: 'DELETE' })
        .then(function () { return { ok: true }; })
        .catch(function (e) { throw friendlyNetError(e); });
    },

    /* v3.10: 숙제 체크 저장 — upsert (unique: homework_id, student_id) · 선생님(authenticated · homework_checks_teacher_all) */
    saveHomeworkChecks: function (classId, rows) {
      var now = new Date().toISOString();
      var list = (rows || []).filter(function (r) { return r && r.homeworkId && r.studentId && r.status; }).map(function (r) {
        var ws = (r.wrongStatus === 'done' || r.wrongStatus === 'not_done' || r.wrongStatus === 'none') ? r.wrongStatus : (r.isWrongDone ? 'done' : null);
        return {
          class_id: classId, homework_id: r.homeworkId, student_id: r.studentId,
          status: r.status, source: r.source || null,
          is_graded: !!r.isGraded, is_wrong_done: ws === 'done', wrong_status: ws, has_solution: !!r.hasSolution,
          completion_amount: r.completionAmount || null,
          memo: r.memo || '', checked_by: r.checkedBy || '', updated_at: now
        };
      });
      if (!list.length) return Promise.resolve([]);
      return sb.rest('homework_checks?on_conflict=homework_id,student_id', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: list
      }).then(function (out) { return (out || []).map(mapHomeworkCheck); })
        .catch(function (e) { throw friendlyNetError(e); });
    },

    /* v3.10: 숙제 체크 한 줄 삭제 (선택 해제) */
    deleteHomeworkCheck: function (classId, homeworkId, studentId) {
      return sb.rest('homework_checks?class_id=eq.' + encodeURIComponent(classId) +
        '&homework_id=eq.' + encodeURIComponent(homeworkId) +
        '&student_id=eq.' + encodeURIComponent(studentId), { method: 'DELETE' })
        .then(function () { return { ok: true }; })
        .catch(function (e) { throw friendlyNetError(e); });
    },

    /* v3.11: 문자 발송 내역 저장 — INSERT (선생님 authenticated · sms_logs_teacher_insert) */
    saveSmsLogs: function (classId, rows) {
      var list = (rows || []).filter(function (r) { return !!r; }).map(function (r) {
        return {
          class_id: r.classId || classId || null, student_id: r.studentId || null,
          student_name: r.studentName || '', recipient_phone: r.recipientPhone || '',
          category: r.category || 'other', msg_type: r.msgType || 'SMS', cost_won: Math.max(0, Math.round(Number(r.costWon) || 0)),
          message: r.message || '', status: r.status || 'sent', provider_msg_id: r.providerMsgId || '',
          sent_by: r.sentBy || 'teacher', created_at: r.createdAt || new Date().toISOString()
        };
      });
      if (!list.length) return Promise.resolve([]);
      return sb.rest('sms_logs', {
        method: 'POST', headers: { Prefer: 'return=representation' }, body: list
      }).then(function (out) { return (out || []).map(mapSmsLog); })
        .catch(function (e) { throw friendlyNetError(e); });
    },

    setStudentActive: function (studentId, active) {
      return sb.rest('students?id=eq.' + studentId, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: { is_active: !!active, withdrawn_at: active ? null : new Date().toISOString() }
      }).then(function (rows) { return mapStudent(rows[0]); });
    },

    /* v3.2: 학생 추가 — students_teacher_all 정책(authenticated · 자기 반) */
    addStudent: function (classId, p) {
      return sb.rest('students', {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: {
          class_id: classId, name: String((p && p.name) || '').trim(),
          phone: (p && p.parentPhone) || '', parent_phone: (p && p.parentPhone) || '',
          parent_phone_2: (p && p.parentPhone2) || null,
          student_phone: (p && p.studentPhone) || '', is_active: true
        }
      }).then(function (rows) { return mapStudent(rows[0]); })
        .catch(function (e) {
          if (/duplicate key|unique/i.test(String((e && (e.detail || e.message)) || ''))) throw new Error('같은 반에 같은 이름의 학생이 이미 있어요.');
          throw friendlyNetError(e);
        });
    },

    /* v3.2: 학생 정보 수정 — 이름·학부모 번호(1·2)·학생 번호 */
    updateStudent: function (studentId, p) {
      return sb.rest('students?id=eq.' + studentId, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: {
          name: String((p && p.name) || '').trim(),
          phone: (p && p.parentPhone) || '', parent_phone: (p && p.parentPhone) || '',
          parent_phone_2: (p && p.parentPhone2) || null,
          student_phone: (p && p.studentPhone) || ''
        }
      }).then(function (rows) { return mapStudent(rows[0]); })
        .catch(function (e) {
          if (/duplicate key|unique/i.test(String((e && (e.detail || e.message)) || ''))) throw new Error('같은 반에 같은 이름의 학생이 이미 있어요.');
          throw friendlyNetError(e);
        });
    },

    /* v2: 반별 현재 진도 단원 (선생님 authenticated · classes_teacher_all 정책) */
    setUnlockedUnit: function (classId, unit) {
      return sb.rest('classes?id=eq.' + classId, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: { unlocked_unit: Math.max(1, parseInt(unit, 10) || 1) }
      }).then(function (rows) {
        var r = rows && rows[0];
        return { id: classId, unlockedUnit: r ? (Number(r.unlocked_unit) || 1) : 1 };
      });
    },

    createLesson: function (p) {
      return sb.rest('lessons', {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: {
          class_id: p.classId, unit: p.unit || '', title: p.title,
          youtube_url: p.youtubeUrl || '', publish_at: p.publishAt,
          description: p.description || '',
          resources: (p.resources || []).map(function (r) { return { title: r.title, url: r.url || '', kind: r.kind || 'pdf' }; })
        }
      }).then(function (rows) { return mapLesson(rows[0]); });
    },

    gradeSubmission: function (id, g) {
      return sb.rest('submissions?id=eq.' + id, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: {
          marks: g.marks, score_submit: g.scoreSubmit, score_completion: g.scoreCompletion,
          score_accuracy: g.scoreAccuracy, comment: g.comment || '', status: 'graded',
          graded_at: new Date().toISOString()
        }
      }).then(function (rows) {
        /* v2.7: 사진별 채점 오버레이(annotations) — 선생님(authenticated)만 UPDATE (submission_files_teacher_all) */
        var chain = Promise.resolve();
        (Array.isArray(g.files) ? g.files : []).forEach(function (af) {
          if (!af || !af.id) return;
          chain = chain.then(function () {
            return sb.rest('submission_files?id=eq.' + encodeURIComponent(af.id), {
              method: 'PATCH',
              body: { annotations: Array.isArray(af.annotations) ? af.annotations : [] }
            });
          });
        });
        return chain.then(function () { return mapSubmission(rows[0], []); });
      });
    },

    createAssignment: function (p) {
      return sb.rest('assignments', {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: { class_id: p.classId, title: p.title, description: p.description || '', due_at: p.dueAt, required: !!p.required }
      }).then(function (rows) { return mapAssignment(rows[0]); });
    },

    createExam: function (p) {
      return sb.rest('exams', {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: {
          class_id: p.classId, title: p.title, description: p.description || '', duration_min: p.durationMin, due_at: p.dueAt,
          paper_url: p.paperUrl || '', paper_name: p.paperName || '', paper_kind: p.paperKind || '',
          is_published: p.isPublished !== false   /* v3.1: 기본 공개 · 비공개 초안이면 false */
        }
      }).then(function (rows) {
        var ex = mapExam(rows[0]);
        var qRows = (p.questions || []).map(function (q, i) {
          return {
            exam_id: ex.id, sort_order: i + 1, kind: q.kind, prompt: q.prompt,
            options: q.kind === 'mc' ? q.options : [], answer: q.answer, explanation: q.explanation || ''
          };
        });
        if (!qRows.length) return ex;
        return sb.rest('exam_questions', { method: 'POST', body: qRows }).then(function () { return ex; });
      });
    },

    /* v3.1: 시험 공개 / 비공개 초안 전환 — exams.is_published PATCH (선생님 authenticated · exams_teacher_all) */
    setExamPublished: function (examId, published) {
      return sb.rest('exams?id=eq.' + encodeURIComponent(examId), {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: { is_published: !!published }
      }).then(function (rows) {
        if (!rows || !rows[0]) throw new Error('시험을 찾을 수 없어요.');
        return mapExam(rows[0]);
      });
    },

    /* v3.1: 선생님 시험 문항 수정 — 기존 문항은 PATCH(점수 points 유지) · 새 문항은 POST · 빠진 문항은 DELETE */
    updateExamQuestions: function (examId, questions) {
      var list = questions || [];
      return sb.rest('exam_questions?exam_id=eq.' + encodeURIComponent(examId) + '&select=id').then(function (rows) {
        var have = (rows || []).map(function (r) { return r.id; });
        var keep = [];
        list.forEach(function (q) { if (q.id && have.indexOf(q.id) !== -1) keep.push(q.id); });
        var dropIds = have.filter(function (id) { return keep.indexOf(id) === -1; });
        var chain = Promise.resolve();
        if (dropIds.length) {
          chain = chain.then(function () {
            return sb.rest('exam_questions?exam_id=eq.' + encodeURIComponent(examId) + '&id=in.(' + dropIds.map(encodeURIComponent).join(',') + ')', { method: 'DELETE' });
          });
        }
        list.forEach(function (q, i) {
          var row = {
            sort_order: i + 1, kind: q.kind, prompt: q.prompt,
            options: q.kind === 'mc' ? (q.options || []) : [],
            answer: q.answer, explanation: q.explanation || ''
          };
          if (q.id && have.indexOf(q.id) !== -1) {
            chain = chain.then(function () {
              return sb.rest('exam_questions?id=eq.' + encodeURIComponent(q.id), { method: 'PATCH', body: row });
            });
          } else {
            chain = chain.then(function () {
              return sb.rest('exam_questions', { method: 'POST', body: Object.assign({ exam_id: examId }, row) });
            });
          }
        });
        return chain.then(function () {
          return sb.rest('exam_questions?exam_id=eq.' + encodeURIComponent(examId) + '&select=*&order=sort_order.asc');
        }).then(function (out) { return (out || []).map(mapQuestion); });
      });
    },

    /* v3.8.1: 시험 추가 자료 PDF 올리기 — 비공개 버킷 exam-materials 에 올리고 exams.extra_materials 를 PATCH
       · DB 컬럼/버킷이 아직 없으면(schema 마이그레이션 전) 친절한 안내로 돌려줍니다 (앱은 extraSupported=false 면 버튼을 막아 둠) */
    uploadExamMaterial: function (p) {
      var existing = dbMaterials(p.existing);
      var path = p.classId + '/' + p.examId + '/' + newId() + '.pdf';
      var item = { name: p.name || '추가 자료.pdf', path: path, size: Number(p.size) || 0, uploaded_at: new Date().toISOString() };
      var next = existing.concat([item]);
      var uploaded = false;
      return sb.uploadBlob('exam-materials', path, p.blob, 'application/pdf').then(function () {
        uploaded = true;
        return sb.rest('exams?id=eq.' + encodeURIComponent(p.examId), {
          method: 'PATCH', headers: { Prefer: 'return=representation' }, body: { extra_materials: next }
        });
      }).then(function (rows) {
        var row = rows && rows[0];
        if (!row) throw new Error('시험을 찾을 수 없어요.');
        var mapped = mapExam(row);
        return { exam: mapped, extraMaterials: mapped.extraMaterials };
      }).catch(function (err) {
        if (uploaded) sb.removeBucketObject('exam-materials', path);
        var msg = String((err && err.message) || '');
        if (/extra_materials|PGRST204|Could not find/i.test(msg)) throw new Error('추가 자료 저장소가 아직 연결되지 않았어요.');
        if (/Bucket not found|bucket.*not found|exam-materials/i.test(msg)) throw new Error('추가 자료 저장소가 아직 연결되지 않았어요.');
        throw friendlyNetError(err);
      });
    },

    /* v3.8.1: 시험 추가 자료 삭제 — exams.extra_materials 에서 빼고 버킷 객체도 지웁니다 */
    deleteExamMaterial: function (p) {
      var next = dbMaterials((p.existing || []).filter(function (m) { return m.path !== p.path; }));
      return sb.rest('exams?id=eq.' + encodeURIComponent(p.examId), {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: { extra_materials: next }
      }).then(function (rows) {
        return sb.removeBucketObject('exam-materials', p.path).then(function () {
          var row = rows && rows[0];
          if (!row) throw new Error('시험을 찾을 수 없어요.');
          var mapped = mapExam(row);
          return { exam: mapped, extraMaterials: mapped.extraMaterials };
        });
      }).catch(function (err) { throw friendlyNetError(err); });
    },

    /* v3.9: 강좌 추가자료 · 시험대비 자료함 PDF 올리기 — 비공개 버킷 class-materials 에 올리고 class_materials 행 추가 */
    uploadClassMaterial: function (p) {
      var kind = p.kind === 'prep' ? 'prep' : 'extra';
      var path = p.classId + '/' + kind + '/' + newId() + '.pdf';
      var uploaded = false;
      return sb.uploadBlob('class-materials', path, p.blob, 'application/pdf').then(function () {
        uploaded = true;
        return sb.rest('class_materials', {
          method: 'POST', headers: { Prefer: 'return=representation' },
          body: { class_id: p.classId, kind: kind, unit: p.unit || '', name: p.name || '자료.pdf', path: path, size: Number(p.size) || 0, sort_order: Number(p.sortOrder) || 0 }
        });
      }).then(function (rows) {
        var row = rows && rows[0];
        if (!row) throw new Error('자료를 저장하지 못했어요.');
        return { material: mapClassMaterial(row) };
      }).catch(function (err) {
        if (uploaded) sb.removeBucketObject('class-materials', path);
        var msg = String((err && err.message) || '');
        if (/class_materials|PGRST204|PGRST205|Could not find|does not exist/i.test(msg)) throw new Error('자료 저장소가 아직 연결되지 않았어요.');
        if (/Bucket not found|bucket.*not found|class-materials/i.test(msg)) throw new Error('자료 저장소가 아직 연결되지 않았어요.');
        throw friendlyNetError(err);
      });
    },

    /* v3.9: 강좌 추가자료 · 시험대비 자료함 삭제 — class_materials 행과 버킷 객체를 지웁니다 */
    deleteClassMaterial: function (p) {
      return sb.rest('class_materials?id=eq.' + encodeURIComponent(p.id), { method: 'DELETE' })
        .then(function () {
          if (p.path) return sb.removeBucketObject('class-materials', p.path);
          return true;
        })
        .then(function () { return { ok: true, id: p.id }; })
        .catch(function (err) { throw friendlyNetError(err); });
    },

    /* 선생님 로그인: 공개 config.js 에 이메일을 적어 두지 않고, 로그인 화면에서 입력한 이메일로 Supabase Auth 에 들어갑니다.
       (예전 설정 파일에 TEACHER_EMAIL 이 남아 있으면 이메일 칸이 비었을 때만 대신 씁니다.)
       v3.0: keep=true('이 기기에서 로그인 유지')면 localStorage, 아니면(기본) sessionStorage 에만 저장 */
    teacherLogin: function (email, password, keep) {
      var mail = String(email || '').trim() || String(CFG.TEACHER_EMAIL || '').trim();
      if (!mail) return Promise.reject(new Error('이메일을 입력해 주세요.'));
      return fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, password: password })
      }).catch(function (e) {
        throw friendlyNetError(e);
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (!res.ok || !j.access_token) {
            if (res.status === 400 || res.status === 401) throw new Error('이메일 또는 비밀번호가 맞지 않습니다.');
            if (res.status === 429) throw new Error('로그인 시도가 너무 많아요. 잠시 후 다시 시도해 주세요.');
            throw new Error('선생님 로그인에 실패했어요. 잠시 후 다시 시도해 주세요.');
          }
          sb.storage = keep ? 'local' : 'session';
          sb.session = {
            access_token: j.access_token, refresh_token: j.refresh_token,
            expires_at: j.expires_at || (j.expires_in ? Math.floor(Date.now() / 1000) + Number(j.expires_in) : null),
            user: j.user
          };
          sb.saveSession();
          return { email: (j.user && j.user.email) || mail };
        });
      });
    },

    teacherLogout: function () {
      sb.clearSession();   /* sessionStorage · localStorage 둘 다 삭제 */
      return Promise.resolve();
    },

    isTeacherAuthed: function () {
      return !!(sb.session && sb.session.access_token);
    },
    /* v3.8: 솔라피 자동 발송 인증용 — 선생님 Supabase 세션의 access_token (만료됐으면 refresh_token 으로 갱신) */
    teacherToken: function () {
      if (!sb.session || !sb.session.access_token) return Promise.resolve('');
      return sb.ensureFresh().then(function (ok) {
        return (ok && sb.session && sb.session.access_token) ? sb.session.access_token : '';
      }).catch(function () { return ''; });
    }
  };

  /* ============================================================
     4. 공개 API
     ============================================================ */
  function pick(supaFn, demoFn) {
    return function () {
      var args = Array.prototype.slice.call(arguments);
      return IS_SUPABASE ? supaFn.apply(supa, args) : demoFn.apply(demo, args);
    };
  }

  /* 서버 연결 상태 확인 — 연결 배지가 실제 상태를 따르도록 씁니다. */
  function pingServer() {
    if (!IS_SUPABASE) return Promise.resolve(true);
    return fetch(SUPABASE_URL + '/rest/v1/classes?select=id&limit=1', {
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + sb.token() }
    }).then(function (res) { return res.status < 500; }).catch(function () { return false; });
  }

  window.LMS = {
    mode: IS_SUPABASE ? 'supabase' : 'demo',
    ping: pingServer,
    DEMO_PASSWORD: DEMO_PASSWORD,
    gradeAnswers: gradeAnswers,
    totalScore: totalScore,
    ready: pick(function () { sb.init(); return sb.ensureFresh(); }, function () { demo.load(); return Promise.resolve(); }),
    getClasses: pick(supa.getClasses, demo.getClasses),
    studentLogin: pick(supa.studentLogin, demo.studentLogin),
    findClassesByCode: pick(supa.findClassesByCode, demo.findClassesByCode),
    studentLoginByCode: pick(supa.studentLoginByCode, demo.studentLoginByCode),
    studentLoginByParent4: pick(supa.studentLoginByParent4, demo.studentLoginByParent4),
    refreshStudentSession: pick(supa.refreshStudentSession, demo.refreshStudentSession),
    getStudentOverview: pick(supa.getStudentOverview, demo.getStudentOverview),
    setLessonProgress: pick(supa.setLessonProgress, demo.setLessonProgress),
    submitHomework: pick(supa.submitHomework, demo.submitHomework),
    saveExamAttempt: pick(supa.saveExamAttempt, demo.saveExamAttempt),
    startExamSession: pick(supa.startExamSession, demo.startExamSession),
    saveExamSession: pick(supa.saveExamSession, demo.saveExamSession),
    getExamSessions: pick(supa.getExamSessions, demo.getExamSessions),
    finishExamSession: pick(supa.finishExamSession, demo.finishExamSession),
    getTeacherClass: pick(supa.getTeacherClass, demo.getTeacherClass),
    gradeSubmission: pick(supa.gradeSubmission, demo.gradeSubmission),
    createAssignment: pick(supa.createAssignment, demo.createAssignment),
    createExam: pick(supa.createExam, demo.createExam),
    setExamPublished: pick(supa.setExamPublished, demo.setExamPublished),
    updateExamQuestions: pick(supa.updateExamQuestions, demo.updateExamQuestions),
    uploadExamMaterial: pick(supa.uploadExamMaterial, demo.uploadExamMaterial),   /* v3.8.1: 시험 추가 자료 PDF */
    deleteExamMaterial: pick(supa.deleteExamMaterial, demo.deleteExamMaterial),   /* v3.8.1: 시험 추가 자료 삭제 */
    uploadClassMaterial: pick(supa.uploadClassMaterial, demo.uploadClassMaterial),   /* v3.9: 강좌 추가자료 · 시험대비 자료함 PDF */
    deleteClassMaterial: pick(supa.deleteClassMaterial, demo.deleteClassMaterial),   /* v3.9: 강좌 추가자료 · 시험대비 자료함 삭제 */
    setStudentActive: pick(supa.setStudentActive, demo.setStudentActive),
    saveAttendance: pick(supa.saveAttendance, demo.saveAttendance),
    deleteAttendance: pick(supa.deleteAttendance, demo.deleteAttendance),
    clearAttendanceDay: pick(supa.clearAttendanceDay, demo.clearAttendanceDay),
    saveHomeworkChecks: pick(supa.saveHomeworkChecks, demo.saveHomeworkChecks),   /* v3.10: 숙제 체크 저장 */
    deleteHomeworkCheck: pick(supa.deleteHomeworkCheck, demo.deleteHomeworkCheck),   /* v3.10: 숙제 체크 삭제 */
    saveSmsLogs: pick(supa.saveSmsLogs, demo.saveSmsLogs),   /* v3.11: 문자 발송 내역 저장 */
    addStudent: pick(supa.addStudent, demo.addStudent),
    updateStudent: pick(supa.updateStudent, demo.updateStudent),
    setUnlockedUnit: pick(supa.setUnlockedUnit, demo.setUnlockedUnit),
    createLesson: pick(supa.createLesson, demo.createLesson),
    teacherLogin: pick(supa.teacherLogin, demo.teacherLogin),
    teacherLogout: pick(supa.teacherLogout, demo.teacherLogout),
    isTeacherAuthed: pick(supa.isTeacherAuthed, demo.isTeacherAuthed),
    teacherToken: pick(supa.teacherToken, demo.teacherToken)   /* v3.8: 솔라피 자동 발송 Authorization: Bearer */
  };
  if (!IS_SUPABASE) {
    window.LMS.resetDemo = function () { demo.resetDemo(); };
  }
})();
