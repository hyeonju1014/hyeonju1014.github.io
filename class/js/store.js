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
  var DEMO_VERSION = 10; /* v2.7: submission_files.annotations 추가 */
  /* 교재별 전체 단원 수 (v2 진도 단원 스위치 · 복습카드 목록) */
  var UNIT_TOTAL = { guide: 8, didim: 14, elite: 15, prime: 12 };
  var DEMO_PASSWORD = 'teacher';
  var TEACHER_FLAG = 'hyeonju-lms-teacher';
  var SB_SESSION_KEY = 'hyeonju-lms-sb-session';
  var WITHDRAWN_MSG = '수강이 종료되어 입장할 수 없어요. 선생님께 문의해 주세요.';
  var LOGIN_MISMATCH_MSG = '이름과 휴대폰 뒷 4자리를 확인해 주세요.';
  /* v4.1: 동명이인 + 뒷4자리까지 같은 초희귀 충돌(AMBIGUOUS) 시 가운데 4자리 2차 확인 */
  var LOGIN_AMBIGUOUS_MSG = '같은 이름·뒷자리 학생이 있어요. 본인(또는 학부모님) 휴대폰 가운데 4자리를 한 번 더 입력해 주세요.';
  var NEED_TEACHER_MSG = '선생님께 문의해 주세요.';
  var MID4_MSG = '휴대폰 가운데 4자리 숫자를 입력해 주세요.';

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

    /* v4: 이름 + 휴대폰 뒷 4자리 로그인 — 이름이 같고, 학생 번호 또는 학부모 번호의 끝 4자리가
       일치하는 그 학생의 반 딱 1개만 돌려줍니다. 번호는 밖으로 내보내지 않습니다.
       v4.1: 동명이인 + 뒷4자리까지 같은 충돌(AMBIGUOUS)이면 선택 인자 mid4(가운데 4자리)로
       학생/학부모 번호 가운데 4자리를 한 번 더 대조해 딱 1명만 남깁니다. */
    studentLoginByPhone4: function (name, last4, mid4) {
      var db = this.load();
      var key = nameKey(name);
      var p4 = digitOnly(last4);
      var mid = digitOnly(mid4 || '');
      if (!key) return Promise.reject(new Error('이름을 입력해 주세요.'));
      if (p4.length !== 4) return Promise.reject(new Error('휴대폰 뒷 4자리 숫자를 입력해 주세요.'));
      if (mid && mid.length !== 4) return Promise.reject(loginError('INVALID_MID4', MID4_MSG));
      var hits = db.students.filter(function (s) {
        return nameKey(s.name) === key && (phoneEnds4(s.studentPhone, p4) || phoneEnds4(s.parentPhone, p4));
      });
      if (!hits.length) return Promise.reject(new Error(LOGIN_MISMATCH_MSG));
      if (hits.length > 1) {
        if (!mid) return Promise.reject(loginError('AMBIGUOUS', LOGIN_AMBIGUOUS_MSG));
        hits = hits.filter(function (s) {
          return phoneMid4(s.studentPhone, mid) || phoneMid4(s.parentPhone, mid);
        });
        if (hits.length !== 1) return Promise.reject(loginError('AMBIGUOUS_MID', NEED_TEACHER_MSG));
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
      var exams = db.exams.filter(function (e) { return e.classId === classId; })
        .sort(self.byDue)
        .map(function (e) {
          var questions = db.questions.filter(function (q) { return q.examId === e.id; })
            .sort(function (x, y) { return x.order - y.order; })
            .map(function (q) { return Object.assign({}, q); });
          var att = db.attempts.filter(function (a) { return a.examId === e.id && a.studentId === studentId; })[0];
          return Object.assign({}, e, { questions: questions, attempt: att ? Object.assign({}, att) : null });
        });
      var lessons = (db.lessons || []).filter(function (l) { return l.classId === classId; })
        .sort(function (a, b) { return new Date(a.publishAt) - new Date(b.publishAt); })
        .map(function (l) { return Object.assign({}, l, { resources: (l.resources || []).map(function (r) { return Object.assign({}, r); }) }); });
      var clsRow = db.classes.filter(function (c) { return c.id === classId; })[0];
      var progress = (db.lessonProgress || []).filter(function (p) { return p.studentId === studentId; }).map(mapProgress);
      return Promise.resolve({ assignments: assignments, exams: exams, lessons: lessons, unlockedUnit: clsRow ? (Number(clsRow.unlockedUnit) || 1) : 1, lessonProgress: progress });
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
      this.persist();
      return Promise.resolve(Object.assign({}, att));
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
        lessonProgress: (db.lessonProgress || []).filter(function (p) { return sIds.indexOf(p.studentId) !== -1; }).map(mapProgress)
      });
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
        paperUrl: p.paperUrl || '', paperName: p.paperName || '', paperKind: p.paperKind || ''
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

    /* 데모: LMS.teacherLogin(pw) 또는 LMS.teacherLogin(email, pw) 둘 다 받습니다. */
    teacherLogin: function (emailOrPassword, maybePassword) {
      var password = maybePassword !== undefined ? maybePassword : emailOrPassword;
      if (String(password || '') !== DEMO_PASSWORD) return Promise.reject(new Error('비밀번호가 맞지 않습니다.'));
      try { sessionStorage.setItem(TEACHER_FLAG, '1'); } catch (e) {}
      return Promise.resolve({ email: 'teacher (데모)' });
    },
    teacherLogout: function () {
      try { sessionStorage.removeItem(TEACHER_FLAG); } catch (e) {}
      return Promise.resolve();
    },
    isTeacherAuthed: function () {
      try { return sessionStorage.getItem(TEACHER_FLAG) === '1'; } catch (e) { return false; }
    },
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
  function mapExam(r) { return { id: r.id, classId: r.class_id, title: r.title, description: r.description || '', durationMin: r.duration_min, dueAt: r.due_at, createdAt: r.created_at, paperUrl: r.paper_url || '', paperName: r.paper_name || '', paperKind: r.paper_kind || '' }; }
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
      parentPhone: r.parent_phone || r.phone || '', studentPhone: r.student_phone || '',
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
    init: function () {
      try {
        var raw = sessionStorage.getItem(SB_SESSION_KEY);
        if (raw) this.session = JSON.parse(raw);
      } catch (e) {}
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
      var self = this;
      return this.request('/storage/v1/object/sign/' + CFG.BUCKET + '/' + this.encodePath(path), {
        method: 'POST', body: { expiresIn: 3600 }
      }).then(function (r) {
        if (!r || !r.signedURL) return '';
        return SUPABASE_URL + '/storage/v1' + r.signedURL;
      });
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

    /* v4: 이름 + 휴대폰 뒷 4자리 로그인 — student_login_phone4 RPC(서버에서 번호는 반환하지 않음)
       v4.1: 선택 인자 mid4(가운데 4자리) → RPC p_mid4. AMBIGUOUS(동명이인+뒷4자리 충돌)면
       가운데 4자리 입력칸을 띄우고, mid4 로도 특정 못 하면 "선생님께 문의해 주세요." 안내 */
    studentLoginByPhone4: function (name, last4, mid4) {
      var params = { p_name: String(name || '').trim(), p_last4: digitOnly(last4) };
      var mid = digitOnly(mid4 || '');
      if (mid) params.p_mid4 = mid;
      return sb.rpc('student_login_phone4', params)
        .then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          if (!row || !row.id) throw new Error(LOGIN_MISMATCH_MSG);
          return { id: row.id, classId: row.classId, name: row.name, cls: row.cls || null };
        })
        .catch(function (e) {
          if (/INVALID_NAME/.test(e.message)) throw new Error('이름을 입력해 주세요.');
          if (/INVALID_PHONE4/.test(e.message)) throw new Error('휴대폰 뒷 4자리 숫자를 입력해 주세요.');
          if (/INVALID_MID4/.test(e.message)) throw new Error(MID4_MSG);
          if (/WITHDRAWN/.test(e.message)) throw new Error(WITHDRAWN_MSG);
          if (/AMBIGUOUS/.test(e.message)) {
            if (mid) throw new Error(NEED_TEACHER_MSG);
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
        sb.rest('exams?class_id=eq.' + classId + '&select=*&order=due_at.asc'),
        sb.rest('submissions?student_id=eq.' + studentId + '&select=*,submission_files(*)'),
        sb.rest('exam_attempts?student_id=eq.' + studentId + '&select=*'),
        sb.rest('lessons?class_id=eq.' + classId + '&select=*&order=publish_at.asc'),
        sb.rest('classes?id=eq.' + classId + '&select=unlocked_unit&limit=1'),
        sb.rpc('get_lesson_progress', { p_student_id: studentId }).catch(function () { return []; })
      ]).then(function (res) {
        var aRows = res[0] || [], eRows = res[1] || [], sRows = res[2] || [], attRows = res[3] || [], lRows = res[4] || [], cRows = res[5] || [];
        var pRows = res[6] || [];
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
              return e;
            });
            return { assignments: assignments, exams: exams, lessons: lRows.map(mapLesson), unlockedUnit: cRows[0] ? (Number(cRows[0].unlocked_unit) || 1) : 1, lessonProgress: (Array.isArray(pRows) ? pRows : []).map(mapProgress) };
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
        return Promise.all([qP, sP, attP, lesP, progP]).then(function (more) {
          return Promise.all((more[1] || []).map(hydrateSubmission)).then(function (subs) {
            return {
              'class': cRows[0] ? mapClass(cRows[0]) : { id: classId, name: '', textbook: 'guide', schedule: '' },
              students: students,
              assignments: aRows.map(mapAssignment),
              exams: eRows.map(mapExam),
              questions: (more[0] || []).map(mapQuestion),
              submissions: subs,
              attempts: (more[2] || []).map(mapAttempt),
              lessons: (more[3] || []).map(mapLesson),
              lessonProgress: (more[4] || []).map(mapProgress)
            };
          });
        });
      });
    },

    setStudentActive: function (studentId, active) {
      return sb.rest('students?id=eq.' + studentId, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: { is_active: !!active, withdrawn_at: active ? null : new Date().toISOString() }
      }).then(function (rows) { return mapStudent(rows[0]); });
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
          paper_url: p.paperUrl || '', paper_name: p.paperName || '', paper_kind: p.paperKind || ''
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

    /* 선생님 로그인: 공개 config.js 에 이메일을 적어 두지 않고, 로그인 화면에서 입력한 이메일로 Supabase Auth 에 들어갑니다.
       (예전 설정 파일에 TEACHER_EMAIL 이 남아 있으면 이메일 칸이 비었을 때만 대신 씁니다.) */
    teacherLogin: function (email, password) {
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
          sb.session = { access_token: j.access_token, refresh_token: j.refresh_token, user: j.user };
          try { sessionStorage.setItem(SB_SESSION_KEY, JSON.stringify(sb.session)); } catch (e) {}
          return { email: (j.user && j.user.email) || mail };
        });
      });
    },

    teacherLogout: function () {
      sb.session = null;
      try { sessionStorage.removeItem(SB_SESSION_KEY); } catch (e) {}
      return Promise.resolve();
    },

    isTeacherAuthed: function () {
      return !!(sb.session && sb.session.access_token);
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
    ready: pick(function () { sb.init(); return Promise.resolve(); }, function () { demo.load(); return Promise.resolve(); }),
    getClasses: pick(supa.getClasses, demo.getClasses),
    studentLogin: pick(supa.studentLogin, demo.studentLogin),
    findClassesByCode: pick(supa.findClassesByCode, demo.findClassesByCode),
    studentLoginByCode: pick(supa.studentLoginByCode, demo.studentLoginByCode),
    studentLoginByPhone4: pick(supa.studentLoginByPhone4, demo.studentLoginByPhone4),
    refreshStudentSession: pick(supa.refreshStudentSession, demo.refreshStudentSession),
    getStudentOverview: pick(supa.getStudentOverview, demo.getStudentOverview),
    setLessonProgress: pick(supa.setLessonProgress, demo.setLessonProgress),
    submitHomework: pick(supa.submitHomework, demo.submitHomework),
    saveExamAttempt: pick(supa.saveExamAttempt, demo.saveExamAttempt),
    getTeacherClass: pick(supa.getTeacherClass, demo.getTeacherClass),
    gradeSubmission: pick(supa.gradeSubmission, demo.gradeSubmission),
    createAssignment: pick(supa.createAssignment, demo.createAssignment),
    createExam: pick(supa.createExam, demo.createExam),
    setStudentActive: pick(supa.setStudentActive, demo.setStudentActive),
    setUnlockedUnit: pick(supa.setUnlockedUnit, demo.setUnlockedUnit),
    createLesson: pick(supa.createLesson, demo.createLesson),
    teacherLogin: pick(supa.teacherLogin, demo.teacherLogin),
    teacherLogout: pick(supa.teacherLogout, demo.teacherLogout),
    isTeacherAuthed: pick(supa.isTeacherAuthed, demo.isTeacherAuthed)
  };
  if (!IS_SUPABASE) {
    window.LMS.resetDemo = function () { demo.resetDemo(); };
  }
})();
