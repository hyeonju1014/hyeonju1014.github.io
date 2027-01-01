/* ============================================================
   노현주 선생님 자료실 · 과제 & 시험 — 화면(app.js)
   학생 화면(오늘 할 일 · 숙제 제출 · 온라인 시험 · 내 결과)과
   선생님 관리자 화면(현황 · O// 채점 · 새 항목 등록 · CSV)을 그립니다.
   ============================================================ */
(function () {
  'use strict';

  var LMS = window.LMS;
  var app = document.getElementById('app');
  var modalRoot = document.getElementById('modal-root');
  var toastRoot = document.getElementById('toast-root');
  var SESSION_KEY = 'hyeonju-lms-student-session';
  /* 진행 중인 시험(답안·문항 위치·시작/종료 시각)을 새로고침·탭 전환 뒤에도 그대로 잇도록 저장합니다. */
  var EXAM_SESSION_KEY = 'hyeonju-lms-exam-session';
  var netState = { checked: false, ok: null };

  var BOOK = {
    guide: { name: '물리길라잡이', units: 8 },
    didim: { name: '디딤물리', units: 14 },
    elite: { name: '엘리트물리학', units: 15 },
    prime: { name: '프라임물화', units: 12 }
  };
  var SPEEDS = [0.75, 1, 1.25, 1.5, 2];
  /* v2.6: 강의 시청 진도 — 재생 1초마다 영상 타임라인 구간 샘플 · 10초마다 저장 · 15초부터 이어보기 안내 */
  var PROGRESS_SAVE_MS = 10000;
  var WATCH_SAMPLE_MS = 1000;
  var RESUME_MIN_SEC = 15;
  var RANGE_MAX_GAP = 15;
  var MIN_SAVE_POS_SEC = 3;         /* 재생이 3초 이상 진행되기 전에는 저장된 위치를 0/1초로 덮지 않음 */
  var FULL_WATCH_PCT = 90;          /* v3.3: 실제 시청 구간이 영상의 90% 이상이면 자동으로 1회 완료 */
  var DEMO_DURATION_SEC = 600;      /* 데모 플레이어 영상 길이(10:00) */
  var RANGE_CAP = 500;
  var CARDS_BASE = 'https://hyeonju1014.github.io/cards/';
  /* v2: 내 폰 문자 테스트 — 번호는 화면의 인라인 입력란에서 받습니다(기본 010-0000-0000) · 실제 전송은 문자 앱에서 한 번 더 확인 */
  var SELF_TEST_DEFAULT_PHONE = '010-0000-0000';
  var SELF_TEST_MSG = '[노현주 선생님 자료실] 안녕하세요! 주 1회 합본 안내 테스트 문자입니다. 지난주 숙제·시험 모두 잘 마쳤어요 :) 이번 주 숙제·복습카드는 아래에서 확인해 주세요.';
  var CIRCLED = ['①', '②', '③', '④', '⑤', '⑥'];
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><path d="M8.5 7.5h7"/><path d="M8.5 11h5"/></svg>',
    quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5h6v2.5H9z"/><path d="m8.8 12.2 2 2 4-4.2"/><path d="M8.8 17.5h6.4"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V4"/><path d="M4 20h16"/><rect x="7.5" y="12" width="3" height="5" rx="1"/><rect x="13" y="8" width="3" height="9" rx="1"/><rect x="18" y="10" width="0.1" height="7"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="m15 16 4-4-4-4"/><path d="M19 12H9"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.8h6.4L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12.5" r="8"/><path d="M12 8v4.8l3 1.8"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.5-3 2.5-5 5.5-5s5 2 5.5 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16 14.6c2.6.2 4.1 1.9 4.5 4.4"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5h6v2.5H9z"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.1" r="0.6" fill="currentColor"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10.2 9.2 4.6 2.8-4.6 2.8z" fill="currentColor" stroke="none"/></svg>',
    flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v5.2L4.9 17.3A2.2 2.2 0 0 0 6.9 20.6h10.2a2.2 2.2 0 0 0 2-3.3L14 8.2V3"/><path d="M7.3 14.5h9.4"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 12S6.2 5.6 12 5.6 21.4 12 21.4 12 17.8 18.4 12 18.4 2.6 12 2.6 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>'
  };

  /* 학습실 앱 연결 (교재별 실제 배포 주소 · 교재 원본 PDF가 든 교차 전자교재는 넣지 않음) */
  var STUDY = {
    guide: {
      name: '물리길라잡이 학습실', host: 'hyeonju1014.github.io/guide/',
      url: 'https://hyeonju1014.github.io/guide/', classCode: '270101_g',
      desc: '공식 카드 · 실험실 · 퀴즈 · 계산 연습 · 오답 노트 · 1분 요약',
      labs: ['1단원 자동차 주행 실험실 — s–t · v–t · a–t 그래프', '2~3단원 도르래 · 용수철 · 빗면 실험실', '4~6단원 회로 · 3D 자기장 · 자기력 실험실', '단원별 공식 카드 · 퀴즈 · 오답 노트']
    },
    didim: {
      name: '디딤물리 학습실', host: 'hyeonju1014.github.io/didim/',
      url: 'https://hyeonju1014.github.io/didim/', classCode: '270103_d',
      desc: '공식 카드 · 실험실 · 퀴즈 · 계산 연습 · 오답 노트 · 1분 요약',
      labs: ['1단원 운동 그래프 실험실', '단원별 공식 카드 · 퀴즈 · 계산 연습', '단원별 움직이는 실험실']
    },
    elite: {
      name: '엘리트물리학 학습실', host: 'hyeonju1014.github.io/elite/',
      url: 'https://hyeonju1014.github.io/elite/', classCode: '270107_e',
      desc: '공식 카드 · 실험실 · 퀴즈 · 계산 연습 · 오답 노트 · 1분 요약',
      labs: ['1단원 운동 그래프 실험실', '단원별 공식 카드 · 퀴즈 · 계산 연습', '단원별 움직이는 실험실']
    },
    prime: {
      name: '프라임물화 학습실', host: 'hyeonju1014.github.io/prime/',
      url: 'https://hyeonju1014.github.io/prime/', classCode: '270103_p',
      desc: '공식 카드 · 실험실 · 퀴즈 · 계산 연습 · 오답 노트 · 1분 요약',
      labs: ['1단원 원자 · 원소 · 분자 · 물질 4단계 비교 실험', '단원별 공식 카드 · 퀴즈 · 계산 연습', '단원별 움직이는 실험실']
    }
  };

  /* 반별 학습실 링크: ?class=<실제 반 코드> 를 붙여야 잠금 화면 없이 바로 열려요 */
  function studyClassCode(cls) {
    var st = STUDY[cls.textbook] || STUDY.guide;
    return (cls && cls.studyCode) || st.classCode;
  }
  function studyRoomUrl(cls) {
    var st = STUDY[cls.textbook] || STUDY.guide;
    return st.url + '?class=' + encodeURIComponent(studyClassCode(cls));
  }

  /* ============================================================
     작은 도우미들
     ============================================================ */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function frac(a, b) {
    return '<span class="frac" role="math"><span class="num">' + a + '</span><span class="den">' + b + '</span></span>';
  }
  /* 문제·안내문의 [[분자|분모]] 를 가로 분수선으로 바꿔 줍니다. */
  function fmt(v) {
    return esc(v)
      .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, function (m, a, b) { return frac(a, b); })
      .replace(/\n/g, '<br>');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(iso) {
    var d = new Date(iso);
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + WEEK[d.getDay()] + ') ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtToday() {
    var d = new Date();
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEK[d.getDay()] + '요일';
  }
  function dueLabel(iso) {
    var now = new Date(), due = new Date(iso);
    if (due.getTime() < now.getTime()) return { text: '마감', cls: 'over' };
    var d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var d1 = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    var days = Math.round((d1 - d0) / 86400000);
    if (days === 0) return { text: '오늘 마감', cls: 'soon' };
    return { text: 'D-' + days, cls: days <= 1 ? 'soon' : 'ok' };
  }
  function mmss(sec) { return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }
  function setText(sel, txt) { var el = document.querySelector(sel); if (el) el.textContent = txt; }
  function emptyBox(msg) { return '<div class="empty-box"><span>🌱</span><p>' + msg + '</p></div>'; }
  function logoMark() {
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="5" fill="currentColor"/><ellipse cx="20" cy="20" rx="16" ry="6.4" fill="none" stroke="currentColor" stroke-width="2.2" transform="rotate(-28 20 20)"/><ellipse cx="20" cy="20" rx="16" ry="6.4" fill="none" stroke="currentColor" stroke-width="2.2" transform="rotate(32 20 20)"/></svg>';
  }
  /* 연결 배지 — 데모는 데모 표시, 실제 서비스는 확인된 상태만 보여 줍니다(연결이 끊기면 '연결 확인 필요'). */
  function modePillHtml() {
    if (LMS.mode !== 'supabase') return '<span class="mode-pill demo">데모 모드 · 이 브라우저에만 저장</span>';
    var ok = netState.ok;
    var cls = ok === false ? 'off' : (ok === true ? 'live' : 'checking');
    var txt = ok === false ? '● 연결 확인 필요' : (ok === true ? '● 온라인 연결됨' : '● 연결 확인 중');
    return '<span class="mode-pill ' + cls + '" id="mode-pill">' + txt + '</span>';
  }
  function refreshModePill() {
    if (LMS.mode !== 'supabase') return;
    var el = document.getElementById('mode-pill');
    if (!el) return;
    var ok = netState.ok;
    el.className = 'mode-pill ' + (ok === false ? 'off' : (ok === true ? 'live' : 'checking'));
    el.textContent = ok === false ? '● 연결 확인 필요' : (ok === true ? '● 온라인 연결됨' : '● 연결 확인 중');
  }
  function checkConnection() {
    if (LMS.mode !== 'supabase' || !LMS.ping) { netState.checked = true; netState.ok = true; return Promise.resolve(true); }
    return LMS.ping().then(function (ok) {
      netState.checked = true;
      netState.ok = !!ok;
      refreshModePill();
      return !!ok;
    });
  }
  function noteNetworkError(err) {
    if (err && err.code === 'NETWORK') {
      netState.checked = true;
      netState.ok = false;
      refreshModePill();
      return true;
    }
    return false;
  }
  function youtubeId(url) {
    var m = String(url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
  }
  function shortUrl(u) {
    var s = String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '');
    return s.length > 38 ? s.slice(0, 36) + '…' : s;
  }
  function isPublished(l) {
    return new Date(l.publishAt).getTime() <= Date.now();
  }
  /* v3.1: 시험 공개 상태 — 서버 exams.is_published · 데모 exam.isPublished (기본 공개) */
  function isExamPublished(e) {
    return !!e && e.isPublished !== false;
  }

  /* ============================================================
     v2.6 — 강의 시청 진도 (배지 · 이어보기 · 실제 재생 구간/배속)
     ============================================================ */
  function mergeRangesApp(list) {
    var arr = [];
    (Array.isArray(list) ? list : []).forEach(function (r) {
      if (!Array.isArray(r) || r.length < 2) return;
      var a = Math.floor(Number(r[0]) || 0), b = Math.floor(Number(r[1]) || 0);
      if (b > a) arr.push([Math.max(0, a), Math.max(0, b)]);
    });
    arr.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
    var out = [];
    arr.forEach(function (r) {
      var last = out[out.length - 1];
      if (last && r[0] <= last[1]) { if (r[1] > last[1]) last[1] = r[1]; }
      else out.push([r[0], r[1]]);
    });
    while (out.length > RANGE_CAP) {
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
  function rangesLenApp(list) {
    var s = 0;
    (Array.isArray(list) ? list : []).forEach(function (r) {
      if (Array.isArray(r) && r.length >= 2) s += Math.max((Number(r[1]) || 0) - (Number(r[0]) || 0), 0);
    });
    return Math.round(s);
  }
  function cloneRanges(list) {
    return (Array.isArray(list) ? list : []).map(function (r) { return [r[0], r[1]]; });
  }
  function getProgress(lessonId) {
    var arr = (state.studentData && state.studentData.lessonProgress) || [];
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].lessonId === lessonId) return arr[i];
    return null;
  }
  function setLocalProgress(p) {
    if (!state.studentData || !p || !p.lessonId) return;
    if (!Array.isArray(state.studentData.lessonProgress)) state.studentData.lessonProgress = [];
    var arr = state.studentData.lessonProgress;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].lessonId === p.lessonId) { arr[i] = Object.assign({}, arr[i], p); return; }
    }
    arr.push(p);
  }
  function removeLocalProgress(lessonId) {
    if (!state.studentData || !Array.isArray(state.studentData.lessonProgress)) return;
    state.studentData.lessonProgress = state.studentData.lessonProgress.filter(function (p) { return p.lessonId !== lessonId; });
  }
  /* 재시청 중? 완료 이력이 있고 다시 앞부분부터 보고 있는 상태 (진행률 90% 미만, 15초 이상) — v3.3: 90% 이상은 '1회 완료' */
  function isRewatching(p) {
    return !!(p && (Number(p.completedCount) || 0) >= 1 && (Number(p.durationSec) || 0) > 0
      && (Number(p.lastPositionSec) || 0) >= RESUME_MIN_SEC
      && (Number(p.lastPositionSec) / Number(p.durationSec)) < ((FULL_WATCH_PCT - 0.5) / 100));
  }
  /* 이어보기 안내를 띄울지: 아직 완료 전(시청 중) 이거나, 완료했어도 15초 이상 보고 95% 전에 멈췄을 때 */
  function shouldOfferResume(p) {
    if (!p) return false;
    var pos = Number(p.lastPositionSec) || 0;
    if (pos < RESUME_MIN_SEC) return false;
    var count = Number(p.completedCount) || 0;
    if (count === 0) return true;
    var dur = Number(p.durationSec) || 0;
    return dur > 0 && (pos / dur) < 0.95;
  }
  /* 시청 표기법 (formatWatchCount)
     · 완료 0회 · 위치 0      → (진행 없음) / status watching 이면 '시청 중'
     · 완료 0회 · 위치 > 0    → duration 있으면 '0.5회 · 12:34', 없으면 '시청 중 · 12:34'
     · 완료 ≥1 · 재시청 중    → '1회+0.5회 · 12:34'
     · 완료 ≥1 · 재시청 아님  → '1회 완료' */
  function formatWatchCount(p) {
    if (!p) return null;
    var count = Number(p.completedCount) || 0;
    var pos = Math.max(0, Math.round(Number(p.lastPositionSec) || 0));
    var dur = Number(p.durationSec) || 0;
    if (count === 0 && pos === 0) {
      if (p.status === 'watching') return { text: '시청 중', cls: 'lp-watch', kind: 'watching' };
      return null;
    }
    if (count === 0) {
      var frac = dur > 0 ? Math.round(pos / dur * 10) / 10 : 0;
      if (dur > 0 && frac >= 0.1) {
        if (frac > 0.9) frac = 0.9;
        return { text: frac.toFixed(1) + '회 · ' + mmss(pos), cls: 'lp-watch', kind: 'partial' };
      }
      return { text: '시청 중 · ' + mmss(pos), cls: 'lp-watch', kind: 'watching' };
    }
    if (isRewatching(p)) {
      var rf = Math.round(pos / dur * 10) / 10;
      if (rf < 0.1) rf = 0.1;
      if (rf > 0.9) rf = 0.9;
      return { text: count + '회+' + rf.toFixed(1) + '회 · ' + mmss(pos), cls: 'lp-rewatch', kind: 'rewatch' };
    }
    return { text: count + '회 완료', cls: 'lp-done', kind: 'done' };
  }
  function progressBadgeHtml(p) {
    var f = formatWatchCount(p);
    if (!f) return '';
    var pre = f.kind === 'done' ? '✓ ' : '● ';
    return '<span class="lp-badge ' + f.cls + '" data-lp-badge="' + f.kind + '">' + pre + esc(f.text) + '</span>';
  }
  /* 선생님 화면 — 실제 재생 커버리지에 따른 풀타임/건너뜀/수동 완료 안내 */
  function teacherWatchInfo(p) {
    if (!p) return null;
    var count = Number(p.completedCount) || 0;
    var completedLike = count >= 1 || p.status === 'completed';
    if (!completedLike) return null;
    var dur = Number(p.durationSec) || 0;
    if (!(dur > 0)) return { text: '수동 완료 (재생 기록 없음)', cls: 'tp-manual' };
    var pct = Math.min(100, Math.round((Number(p.uniqueWatchedSec) || 0) / dur * 100));
    if (p.isFullWatch || pct >= FULL_WATCH_PCT) return { text: '풀타임 ✓ (실재생 ' + pct + '%)', cls: 'tp-full' };
    return { text: '⚠️ 건너뜀 (실재생 ' + pct + '%)', cls: 'tp-skip' };
  }
  function fmtRateVal(v) {
    var n = Math.round(Number(v) * 100) / 100;
    if (!isFinite(n) || n <= 0) n = 1;
    var s = String(n);
    return (s.indexOf('.') === -1 ? s : s.replace(/0$/, '')) + 'x';
  }
  function teacherRateText(p) {
    if (!p) return '';
    var wall = Number(p.wallWatchedSec) || 0;
    if (!(wall > 0)) return '';
    var rw = Number(p.rateWeightedSec) || 0;
    var last = Number(p.lastPlaybackRate) || 1;
    var max = Number(p.maxPlaybackRate) || 1;
    var avg = rw / wall;
    if (!isFinite(avg) || avg <= 0) avg = last;
    if (Math.abs(avg - max) < 0.06) return fmtRateVal(avg) + (avg > 1.02 ? ' 배속' : ' 정속');
    return '평균 ' + fmtRateVal(avg) + ' (최고 ' + fmtRateVal(max) + ')';
  }
  function progressErrorText(err) {
    if (err && err.code === 'NETWORK') return '시청 진도를 저장하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
    return '시청 진도를 저장하지 못했어요. ' + ((err && err.message) || '잠시 후 다시 시도해 주세요.');
  }

  /* ---------- 진도 저장 큐 (순서 보장) ---------- */
  var progressQueue = Promise.resolve();
  function enqueueProgress(payload) {
    var p = progressQueue.then(function () { return LMS.setLessonProgress(payload); });
    progressQueue = p.catch(function () {});
    return p;
  }
  /* 상세 화면의 배지·버튼만 부분 업서트 (재생 중 화면 전체를 다시 그리지 않음) */
  function refreshProgressDom(lessonId) {
    if (state.screen !== 'student') return;
    var p = getProgress(lessonId);
    var les = (state.studentData && state.studentData.lessons || []).filter(function (x) { return x.id === lessonId; })[0];
    if (state.lessonId === lessonId) {
      var slot = document.getElementById('detail-lp-badge');
      if (slot) slot.innerHTML = progressBadgeHtml(p);
      var ctl = document.getElementById('watch-ctl');
      if (ctl && les) {
        var tmp = document.createElement('div');
        tmp.innerHTML = renderWatchControl(les, isPublished(les), p);
        if (tmp.firstChild) ctl.parentNode.replaceChild(tmp.firstChild, ctl);
      }
    }
    /* v3.5: 오늘 탭 「최근 강의」 카드도 저장 결과와 즉시 동기화 — 상세에서 돌아오거나 저장이 늦게 끝나도 현황이 바로 맞춰집니다 */
    if (!state.lessonId && state.studentTab === 'today') {
      var todaySlot = document.getElementById('today-lesson-slot');
      if (todaySlot && les) {
        var curCard = todaySlot.querySelector('.lesson-card');
        if (curCard && curCard.getAttribute('data-id') === lessonId) todaySlot.innerHTML = renderLessonCard(les);
      }
    }
  }
  function totalUnits(cls) {
    return (cls && BOOK[cls.textbook] && BOOK[cls.textbook].units) || 15;
  }
  /* 복습카드 링크 — 반 코드(?class=CODE)를 꼭 붙여야 카드 안의 「학습실 앱 열기 →」도 같은 반 학습실로 열립니다. */
  function cardUrlFor(book, unit) {
    var code = encodeURIComponent(studyClassCode(state.cls || { textbook: book }));
    return CARDS_BASE + book + '-' + unit + '.html?class=' + code;
  }
  /* 아직 배포되지 않은 복습카드인지 미리 확인 — 카드 목록 파일(/cards/cards.js 의 PUBLISHED_SLUGS)을 보고
     없으면 'missing', 있으면 'ok'. 목록을 읽지 못하면(네트워크 문제) 원래대로 열어 둡니다. */
  var cardProbeCache = {};
  var cardsManifest = { at: 0, slugs: null };
  function fetchPublishedCards() {
    var now = Date.now();
    if (cardsManifest.slugs && now - cardsManifest.at < 60000) return Promise.resolve(cardsManifest.slugs);
    if (typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(CARDS_BASE + 'cards.js', { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.text() : null; })
      .then(function (txt) {
        if (!txt) return null;
        var m = txt.match(/PUBLISHED_SLUGS\s*=\s*\[([^\]]*)\]/);
        if (!m) return null;
        var slugs = {};
        (m[1].match(/["']([^"']+)["']/g) || []).forEach(function (q) { slugs[q.slice(1, -1)] = true; });
        cardsManifest.at = now;
        cardsManifest.slugs = slugs;
        return slugs;
      })
      .catch(function () { return null; });
  }
  function cardSlugOf(url) {
    var m = String(url || '').match(/\/cards\/([^/?#]+)\.html/);
    return m ? m[1] : '';
  }
  function probeCard(url) {
    if (!url) return Promise.resolve('ok');
    if (cardProbeCache[url]) return Promise.resolve(cardProbeCache[url]);
    var slug = cardSlugOf(url);
    if (!slug) return Promise.resolve('ok');
    return fetchPublishedCards().then(function (slugs) {
      if (!slugs) return 'ok';
      cardProbeCache[url] = slugs[slug] ? 'ok' : 'missing';
      return cardProbeCache[url];
    });
  }
  function markCardMissing(el) {
    if (!el || el.classList.contains('is-missing')) return;
    el.classList.remove('is-open');
    el.classList.add('is-locked', 'is-missing');
    el.removeAttribute('href');
    el.removeAttribute('data-action');
    el.setAttribute('aria-disabled', 'true');
    el.setAttribute('data-open', '0');
    var sm = el.querySelector('.unit-main small');
    if (sm) sm.textContent = '📚 준비 중 — 곧 열려요';
    var go = el.querySelector('.unit-go');
    if (go && go.parentNode) go.parentNode.removeChild(go);
  }
  function probeStudyCards() {
    var nodes = app.querySelectorAll('.unit-card.is-open[data-url]');
    Array.prototype.forEach.call(nodes, function (el) {
      var url = el.getAttribute('data-url') || '';
      probeCard(url).then(function (st) {
        if (st === 'missing' && document.body.contains(el)) markCardMissing(el);
      });
    });
  }
  /* v2: 지금 학생에게 열려 있는 진도 단원 (학생 데이터 → 반 정보 순) */
  function unlockedUnit() {
    var n = state.studentData && state.studentData.unlockedUnit != null ? state.studentData.unlockedUnit : (state.cls ? state.cls.unlockedUnit : 1);
    n = parseInt(n, 10) || 1;
    var max = totalUnits(state.cls);
    return Math.max(1, Math.min(max, n));
  }
  function speedLabel(r) {
    return String(Number(r)) + 'x';
  }
  function guessPaperKind(url) {
    var u = String(url || '').trim();
    if (!u) return '';
    if (/^data:application\/pdf/i.test(u) || /\.pdf(\?|#|$)/i.test(u)) return 'pdf';
    if (/^data:image\//i.test(u) || /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(u)) return 'image';
    return 'link';
  }
  /* v3.8.2: 학생 목록은 언제나 가나다(한글) 순 — 이름 ko localeCompare · 동명이인은 학부모 번호 → id 순으로 고정 */
  function koStudentCmp(a, b) {
    var an = String((a && a.name) || ''), bn = String((b && b.name) || '');
    var c = an.localeCompare(bn, 'ko');
    if (c !== 0) return c;
    var ap = stParentPhones(a)[0] || '', bp = stParentPhones(b)[0] || '';
    if (ap !== bp) return ap.localeCompare(bp);
    return String((a && a.id) || '').localeCompare(String((b && b.id) || ''));
  }
  function sortStudentsKo(list) {
    return (list || []).slice().sort(koStudentCmp);
  }
  function activeStudents(d) {
    return sortStudentsKo(d.students.filter(function (s) { return s.active !== false; }));
  }
  function activeIdSet(d) {
    var set = {};
    activeStudents(d).forEach(function (s) { set[s.id] = true; });
    return set;
  }
  function markSpan(m, size) {
    var o = m === 'o';
    return '<span class="mark ' + (size || '') + ' ' + (o ? 'o' : 's') + '" aria-label="' + (o ? 'O' : '/') + '">' + (o ? 'O' : '/') + '</span>';
  }
  function rerender(fn) {
    var y = window.scrollY;
    fn();
    window.scrollTo(0, y);
  }
  var toastTimer = null;
  function toast(msg) {
    toastRoot.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastRoot.innerHTML = ''; }, 2400);
  }
  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var max = 1200;
            var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            var scale = Math.min(1, max / Math.max(w, h));
            var c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(w * scale));
            c.height = Math.max(1, Math.round(h * scale));
            var ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', 0.78));
          } catch (e) {
            resolve(reader.result);
          }
        };
        img.onerror = function () { resolve(reader.result); };
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ============================================================
     v2.7 — 사진 위 O·/·펜 채점 (벡터 오버레이)
     · 저장 모양(파일별 annotations 배열):
       {type:'stamp', mark:'o'|'slash'|'triangle', x, y, size, color, seed?}   — 좌표·크기 모두 사진 너비 기준 0..1
       {type:'pen', color, width, points:[[x,y],...]}               — 좌표 0..1
     · 원본 사진은 건드리지 않고, 화면 위에 SVG 로만 그립니다.
     · v2.8: O·/ 도장은 손글씨 빨간펜 모양(같은 x,y·seed → 언제나 같은 모양). seed 가 없는 예전 데이터는 x,y 로 결정.
     ============================================================ */
  var ANNOT_RED = '#E03E3E';
  var ANNOT_MINT = '#1E7F66';
  var ANNOT_STAMP_SIZE = 0.17;   /* 도장 지름 — 사진 너비의 17% */
  var ANNOT_PEN_W = 0.011;       /* 펜 굵기 — 사진 너비의 1.1% */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var annRegistry = {};
  var annSeq = 0;

  function cloneAnnots(list) {
    return (Array.isArray(list) ? list : []).map(function (it) { return JSON.parse(JSON.stringify(it)); });
  }
  function anNum(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  /* v3.11: 도장 종류 정리 — 'o' · 'slash' · 'triangle' (예전 저장값 / · O / tri / △ 도 함께) */
  function annotMarkOf(m) {
    if (m === 'slash' || m === '/') return 'slash';
    if (m === 'triangle' || m === 'tri' || m === '△') return 'triangle';
    if (m === 'o' || m === 'O') return 'o';
    return '';
  }

  /* 저장된 오버레이 정리 — 알 수 없는 항목은 버리고 좌표·크기는 [0..1] 로 자릅니다. */
  function sanitizeAnnotations(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      if (it.type === 'stamp') {
        var mark = annotMarkOf(it.mark);
        if (!mark) return;
        var st = {
          type: 'stamp', mark: mark,
          x: clamp01(anNum(it.x, 0.5)), y: clamp01(anNum(it.y, 0.5)),
          size: Math.max(0.04, Math.min(0.5, anNum(it.size, ANNOT_STAMP_SIZE))),
          color: it.color === ANNOT_MINT ? ANNOT_MINT : ANNOT_RED
        };
        /* v2.8: 도장 손글씨 모양 씨앗 — 없으면 x,y 로 결정 (예전 저장 데이터 그대로 호환) */
        if (it.seed != null && isFinite(Number(it.seed))) {
          var sd = Math.round(Number(it.seed)) % 2147483647;
          st.seed = sd < 0 ? sd + 2147483647 : sd;
        }
        out.push(st);
      } else if (it.type === 'pen') {
        var pts = [];
        (Array.isArray(it.points) ? it.points : []).forEach(function (p) {
          if (Array.isArray(p) && p.length >= 2) pts.push([clamp01(anNum(p[0], 0)), clamp01(anNum(p[1], 0))]);
        });
        if (!pts.length) return;
        out.push({
          type: 'pen', color: it.color === ANNOT_MINT ? ANNOT_MINT : ANNOT_RED,
          width: Math.max(0.002, Math.min(0.05, anNum(it.width, ANNOT_PEN_W))),
          points: pts.slice(0, 1200)
        });
      }
    });
    return out.slice(0, 400);
  }

  /* 렌더된 HTML 에서 오버레이를 찾아갈 수 있게 임시 키를 발급합니다. */
  function registerAnnots(list) {
    var clean = sanitizeAnnotations(list);
    if (!clean.length) return '';
    var key = 'a' + (++annSeq);
    annRegistry[key] = clean;
    return key;
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) { if (attrs[k] != null) el.setAttribute(k, attrs[k]); }
    return el;
  }

  /* ---------- v2.9 — 손글씨 빨간펜 도장 (O · /) ----------
     실제 선생님 사인펜 채점처럼 가는 붉은 한 획:
     · O — 11~1시 사이에서 반시계로 빠르게 한 바퀴. 한쪽이 살짝 납작한 계란형(-12°~+10° 기울기)이,
       시작점과 살짝 어긋나 겹치거나 진행 방향으로 톡 튀는 가는 꼬리로 끝나는 열린 고리
     · 필압 — 시작은 살짝 눌러 딛고, 아래쪽에서 조금 굵어졌다가, 끝 꼬리는 가늘게 빠짐
     · / — O 와 같은 사인펜 굵기로, 위 오른쪽에서 아래 왼쪽으로 살짝 휘며 끝이 가늘게 빠지는 빗금
     한 붓(채워진 리본 path)으로 그립니다. 모양은 탭한 자리(x,y) + seed 로만 결정 →
     선생님 캔버스·드로어 썸네일·학생 썸네일·라이트박스가 100% 같습니다. */
  function annotSeedHash(x, y, seed) {
    var ix = Math.round(clamp01(anNum(x, 0.5)) * 100000) | 0;
    var iy = Math.round(clamp01(anNum(y, 0.5)) * 100000) | 0;
    var s = Math.round(anNum(seed, 0)) | 0;
    var h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function annotRand(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 1831565813) | 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* 중심선 [{x, y, w}] → 양쪽 가장자리 + 둥근 펜촉 캡을 가진 채워진 리본 path */
  function annotRibbon(pts) {
    var n = pts.length;
    if (n < 2) return '';
    function xy(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    var L = [], R = [], i;
    for (i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      var tx = b[0] - a[0], ty = b[1] - a[1];
      var tl = Math.sqrt(tx * tx + ty * ty) || 1;
      var nx = -ty / tl, ny = tx / tl;
      var hw = pts[i][2] / 2;
      L.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
      R.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
    }
    var s = pts[0], e = pts[n - 1];
    var stx = pts[1][0] - s[0], sty = pts[1][1] - s[1];
    var sl = Math.sqrt(stx * stx + sty * sty) || 1; stx /= sl; sty /= sl;
    var snx = -sty, sny = stx;
    var etx = e[0] - pts[n - 2][0], ety = e[1] - pts[n - 2][1];
    var el = Math.sqrt(etx * etx + ety * ety) || 1; etx /= el; ety /= el;
    var enx = -ety, eny = etx;
    var out = 'M' + xy(L[0]);
    for (i = 1; i < n; i++) out += 'L' + xy(L[i]);
    var ehw = e[2] / 2, k, ca;
    for (k = 1; k < 4; k++) {
      ca = Math.PI * k / 4;
      out += 'L' + xy([e[0] + enx * ehw * Math.cos(ca) + etx * ehw * Math.sin(ca),
                       e[1] + eny * ehw * Math.cos(ca) + ety * ehw * Math.sin(ca)]);
    }
    for (i = n - 1; i >= 0; i--) out += 'L' + xy(R[i]);
    var shw = s[2] / 2;
    for (k = 1; k < 4; k++) {
      ca = Math.PI * k / 4;
      out += 'L' + xy([s[0] - snx * shw * Math.cos(ca) - stx * shw * Math.sin(ca),
                       s[1] - sny * shw * Math.cos(ca) - sty * shw * Math.sin(ca)]);
    }
    return out + 'Z';
  }
  /* O — 11~1시 사이에서 반시계로 빠르게 한 바퀴:
     한쪽이 살짝 납작한 계란형 타원이 -12°~+10° 기울고, 끝은 시작과 살짝 어긋난 채 겹치거나 톡 튀는 꼬리.
     굵기는 가는 사인펜 — 시작은 살짝 눌러 딛고, 바닥 부근에서 조금 굵어졌다가 끝 꼬리는 가늘게 빠집니다. */
  function annotRingPath(cx, cy, S, seed) {
    var rnd = annotRand(seed);
    var R = S * 0.455;
    var tilt = (-12 + rnd() * 22) * Math.PI / 180;          /* -12° ~ +10° */
    var rx = R * (1.00 + rnd() * 0.10);                     /* 가로로 살짝 긴 타원 */
    var ry = R * (0.86 + rnd() * 0.11);
    var th0 = (-90 + (rnd() * 2 - 1) * 28) * Math.PI / 180; /* 11 ~ 1시 사이에서 시작 */
    var sweep = -(345 + rnd() * 62) * Math.PI / 180;        /* 반시계 · 살짝 못 미쳐 열리거나 47° 겹쳐 지나감 */
    var p1 = rnd() * Math.PI * 2, p2 = rnd() * Math.PI * 2, p3 = rnd() * Math.PI * 2, pe = rnd() * Math.PI * 2;
    var a1 = 0.016 + rnd() * 0.018, a2 = 0.008 + rnd() * 0.010, a3 = 0.003 + rnd() * 0.006;
    var egg = (rnd() * 2 - 1) * 0.070;                      /* 한쪽만 살짝 납작한 계란형 */
    var tail = (rnd() < 0.5 ? -1 : 1) * (0.07 + rnd() * 0.075);  /* 끝이 시작보다 바깥/안쪽으로 어긋남 */
    var flick = R * (0.05 + rnd() * 0.11);                  /* 끝 꼬리가 진행 방향으로 톡 튀는 정도 */
    var wBase = S * (0.050 + rnd() * 0.010);                /* 가는 사인펜 — v2.8 의 ~65% */
    var wPh = rnd() * Math.PI * 2;
    var N = 56;
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    var pts = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var th = th0 + sweep * t;
      var wob = 1 + a1 * Math.sin(th + p1) + a2 * Math.sin(2 * th + p2) + a3 * Math.sin(3 * th + p3);
      var eggf = 1 + egg * Math.cos(th - pe);
      var grow = 1 + tail * Math.pow(t, 2.4);
      var lx = Math.cos(th) * rx * wob * eggf * grow;
      var ly = Math.sin(th) * ry * wob * eggf * grow;
      if (t > 0.88) {
        /* 끝 12%: 궤도를 살짝 벗어나 진행 방향으로 빠르게 빠지는 꼬리 */
        var u = (t - 0.88) / 0.12;
        var tx = Math.sin(th) * rx, ty = -Math.cos(th) * ry;   /* 반시계 진행 접선 */
        var tl = Math.sqrt(tx * tx + ty * ty) || 1;
        lx += tx / tl * flick * Math.pow(u, 2.2);
        ly += ty / tl * flick * Math.pow(u, 2.2);
      }
      var x = cx + lx * ct - ly * st, y = cy + lx * st + ly * ct;
      var firm = 0.94 + 0.06 * Math.min(1, t / 0.05);                        /* 시작은 또렷하게 눌러 딛고 */
      var swell = 1 + 0.12 * Math.exp(-Math.pow((t - 0.46) / 0.28, 2));      /* 아래쪽을 지날 때 살짝 더 힘 */
      var taper = 1 - 0.68 * Math.pow(Math.max(0, (t - 0.78) / 0.22), 1.4);  /* 끝 꼬리는 가늘게 */
      var env = firm * swell * taper * (1 + 0.045 * Math.sin(t * 8 + wPh));
      pts.push([x, y, wBase * env]);
    }
    return annotRibbon(pts);
  }
  /* / — 위 오른쪽에서 아래 왼쪽으로 힘 있게 긋는 빗금 (살짝 휘고 끝이 가늘게 빠짐, 50.5°~55.5°) — O 와 같은 사인펜 굵기 */
  function annotSlashPath(cx, cy, S, seed) {
    var rnd = annotRand(seed);
    var ang = (53 + (rnd() * 2 - 1) * 2.5) * Math.PI / 180;
    var L = S * (1.10 + rnd() * 0.10);
    var bow = L * (rnd() * 2 - 1) * 0.040;
    var bow2 = L * (rnd() * 2 - 1) * 0.010;
    var dx = -Math.cos(ang), dy = Math.sin(ang);
    var nx = -dy, ny = dx;
    var wBase = S * (0.056 + rnd() * 0.010);                /* O 와 같은 사인펜 굵기 — v2.8 의 ~62% */
    var wPh = rnd() * Math.PI * 2;
    var N = 22;
    var pts = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var along = L * (t - 0.5);
      var off = bow * Math.sin(Math.PI * t) + bow2 * Math.sin(2 * Math.PI * t);
      var x = cx + dx * along + nx * off, y = cy + dy * along + ny * off;
      var firm = 0.94 + 0.06 * Math.min(1, t / 0.06);                        /* 위 오른쪽 시작은 또렷하게 눌러 딛고 */
      var swell = 1 + 0.08 * Math.exp(-Math.pow((t - 0.38) / 0.28, 2));      /* 내려오는 동안 살짝 힘 */
      var taper = 1 - 0.64 * Math.pow(Math.max(0, (t - 0.70) / 0.30), 1.45); /* 아래 끝은 가늘게 빠짐 */
      var env = firm * swell * taper * (1 + 0.04 * Math.sin(t * 7 + wPh));
      pts.push([x, y, wBase * env]);
    }
    return annotRibbon(pts);
  }
  /* △ (v3.11) — 위 꼭짓점에서 왼쪽 아래 → 오른쪽 아래를 지나 다시 위로 올라오며 거의 닫히는 세모.
     O·/ 와 같은 가는 사인펜 한 붓(채워진 리본) — 꼭짓점은 살짝 둥글고, 끝은 조금 못 미치거나 살짝 지나칩니다. */
  function annotTrianglePath(cx, cy, S, seed) {
    var rnd = annotRand(seed);
    var tilt = (rnd() * 2 - 1) * 6 * Math.PI / 180;
    var w = S * (0.43 + rnd() * 0.05);
    var h = S * (0.78 + rnd() * 0.08);
    var jit = function (a) { return (rnd() * 2 - 1) * a; };
    var A = [jit(S * 0.030), -h * 0.52];
    var B = [-w * (0.92 + rnd() * 0.10), h * 0.47 + jit(S * 0.030)];
    var C = [ w * (0.91 + rnd() * 0.10), h * 0.45 + jit(S * 0.035)];
    var closeF = rnd() < 0.45 ? (0.84 + rnd() * 0.09) : (1.03 + rnd() * 0.08);   /* 살짝 못 미쳐 열리거나 조금 지나쳐 겹침 */
    var D = [C[0] + (A[0] - C[0]) * closeF, C[1] + (A[1] - C[1]) * closeF];
    var V = [A, B, C, D];
    var seg = [], total = 0, k;
    for (k = 0; k < 3; k++) {
      var dx = V[k + 1][0] - V[k][0], dy = V[k + 1][1] - V[k][1];
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      seg.push({ x: V[k][0], y: V[k][1], dx: dx / len, dy: dy / len, len: len });
      total += len;
    }
    var N = 66, raw = [], i;
    for (i = 0; i <= N; i++) {
      var s = total * (i / N), e = 0;
      while (e < 2 && s > seg[e].len) { s -= seg[e].len; e++; }
      raw.push([seg[e].x + seg[e].dx * s, seg[e].y + seg[e].dy * s]);
    }
    /* 꼭짓점을 살짝 둥글게 — 이웃 점 평균 두 번 (양 끝점은 그대로) */
    for (var pass = 0; pass < 2; pass++) {
      var sm = [raw[0]];
      for (i = 1; i < raw.length - 1; i++) {
        sm.push([(raw[i - 1][0] + raw[i][0] * 2 + raw[i + 1][0]) / 4,
                 (raw[i - 1][1] + raw[i][1] * 2 + raw[i + 1][1]) / 4]);
      }
      sm.push(raw[raw.length - 1]);
      raw = sm;
    }
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    var wBase = S * (0.050 + rnd() * 0.010);
    var wPh = rnd() * Math.PI * 2;
    var pts = [];
    for (i = 0; i <= N; i++) {
      var t = i / N;
      var lx = raw[i][0], ly = raw[i][1];
      var x = cx + lx * ct - ly * st, y = cy + lx * st + ly * ct;
      var firm = 0.94 + 0.06 * Math.min(1, t / 0.05);                        /* 위 꼭짓점 시작은 또렷하게 눌러 딛고 */
      var swell = 1 + 0.09 * Math.exp(-Math.pow((t - 0.50) / 0.30, 2));      /* 내려오는 동안 살짝 힘 */
      var taper = 1 - 0.62 * Math.pow(Math.max(0, (t - 0.76) / 0.24), 1.4);  /* 끝 꼬리는 가늘게 */
      var env = firm * swell * taper * (1 + 0.04 * Math.sin(t * 7 + wPh));
      pts.push([x, y, wBase * env]);
    }
    return annotRibbon(pts);
  }
  /* 도장 한 개의 path d — mark·자리·seed 만으로 결정 (모든 화면 공용) */
  function annotStampD(mark, cx, cy, S, x, y, seed) {
    var h = annotSeedHash(x, y, seed);
    if (mark === 'slash') return annotSlashPath(cx, cy, S, h);
    if (mark === 'triangle') return annotTrianglePath(cx, cy, S, h);
    return annotRingPath(cx, cy, S, h);
  }

  /* 정규화 좌표(0..1) → SVG viewBox(세로는 사진 비율에 맞춘 단위) 로 그립니다.
     viewBox 단위가 가로·세로 같은 크기라 도장 모양이 사진 비율과 무관하게 늘어나지 않습니다. */
  function paintAnnotSvg(svg, img, items) {
    if (!svg) return;
    var nw = img && img.naturalWidth ? img.naturalWidth : 0;
    var nh = img && img.naturalHeight ? img.naturalHeight : 0;
    var vbW = 1000;
    var vbH = (nw > 0 && nh > 0) ? (vbW * nh / nw) : 1000;
    svg.setAttribute('viewBox', '0 0 ' + vbW + ' ' + vbH.toFixed(2));
    svg.setAttribute('preserveAspectRatio', 'none');
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    (items || []).forEach(function (it) {
      if (!it) return;
      if (it.type === 'stamp') {
        var mark = annotMarkOf(it.mark) || 'o';
        var cx = clamp01(anNum(it.x, 0.5)) * vbW;
        var cy = clamp01(anNum(it.y, 0.5)) * vbH;
        var S = Math.max(0.04, Math.min(0.5, anNum(it.size, ANNOT_STAMP_SIZE))) * vbW;
        var color = it.color === ANNOT_MINT ? ANNOT_MINT : ANNOT_RED;
        svg.appendChild(svgEl('path', {
          d: annotStampD(mark, cx, cy, S, it.x, it.y, it.seed),
          fill: color, stroke: 'none', 'fill-rule': 'nonzero',
          'class': 'annot-stamp annot-stamp-' + mark
        }));
      } else if (it.type === 'pen' && it.points && it.points.length) {
        var pts = it.points;
        var pcolor = it.color === ANNOT_MINT ? ANNOT_MINT : ANNOT_RED;
        var pw = Math.max(0.002, Math.min(0.05, anNum(it.width, ANNOT_PEN_W))) * vbW;
        if (pts.length === 1) {
          svg.appendChild(svgEl('circle', { cx: pts[0][0] * vbW, cy: pts[0][1] * vbH, r: pw / 2, fill: pcolor }));
        } else {
          var str = pts.map(function (p) { return (p[0] * vbW).toFixed(1) + ',' + (p[1] * vbH).toFixed(1); }).join(' ');
          svg.appendChild(svgEl('polyline', { points: str, fill: 'none', stroke: pcolor, 'stroke-width': pw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        }
      }
    });
  }

  /* 화면에 그려진 모든 채점 오버레이(.annot-svg[data-ann-key])에 벡터를 채웁니다. */
  function paintAllOverlays(root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll('.annot-svg[data-ann-key]');
    Array.prototype.forEach.call(nodes, function (svg) {
      var key = svg.getAttribute('data-ann-key');
      if (!key || key === '__live' || !annRegistry[key]) return;
      var img = svg.parentNode ? svg.parentNode.querySelector('img') : null;
      paintAnnotSvg(svg, img, annRegistry[key]);
      if (img && !img.dataset.annBound) {
        img.dataset.annBound = '1';
        img.addEventListener('load', function () {
          var k = svg.getAttribute('data-ann-key');
          if (k && annRegistry[k]) paintAnnotSvg(svg, img, annRegistry[k]);
        });
      }
    });
  }

  /* 사진 + 채점 오버레이 HTML — 오버레이가 없으면 원래 <img> 그대로 */
  function annotPhotoHtml(src, alt, anns) {
    var key = registerAnnots(anns);
    if (!key) return '<img src="' + esc(src) + '" alt="' + esc(alt) + '">';
    return '<span class="annot-wrap"><img src="' + esc(src) + '" alt="' + esc(alt) + '"><svg class="annot-svg" data-ann-key="' + key + '" aria-hidden="true"></svg></span>';
  }

  /* ---------- v2.7: 사진에 직접 채점 캔버스 (O · / 도장 + 펜) ---------- */
  /* 도구 버튼 아이콘 — 캔버스에 찍히는 것과 같은 손글씨 빨간펜 모양을 작게 그립니다. */
  function annotToolIcon(mark) {
    var d = annotStampD(mark, 12, 12, 19, 0.5, 0.5, mark === 'slash' ? 7 : (mark === 'triangle' ? 11 : 3));
    return '<svg class="stamp-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="currentColor"/></svg>';
  }
  function annotHint(tool) {
    if (tool === 'pen') return '펜 — 사진 위에 손가락·마우스로 그대로 그려요.';
    if (tool === 'slash') return '/ 도장 — 틀린 문제나 부분을 탭하면 그 자리에 찍혀요.';
    if (tool === 'triangle') return '△ 도장 — 아쉬운 문제나 보충할 부분 위를 탭하면 그 자리에 찍혀요.';
    return 'O 도장 — 맞은 문제 위를 탭하면 그 자리에 찍혀요.';
  }
  var ANNOT_PAN_HINT = '이동 모드 — 손가락·마우스로 밀어 사진을 옮겨요. 도장·펜을 누르면 다시 채점할 수 있어요.';

  /* ---------- v3.12: 사진 확대·축소 (핀치 · 더블탭 · 휠 · 드래그 이동) ----------
     · 라이트박스(.lb-annot-wrap)와 채점 캔버스(#annot-canvas) 모두 사진과 채점 SVG 를 감싼
       래퍼에만 transform(translate + scale)을 겁니다 → 사진·표시가 언제나 같은 변환을 받아
       확대·이동 중에도 좌표 어긋남이 0.
     · 좌표 역변환은 img.getBoundingClientRect() 기준 — 이 사각형은 CSS transform 이 반영된
       화면 박스라서, 확대한 상태에서 탭한 자리도 그대로 정규화 좌표(0..1)로 정확히 돌아옵니다.
     · 경계 클램프: 확대된 사진이 화면(라이트박스=뷰포트 / 채점=스테이지) 밖으로 완전히
       사라지지 않게 이동 범위를 제한합니다. */
  var ZOOM_MIN = 1, ZOOM_MAX = 4, ZOOM_STEP = 0.5;
  var lbZoom = { scale: 1, tx: 0, ty: 0 };   /* 라이트박스 확대 상태 (열기·사진 전환·닫기 때 1x 로 초기화) */
  var lbZoomCleanup = null;                  /* 라이트박스 포인터·휠 리스너 해제 함수 */

  function zoomClampScale(s) { return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, s)); }
  function zoomPctText(s) { return Math.round(s * 100) + '%'; }

  /* 확대 상태에서 래퍼가 화면 밖으로 완전히 사라지지 않게 이동을 제한합니다.
     확대 크기가 화면보다 크면 가장자리까지 꽉 차게(cover), 작으면 가운데 고정. */
  function zoomClampT(z, el, vw, vh) {
    if (!z) return z;
    if (z.scale <= ZOOM_MIN + 0.0001) { z.scale = ZOOM_MIN; z.tx = 0; z.ty = 0; return z; }
    var w = el.offsetWidth || 1, h = el.offsetHeight || 1;
    var maxTx = Math.max(0, (w * z.scale - vw) / 2);
    var maxTy = Math.max(0, (h * z.scale - vh) / 2);
    z.tx = Math.max(-maxTx, Math.min(maxTx, z.tx));
    z.ty = Math.max(-maxTy, Math.min(maxTy, z.ty));
    return z;
  }

  /* (cx, cy) 화면 좌표 아래의 사진 지점이 그대로 머물도록 nextScale 로 확대/축소 */
  function zoomAround(z, el, nextScale, cx, cy) {
    var s0 = z.scale, s1 = zoomClampScale(nextScale);
    if (Math.abs(s1 - s0) < 0.0005) return false;
    var r = el.getBoundingClientRect();                 /* transform 반영된 현재 화면 박스 */
    var ex = r.left + r.width / 2, ey = r.top + r.height / 2;
    var f = 1 - s1 / s0;
    z.tx += (cx - ex) * f;
    z.ty += (cy - ey) * f;
    z.scale = s1;
    return true;
  }

  function zoomWriteTransform(el, z) {
    if (!z || z.scale <= ZOOM_MIN + 0.0001) { el.style.transform = ''; return; }
    el.style.transform = 'translate(' + z.tx.toFixed(2) + 'px,' + z.ty.toFixed(2) + 'px) scale(' + z.scale.toFixed(4) + ')';
  }

  function zoomWheelFactor(dy, ctrl) {
    if (!dy) return 1;
    return Math.exp(-dy * (ctrl ? 0.01 : 0.002));
  }
  function zoomWheelDelta(e) {
    var dy = e.deltaY || 0;
    if (e.deltaMode === 1) dy *= 16;
    else if (e.deltaMode === 2) dy *= 400;
    return dy;
  }

  /* ---------- 라이트박스 확대 ---------- */
  function lbZoomReset() { lbZoom.scale = 1; lbZoom.tx = 0; lbZoom.ty = 0; }
  function lbZoomEls() {
    var ov = document.querySelector('.lightbox-overlay');
    return { ov: ov, wrap: ov ? ov.querySelector('.lb-annot-wrap') : null };
  }
  function lbZoomApply() {
    var e = lbZoomEls();
    if (!e.ov || !e.wrap) return;
    zoomClampT(lbZoom, e.wrap, window.innerWidth, window.innerHeight);
    zoomWriteTransform(e.wrap, lbZoom);
    e.ov.classList.toggle('is-zoomed', lbZoom.scale > 1.0001);
    var pct = e.ov.querySelector('[data-action="lb-zoom-reset"]');
    if (pct) pct.textContent = zoomPctText(lbZoom.scale);
    var out = e.ov.querySelector('[data-action="lb-zoom-out"]');
    var inn = e.ov.querySelector('[data-action="lb-zoom-in"]');
    if (out) out.disabled = lbZoom.scale <= ZOOM_MIN + 0.0001;
    if (inn) inn.disabled = lbZoom.scale >= ZOOM_MAX - 0.0001;
  }
  function lbZoomStep(delta) {
    var e = lbZoomEls();
    if (!e.wrap) return;
    var next = Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, lbZoom.scale + delta)) * 100) / 100;
    if (Math.abs(next - lbZoom.scale) < 0.0005) return;
    zoomAround(lbZoom, e.wrap, next, window.innerWidth / 2, window.innerHeight / 2);
    lbZoomApply();
  }
  function lbZoomToggleAt(cx, cy) {
    var e = lbZoomEls();
    if (!e.wrap) return;
    if (lbZoom.scale > 1.0001) lbZoomReset();
    else zoomAround(lbZoom, e.wrap, 2, cx, cy);
    lbZoomApply();
  }

  function bindLightboxZoom() {
    var e = lbZoomEls();
    if (!e.ov || !e.wrap) return;
    if (lbZoomCleanup) { lbZoomCleanup(); lbZoomCleanup = null; }
    var ov = e.ov, wrap = e.wrap;
    lbZoomApply();

    var pts = {}, ids = [], pinch = null, pan = null, lastTap = null, tapHandledAt = 0;
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) || 1; }

    function startPinch() {
      var a = pts[ids[0]], b = pts[ids[1]];
      var r = wrap.getBoundingClientRect();
      pinch = {
        d0: dist(a, b), mx0: (a.x + b.x) / 2, my0: (a.y + b.y) / 2,
        s0: lbZoom.scale, ex0: r.left + r.width / 2, ey0: r.top + r.height / 2,
        bcx: r.left + r.width / 2 - lbZoom.tx, bcy: r.top + r.height / 2 - lbZoom.ty
      };
      pan = null;
    }

    function onDown(ev) {
      if (!state.lightbox) return;
      if (ev.target && ev.target.closest && ev.target.closest('button')) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      if (ids.indexOf(ev.pointerId) < 0) ids.push(ev.pointerId);
      if (ids.length >= 2) { startPinch(); ev.preventDefault(); return; }
      pan = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, tx: lbZoom.tx, ty: lbZoom.ty, moved: false, type: ev.pointerType };
    }

    function onMove(ev) {
      if (!state.lightbox || !pts[ev.pointerId]) return;
      pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      if (pinch && ids.length >= 2) {
        var a = pts[ids[0]], b = pts[ids[1]];
        var d = dist(a, b);
        var s = zoomClampScale(pinch.s0 * d / pinch.d0);
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        lbZoom.scale = s;
        lbZoom.tx = mx - s * (pinch.mx0 - pinch.ex0) / pinch.s0 - pinch.bcx;
        lbZoom.ty = my - s * (pinch.my0 - pinch.ey0) / pinch.s0 - pinch.bcy;
        lbZoomApply();
        ev.preventDefault();
        return;
      }
      if (pan && pan.id === ev.pointerId) {
        var dx = ev.clientX - pan.x, dy = ev.clientY - pan.y;
        if (Math.abs(dx) + Math.abs(dy) > 5) pan.moved = true;
        if (lbZoom.scale > 1.0001) {
          lbZoom.tx = pan.tx + dx;
          lbZoom.ty = pan.ty + dy;
          lbZoomApply();
        }
        ev.preventDefault();
      }
    }

    function onUp(ev) {
      if (!pts[ev.pointerId]) return;
      var wasPan = pan && pan.id === ev.pointerId ? pan : null;
      delete pts[ev.pointerId];
      ids = ids.filter(function (id) { return id !== ev.pointerId; });
      if (ids.length < 2) pinch = null;
      if (wasPan) {
        pan = null;
        /* v3.12: 더블탭(두 번 톡) → 1x ↔ 2x 토글 (그 자리 기준) */
        if (wasPan.type === 'touch' && !wasPan.moved && ev.type === 'pointerup') {
          var now = performance.now();
          if (lastTap && (now - lastTap.t) < 330 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 32) {
            lastTap = null;
            tapHandledAt = now;
            lbZoomToggleAt(ev.clientX, ev.clientY);
          } else {
            lastTap = { t: now, x: ev.clientX, y: ev.clientY };
          }
        }
      }
    }

    function onWheel(ev) {
      if (!state.lightbox) return;
      ev.preventDefault();                       /* 마우스 휠 · Ctrl+휠(트랙패드 핀치 포함) → 확대/축소 */
      var dy = zoomWheelDelta(ev);
      if (!dy) return;
      var mult = zoomWheelFactor(dy, ev.ctrlKey);
      if (zoomAround(lbZoom, wrap, lbZoom.scale * mult, ev.clientX, ev.clientY)) lbZoomApply();
    }

    /* 마우스 더블클릭도 더블탭과 같은 1x ↔ 2x 토글 (터치 더블탭 뒤에 따라오는 dblclick 은 건너뜀) */
    function onDbl(ev) {
      if (!state.lightbox) return;
      if (performance.now() - tapHandledAt < 700) return;
      ev.preventDefault();
      lbZoomToggleAt(ev.clientX, ev.clientY);
    }

    ov.addEventListener('pointerdown', onDown);
    ov.addEventListener('wheel', onWheel, { passive: false });
    wrap.addEventListener('dblclick', onDbl);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    lbZoomCleanup = function () {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }

  /* ---------- 채점 캔버스 확대 ---------- */
  function annotZoomApply() {
    var an = state.annot;
    if (!an || !an.z) return;
    var wrap = document.getElementById('annot-canvas');
    var stage = document.querySelector('.annot-stage');
    if (!wrap || !stage) return;
    zoomClampT(an.z, wrap, stage.clientWidth, stage.clientHeight);
    stage.classList.toggle('is-zoomed', an.z.scale > 1.0001);
    zoomWriteTransform(wrap, an.z);
    wrap.classList.toggle('is-pan', !!an.pan);
    var modal = document.querySelector('.annot-modal');
    if (!modal) return;
    var pct = modal.querySelector('[data-action="annot-zoom-reset"]');
    if (pct) pct.textContent = zoomPctText(an.z.scale);
    var out = modal.querySelector('[data-action="annot-zoom-out"]');
    var inn = modal.querySelector('[data-action="annot-zoom-in"]');
    if (out) out.disabled = an.z.scale <= ZOOM_MIN + 0.0001;
    if (inn) inn.disabled = an.z.scale >= ZOOM_MAX - 0.0001;
    var panb = modal.querySelector('[data-action="annot-pan"]');
    if (panb) { panb.classList.toggle('on', !!an.pan); panb.setAttribute('aria-pressed', panb.classList.contains('on') ? 'true' : 'false'); }
  }
  function annotZoomFocusXY() {
    var stage = document.querySelector('.annot-stage');
    if (!stage) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var r = stage.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function annotZoomStep(delta) {
    var an = state.annot;
    if (!an || !an.z) return;
    var wrap = document.getElementById('annot-canvas');
    if (!wrap) return;
    var next = Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, an.z.scale + delta)) * 100) / 100;
    if (Math.abs(next - an.z.scale) < 0.0005) return;
    var f = annotZoomFocusXY();
    zoomAround(an.z, wrap, next, f.x, f.y);
    annotZoomApply();
  }
  function annotZoomReset() {
    var an = state.annot;
    if (!an) return;
    an.z = { scale: 1, tx: 0, ty: 0 };
    annotZoomApply();
  }

  function renderAnnotModal() {
    var an = state.annot, g = state.grade;
    if (!an || !g) return '';
    var d = state.teacherData;
    var sub = d ? d.submissions.filter(function (s) { return s.id === an.subId; })[0] : null;
    var st = sub ? (d.students.filter(function (s) { return s.id === sub.studentId; })[0] || { name: '학생' }) : { name: '학생' };
    var tools = [['o', annotToolIcon('o'), 'O 도장'], ['slash', annotToolIcon('slash'), '/ 도장'], ['triangle', annotToolIcon('triangle'), '△ 도장'], ['pen', '✎', '펜']];
    var hasItems = an.items.length > 0;
    return '<div class="overlay annot-overlay"><div class="annot-modal" role="dialog" aria-modal="true" aria-label="사진에 직접 채점">' +
      '<header class="annot-head">' +
        '<div><p class="kicker">사진에 직접 채점</p><h2>' + esc(st.name) + ' <small>' + an.pageNo + '쪽 사진</small></h2></div>' +
        '<button type="button" class="icon-btn" data-action="close-annot" aria-label="닫기">' + ICON.x + '</button>' +
      '</header>' +
      '<div class="annot-tools" role="toolbar" aria-label="채점 도구">' +
        '<div class="annot-tool-group">' + tools.map(function (t) {
          var on = an.tool === t[0];
          return '<button type="button" class="tool-btn ' + (on ? 'on' : '') + '" data-action="annot-tool" data-tool="' + t[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '"><i class="tool-ico">' + t[1] + '</i><span>' + t[2] + '</span></button>';
        }).join('') + '</div>' +
        '<div class="annot-color-group" role="group" aria-label="색상">' +
          '<button type="button" class="color-dot red ' + (an.color === ANNOT_RED ? 'on' : '') + '" data-action="annot-color" data-color="' + ANNOT_RED + '" aria-label="빨간색" aria-pressed="' + (an.color === ANNOT_RED ? 'true' : 'false') + '"></button>' +
          '<button type="button" class="color-dot mint ' + (an.color === ANNOT_MINT ? 'on' : '') + '" data-action="annot-color" data-color="' + ANNOT_MINT + '" aria-label="초록색" aria-pressed="' + (an.color === ANNOT_MINT ? 'true' : 'false') + '"></button>' +
        '</div>' +
        '<div class="annot-edit-group">' +
          '<button type="button" class="btn tiny ghost" data-action="annot-undo" ' + (hasItems ? '' : 'disabled') + '>↩ 실행취소</button>' +
          '<button type="button" class="btn tiny ghost" data-action="annot-clear" ' + (hasItems ? '' : 'disabled') + '>지우기</button>' +
        '</div>' +
      '</div>' +
      '<div class="annot-zoomrow" role="group" aria-label="사진 확대·이동">' +   /* v3.12: 확대·이동 컨트롤 */
        '<button type="button" class="pan-btn' + (an.pan ? ' on' : '') + '" data-action="annot-pan" aria-pressed="' + (an.pan ? 'true' : 'false') + '" title="손가락·마우스로 밀어 사진을 옮겨요">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.6 11.6V5.9a1.3 1.3 0 0 1 2.6 0v4.3m0-5.3a1.3 1.3 0 0 1 2.6 0v5.3m0-4.5a1.3 1.3 0 0 1 2.6 0v4.7m0-3.3a1.3 1.3 0 0 1 2.6 0v6.6c0 3.6-2.4 6.3-5.9 6.3-2.6 0-4.2-1.1-5.6-3.4L4.7 12.3a1.4 1.4 0 0 1 2.3-1.6l1.6 1.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<span>이동</span></button>' +
        '<span class="zoom-tip">두 손가락으로 확대 · 두 손가락으로 밀면 이동</span>' +
        '<div class="zoom-group">' +
          '<button type="button" class="zoom-btn" data-action="annot-zoom-out" aria-label="축소"' + (an.z.scale <= ZOOM_MIN + 0.0001 ? ' disabled' : '') + '>−</button>' +
          '<button type="button" class="zoom-pct" data-action="annot-zoom-reset" aria-label="100%로 초기화">' + zoomPctText(an.z.scale) + '</button>' +
          '<button type="button" class="zoom-btn" data-action="annot-zoom-in" aria-label="확대"' + (an.z.scale >= ZOOM_MAX - 0.0001 ? ' disabled' : '') + '>+</button>' +
        '</div>' +
      '</div>' +
      '<div class="annot-stage"><div class="annot-canvas" id="annot-canvas">' +
        '<img id="annot-img" class="annot-img" src="' + esc(an.src) + '" alt="제출 사진 ' + an.pageNo + '쪽" draggable="false">' +
        '<svg id="annot-svg" class="annot-svg annot-live" aria-hidden="true"></svg>' +
      '</div></div>' +
      '<p class="annot-hint" id="annot-hint">' + (an.pan ? ANNOT_PAN_HINT : annotHint(an.tool)) + '</p>' +
      '<footer class="annot-foot">' +
        '<span class="annot-count" id="annot-count">' + an.items.length + '개 표시</span>' +
        '<button type="button" class="btn ghost" data-action="close-annot">취소</button>' +
        '<button type="button" class="btn primary" data-action="annot-done">완료(적용)</button>' +
      '</footer>' +
    '</div></div>';
  }

  function repaintAnnotLive() {
    if (!state.annot) return;
    var img = document.getElementById('annot-img');
    var svg = document.getElementById('annot-svg');
    if (img && svg) paintAnnotSvg(svg, img, state.annot.items);
  }

  function syncAnnotToolbar() {
    var an = state.annot;
    if (!an) return;
    Array.prototype.forEach.call(document.querySelectorAll('.annot-tools .tool-btn'), function (b) {
      var on = b.getAttribute('data-tool') === an.tool;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.annot-tools .color-dot'), function (b) {
      var on = b.getAttribute('data-color') === an.color;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var hint = document.getElementById('annot-hint');
    if (hint) hint.textContent = an.pan ? ANNOT_PAN_HINT : annotHint(an.tool);
    var panb = document.querySelector('.annot-zoomrow [data-action="annot-pan"]');
    if (panb) { panb.classList.toggle('on', !!an.pan); panb.setAttribute('aria-pressed', an.pan ? 'true' : 'false'); }
    var cv = document.getElementById('annot-canvas');
    if (cv) cv.classList.toggle('is-pan', !!an.pan);
    var has = an.items.length > 0;
    var undo = document.querySelector('.annot-tools [data-action="annot-undo"]');
    var clr = document.querySelector('.annot-tools [data-action="annot-clear"]');
    if (undo) undo.disabled = !has;
    if (clr) clr.disabled = !has;
    var cnt = document.getElementById('annot-count');
    if (cnt) cnt.textContent = an.items.length + '개 표시';
  }

  var annotDraw = null;
  function bindAnnotCanvas() {
    var wrap = document.getElementById('annot-canvas');
    var img = document.getElementById('annot-img');
    var svg = document.getElementById('annot-svg');
    var stage = document.querySelector('.annot-stage');
    if (!wrap || !img || !svg || !stage || !state.annot) return;
    if (!state.annot.z) state.annot.z = { scale: 1, tx: 0, ty: 0 };
    var repaint = function () {
      if (!state.annot) return;
      var list = state.annot.items.slice();
      if (annotDraw) list.push(annotDraw);
      paintAnnotSvg(svg, img, list);
    };
    if (img.complete && img.naturalWidth) repaint();
    else img.addEventListener('load', repaint);
    /* v3.12: img.getBoundingClientRect() 는 CSS transform 이 반영된 화면 박스라서
       확대·이동 중에도 탭한 자리가 정확히 정규화 좌표(0..1)로 역변환됩니다. */
    var posOf = function (clientX, clientY) {
      var r = img.getBoundingClientRect();
      return [clamp01((clientX - r.left) / Math.max(1, r.width)), clamp01((clientY - r.top) / Math.max(1, r.height))];
    };

    /* v3.12: 확대 초기 상태 반영 */
    annotZoomApply();

    var pts = {}, ids = [], pinch = null, pan = null, pendingTap = null;
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) || 1; }
    function startPinch() {
      var a = pts[ids[0]], b = pts[ids[1]];
      var r = wrap.getBoundingClientRect();
      var z = state.annot.z;
      pinch = {
        d0: dist(a, b), mx0: (a.x + b.x) / 2, my0: (a.y + b.y) / 2,
        s0: z.scale, ex0: r.left + r.width / 2, ey0: r.top + r.height / 2,
        bcx: r.left + r.width / 2 - z.tx, bcy: r.top + r.height / 2 - z.ty
      };
      pan = null; pendingTap = null;
    }
    var endDraw = function () {
      if (!annotDraw || !state.annot) return;
      if (annotDraw.points.length === 1) annotDraw.points.push([clamp01(annotDraw.points[0][0] + 0.001), annotDraw.points[0][1]]);
      state.annot.items.push(annotDraw);
      annotDraw = null;
      repaint();
      syncAnnotToolbar();
    };

    stage.addEventListener('pointerdown', function (e) {
      if (!state.annot) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (ids.indexOf(e.pointerId) < 0) ids.push(e.pointerId);
      if (ids.length >= 2) {          /* 두 손가락 → 핀치 확대 + 두 손가락 이동 */
        if (annotDraw) endDraw();
        startPinch();
        e.preventDefault();
        return;
      }
      if (!wrap.contains(e.target)) return;   /* 사진 바깥(회색 여백)에서는 그리지 않음 */
      e.preventDefault();
      if (state.annot.pan) {                  /* 이동 모드 — 한 손가락/마우스로 밀어 옮김 */
        if (annotDraw) endDraw();
        pendingTap = null;
        pan = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: state.annot.z.tx, ty: state.annot.z.ty };
        try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
        return;
      }
      var p = posOf(e.clientX, e.clientY);
      if (state.annot.tool === 'pen') {
        annotDraw = { type: 'pen', color: state.annot.color, width: ANNOT_PEN_W, points: [p] };
        pendingTap = null;
        try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
        repaint();
        return;
      }
      /* 도장은 pointerup 에서 찍음 — 두 손가락 핀치가 시작되면 도장이 찍히지 않게 */
      pendingTap = { id: e.pointerId, p: p };
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
    });

    stage.addEventListener('pointermove', function (e) {
      if (!state.annot || !pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinch && ids.length >= 2) {
        var a = pts[ids[0]], b = pts[ids[1]];
        var d = dist(a, b);
        var s = zoomClampScale(pinch.s0 * d / pinch.d0);
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        var z = state.annot.z;
        z.scale = s;
        z.tx = mx - s * (pinch.mx0 - pinch.ex0) / pinch.s0 - pinch.bcx;
        z.ty = my - s * (pinch.my0 - pinch.ey0) / pinch.s0 - pinch.bcy;
        annotZoomApply();
        e.preventDefault();
        return;
      }
      if (pan && pan.id === e.pointerId) {
        var z2 = state.annot.z;
        if (z2.scale > 1.0001) {
          z2.tx = pan.tx + (e.clientX - pan.x);
          z2.ty = pan.ty + (e.clientY - pan.y);
          annotZoomApply();
        }
        e.preventDefault();
        return;
      }
      if (annotDraw) {
        e.preventDefault();
        var p = posOf(e.clientX, e.clientY);
        var last = annotDraw.points[annotDraw.points.length - 1];
        var dx = p[0] - last[0], dy = p[1] - last[1];
        if (dx * dx + dy * dy < 0.000006) return;
        annotDraw.points.push(p);
        repaint();
      }
    });

    function endPointer(e, cancelled) {
      if (!state.annot || !pts[e.pointerId]) return;
      delete pts[e.pointerId];
      ids = ids.filter(function (id) { return id !== e.pointerId; });
      if (ids.length < 2) pinch = null;
      if (pan && pan.id === e.pointerId) pan = null;
      if (pendingTap && pendingTap.id === e.pointerId) {
        var pt = pendingTap; pendingTap = null;
        if (!cancelled && ids.length === 0) {
          var tool = annotMarkOf(state.annot.tool) || 'o';
          /* seed: 한 번 찍을 때마다 조금씩 다른 손글씨 모양 — 저장되면 학생 화면에서도 똑같이 그려집니다. */
          state.annot.items.push({ type: 'stamp', mark: tool, x: pt.p[0], y: pt.p[1], size: ANNOT_STAMP_SIZE, color: state.annot.color, seed: 1 + Math.floor(Math.random() * 999999) });
          repaint();
          syncAnnotToolbar();
        }
      }
      if (annotDraw && ids.length === 0) endDraw();
    }
    stage.addEventListener('pointerup', function (e) { endPointer(e, false); });
    stage.addEventListener('pointercancel', function (e) { endPointer(e, true); });

    /* v3.12: Ctrl+휠(트랙패드 핀치 포함) · 스테이지 위 휠 → 확대/축소 */
    var modal = document.querySelector('.annot-modal');
    if (modal) {
      modal.addEventListener('wheel', function (e) {
        if (!state.annot) return;
        var inStage = e.target && e.target.closest && e.target.closest('.annot-stage');
        if (!e.ctrlKey && !inStage) return;
        e.preventDefault();
        var dy = zoomWheelDelta(e);
        if (!dy) return;
        var mult = zoomWheelFactor(dy, e.ctrlKey);
        if (zoomAround(state.annot.z, wrap, state.annot.z.scale * mult, e.clientX, e.clientY)) annotZoomApply();
      }, { passive: false });
    }
  }

  /* ---------- v2.7: 핸드폰 뒤로가기(history) — 상세·뷰어·모달을 차례로 닫기 ---------- */
  var navDepth = 0;
  var navIgnorePop = false;
  function navPush() {
    try { history.pushState({ lms: navDepth + 1 }, ''); } catch (e) {}
    navDepth++;
  }
  function navBack(n) {
    n = Math.min(n == null ? 1 : n, navDepth);
    if (n <= 0) return;
    navDepth -= n;
    navIgnorePop = true;
    try { history.go(-n); } catch (e) { navIgnorePop = false; }
  }
  function closeTopLayerFromBack() {
    if (state.autoSms) { state.autoSms = null; renderModal(); return; }   /* v3.8: 자동 발송 확인 모달만 닫기 (원래 문자 모달 유지) */
    if (state.annot) { closeAnnotCanvas(true); return; }
    if (state.lightbox) { state.lightbox = null; lbZoomReset(); renderModal(); return; }
    if (state.report) { state.report = null; renderModal(); return; }
    if (state.attReason) { state.attReason = null; renderModal(); return; }   /* v3.4 */
    if (state.teacherCombo) { state.teacherCombo = null; renderModal(); return; } /* v3.7 */
    if (state.hwcSmsMenu) { state.hwcSmsMenu = null; renderModal(); return; } /* v3.10 */
    if (state.teacherSmsMenu) { state.teacherSmsMenu = null; renderModal(); return; } /* v3.6 */
    if (state.attSmsMenu) { state.attSmsMenu = null; renderModal(); return; } /* v3.5 */
    if (state.attSms) { state.attSms = null; renderModal(); return; }         /* v3.4 */
    if (state.examEdit) { state.examEdit = null; renderModal(); return; }
    if (state.studentEdit) { state.studentEdit = null; renderModal(); return; }
    if (state.modal === 'confirm' || state.modal === 'newItem') { state.modal = null; state.confirm = null; state.newItem = null; renderModal(); return; }
    if (state.grade) { state.grade = null; renderModal(); return; }
    if (state.screen === 'student') {
      if (state.examStage === 'taking' && state.examSession) { navPush(); return; } /* 시험 중에는 뒤로가기로 빠져나가지 않음 */
      if (state.studyView) { state.studyView = null; renderStudent(); window.scrollTo(0, state.studyScrollY || 0); return; }
      if (state.hwId) {
        if (hwDraftDirty()) {
          var np = state.hwDraft.photos.length;
          var memo = !!String(state.hwDraft.memo || '').trim();
          var what = (np && memo) ? ('고른 사진 ' + np + '장과 메모가 사라져요. 나갈까요?')
            : (np ? ('고른 사진 ' + np + '장이 사라져요. 나갈까요?') : '쓰던 메모가 사라져요. 나갈까요?');
          navPush(); /* 다음 뒤로가기에도 다시 물어보도록 */
          state.modal = 'confirm';
          state.confirm = {
            kind: 'hw-leave', repush: true, title: '작성 중인 숙제가 있어요', text: what,
            okText: '나가기', cancelText: '계속 작성',
            run: function () {
              state.hwId = null; state.hwDraft = { photos: [], memo: '' };
              renderStudent(); window.scrollTo(0, 0);
            }
          };
          renderModal();
          return;
        }
        state.hwId = null; state.hwDraft = { photos: [], memo: '' };
        renderStudent(); window.scrollTo(0, 0); return;
      }
      if (state.examId) { stopTimer(); state.examSession = null; state.examId = null; state.examStage = null; state.onlyWrong = false; renderStudent(); window.scrollTo(0, 0); return; }
      if (state.lessonId) { stopLessonEngine(true); state.lessonId = null; state.lessonPlaying = false; state.lessonStartAt = 0; state.resumeChoice = null; renderStudent(); window.scrollTo(0, 0); return; }
    }
  }
  window.addEventListener('popstate', function () {
    if (navIgnorePop) { navIgnorePop = false; return; }
    navDepth = Math.max(0, navDepth - 1);
    closeTopLayerFromBack();
  });

  /* ---------- v2.7: 강의 배속 기억 (localStorage) ---------- */
  var SPEED_KEY = 'hyeonju-lms-lesson-speed';
  function savedLessonSpeed() {
    try {
      var r = parseFloat(localStorage.getItem(SPEED_KEY));
      return SPEEDS.indexOf(r) >= 0 ? r : 1;
    } catch (e) { return 1; }
  }
  function saveLessonSpeed(r) {
    try { localStorage.setItem(SPEED_KEY, String(r)); } catch (e) {}
  }

  /* ============================================================
     상태
     ============================================================ */
  var state = {
    screen: 'login',
    classes: [],
    cls: null,
    student: null,
    studentData: null,
    studentTab: 'today',
    hwId: null,
    examId: null,
    lessonId: null,
    lessonPlaying: false,
    lessonSpeed: savedLessonSpeed(),
    lessonStartAt: 0,        /* v2.6: 이어 보기/처음부터 시작 위치(초) */
    resumeChoice: null,      /* v2.6: null(안내 표시) | 'resume' | 'start' */
    examStage: null,
    examSession: null,
    examStarting: false,   /* v3.0: 시험 시작 서버 요청 중복 방지 */
    onlyWrong: false,
    hwDraft: { photos: [], memo: '' },
    hwBusy: false,
    filter: 'all',
    loginName: '',
    loginMid4: '',         /* v4.2: 학부모님 휴대폰 가운데 4자리 — 학생 로그인 1차 기준 */
    loginLast4: '',        /* v4.2: 동명이인+가운데 4자리 충돌 시 2차 확인 — 학부모님 휴대폰 뒷 4자리 */
    loginNeedLast4: false, /* v4.2: 뒷 4자리 확인칸 표시 여부 */
    tKeep: false,          /* v3.0: 선생님 로그인 '이 기기에서 로그인 유지' 체크박스 */
    tError: '',
    tEmail: '',
    teacherClasses: [],
    teacherClassId: null,
    teacherData: null,
    grade: null,
    annot: null,          /* v2.7: 사진 위 직접 채점 캔버스 { subId, fileIdx, fileId, src, pageNo, items, tool, color } */
    lightbox: null,
    modal: null,
    newItem: null,
    examEdit: null,      /* v3.1: 선생님 시험 문항 미리보기·수정 { examId, title, dueAt, durationMin, isPublished, mode:'view'|'edit', questions, error, saving } */
    studentEdit: null,   /* v3.2: 선생님 학생 추가·수정 폼 { mode:'new'|'edit', id, name, parentPhone, parentPhone2, studentPhone, error, saving } */
    report: null,        /* v3.3: 선생님 학생 리포트 모달 { studentId } — 숙제 목록 + 시험 점수 추이 */
    teacherTab: 'manage',   /* v3.4: 선생님 반 상세 탭 — 'manage'(수업 현황) | 'attendance'(출석부) | v3.10: 'homework'(숙제 체크) */
    attDate: null,          /* v3.4: 출석부에서 고른 날짜 'YYYY-MM-DD' (없으면 오늘) */
    attView: 'day',         /* v3.4: 출석부 보기 — 'day'(오늘 체크) | 'table'(전체 표) */
    hwCheckHwId: null,      /* v3.10: 숙제 체크에서 고른 숙제 id (없으면 가장 최근 숙제) */
    hwCheckFilter: 'all',   /* v3.10: 숙제 체크 필터 — 'all' | 'online' | 'offline' | 'missing' */
    hwcSmsMenu: null,       /* v3.10: 숙제 문자 종류 선택 모달 { homeworkId } */
    attReason: null,        /* v3.4: 출석 사유 입력 모달 { studentId, date, text } */
    attSmsMenu: null,       /* v3.5: 출결문자 종류 선택 모달 { date } — 등원 안내 | 등원 확인 */
    attSms: null,           /* v3.4/3.5: 출결문자 확인 모달 / v3.6: 숙제·시험 단체 문자 확인 모달도 이 상태를 함께 씀 { date, kind, title, className, kicker, leadHtml, students:[{id,name,phones,msg,href}], phones, count, href, msg } */
    teacherHwFilter: {},    /* v3.6: 숙제 패널 상태 필터 { [assignmentId]: 'all'|'sub'|'not' } */
    teacherExamFilter: {},  /* v3.6: 시험 패널 상태 필터 { [examId]: 'all'|'att'|'not' } */
    teacherSmsMenu: null,   /* v3.6: 숙제·시험 단체 문자 종류 선택 모달 { kind:'hw'|'exam', id } */
    teacherCombo: null,     /* v3.7: 합본 문자 모달 { filter:'all'|'done'|'todo', msg:string } */
    examExtraBusy: null,    /* v3.8.1: 시험 추가 자료 PDF 올리는 중 { examId, name } */
    classMatBusy: null,     /* v3.9: 강좌 추가자료·시험대비 자료함 PDF 올리는 중 { kind, name } */
    autoSms: null,          /* v3.8: 솔라피 자동 발송 확인/결과 모달 { source, phase:'loading'|'preview'|'sending'|'result'|'error', demo, groups, dry, previews, error, result } */
    confirm: null,
    rosterBusy: false,
    smsTarget: 'parent',
    selectedStudentIds: new Set(),   /* v2.4: 학생 명단 복수 선택(단체 문자) — 반을 바꾸면 clear() */
    teacherAcademy: 'A',
    studyView: null,        /* 인라인 학습실 뷰어: { kind, url, title } */
    studyScrollY: 0
  };

  /* ============================================================
     시작
     ============================================================ */
  async function boot() {
    try { await LMS.ready(); } catch (e) { console.error(e); }
    try { history.replaceState({ lms: 0 }, ''); } catch (e) {}
    checkConnection(); /* 연결 배지를 실제 상태로 */
    try { state.classes = await LMS.getClasses(); } catch (e) { state.classes = []; }

    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) {}
    if (saved && saved.studentId && saved.classId) {
      /* v2.7: 저장된 세션의 반(class_id)을 서버에서 다시 확인 — 반이 바뀐 학생은 새 반으로 자동 이동 */
      var fresh = null;
      if (LMS.refreshStudentSession) {
        try {
          fresh = await LMS.refreshStudentSession(saved.studentId);
        } catch (e) {
          if (e && (e.code === 'WITHDRAWN' || e.code === 'NOT_FOUND')) {
            /* 퇴원·삭제된 학생 — 저장된 세션을 지우고 로그인 화면으로 */
            try { localStorage.removeItem(SESSION_KEY); } catch (err) {}
            clearSavedExamSession();
            saved = null;
          } else {
            noteNetworkError(e);
          }
        }
      }
      if (saved) {
        var useClassId = fresh ? fresh.classId : saved.classId;
        var cls = (fresh && fresh.cls) || state.classes.filter(function (c) { return c.id === useClassId; })[0];
        if (cls) {
          state.student = { id: saved.studentId, classId: useClassId, name: (fresh && fresh.name) || saved.name };
          state.cls = cls;
          if (useClassId !== saved.classId || (fresh && fresh.name && fresh.name !== saved.name)) {
            try {
              localStorage.setItem(SESSION_KEY, JSON.stringify({ studentId: state.student.id, classId: useClassId, name: state.student.name }));
            } catch (err) {}
          }
          try {
            state.studentData = await LMS.getStudentOverview(cls.id, saved.studentId);
            if (state.studentData.unlockedUnit != null) cls.unlockedUnit = state.studentData.unlockedUnit;
            state.screen = 'student';
            resumeSavedExam(); /* 새로고침 전에 풀던 시험(답안·타이머)을 그대로 이어서 */
            render();
            window.scrollTo(0, 0);
            return;
          } catch (e) { noteNetworkError(e); /* 로그인 화면으로 */ }
        }
      }
    }
    if (LMS.isTeacherAuthed()) {
      try { await enterTeacher(); return; } catch (e) { /* 로그인 화면으로 */ }
    }
    renderLogin();
  }

  function teacherClassesInAcademy(ac) {
    return state.teacherClasses.filter(function (c) { return (c.academy || 'A') === ac; });
  }

  async function enterTeacher() {
    state.selectedStudentIds.clear(); /* v2.4: 선생님 화면 진입 시 선택 초기화 */
    state.teacherClasses = await LMS.getClasses();
    if (!state.teacherClasses.length) {
      state.teacherData = null;
      state.screen = 'teacher';
      render();
      return;
    }
    if (!teacherClassesInAcademy(state.teacherAcademy).length) state.teacherAcademy = teacherClassesInAcademy('A').length ? 'A' : 'B';
    var list = teacherClassesInAcademy(state.teacherAcademy);
    var has = list.some(function (c) { return c.id === state.teacherClassId; });
    if (!has) state.teacherClassId = (list[0] || state.teacherClasses[0]).id;
    state.teacherData = await LMS.getTeacherClass(state.teacherClassId);
    state.screen = 'teacher';
    render();
  }

  function render() {
    if (state.screen === 'login') return renderLogin();
    if (state.screen === 'teacher-login') return renderTeacherLogin();
    if (state.screen === 'student') return renderStudent();
    if (state.screen === 'teacher') return renderTeacher();
  }

  /* ============================================================
     로그인 화면
     ============================================================ */
  /* v4.2: 동명이인 + 학부모님 번호 가운데 4자리까지 같은 충돌(AMBIGUOUS) — 학부모님 번호 뒷 4자리 2차 확인 문구 */
  var LOGIN_AMBIGUOUS_MSG = '같은 이름·가운데 4자리 학생이 있어요. 학부모님 휴대폰 뒷 4자리를 한 번 더 입력해 주세요.';
  var LOGIN_BTN_LAST = '뒷 4자리로 확인';

  function resetLastStep() {
    state.loginNeedLast4 = false;
    state.loginLast4 = '';
    var w = document.getElementById('login-last4-wrap');
    if (w && w.parentNode) w.parentNode.removeChild(w);
    var btn = document.getElementById('login-btn');
    if (btn) btn.textContent = '입장하기';
  }

  function renderLogin() {
    var demoHint = LMS.mode === 'demo'
      ? '<div class="login-demo" id="login-demo">' +
          '<b>체험용 예시 · 학부모님 번호 가운데 4자리</b>' +
          '<span>김민준 · <b>0001</b> (010-<b>0001</b>-0001)</span>' +
          '<span>이서연 · <b>1002</b> (010-<b>1002</b>-0002)</span>' +
        '</div>'
      : '';
    /* v4.2: 이름+학부모님 번호 가운데 4자리가 같은 학생이 2명 이상일 때만 나타나는 뒷 4자리 확인 칸 */
    var lastBlock = state.loginNeedLast4
      ? '<div class="mid-verify" id="login-last4-wrap">' +
          '<p class="mid-lead" id="login-last4-msg">' + LOGIN_AMBIGUOUS_MSG + '</p>' +
          '<label class="field-label" for="login-last4">학부모님 휴대폰 뒷 4자리</label>' +
          '<input id="login-last4" class="input phone4-input" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="4" placeholder="숫자 4자리" aria-describedby="login-error" value="' + esc(state.loginLast4) + '">' +
          '<p class="hint">예: 010-1234-<b>5678</b> 이면 뒷자리 <b>5678</b> 을 입력해 주세요.</p>' +
        '</div>'
      : '';
    var cardBody =
      '<h2 class="card-title">학생 입장</h2>' +
      '<p class="login-lead">이름과 <b>학부모님 휴대폰 가운데 4자리</b>를 입력하면 내 반이 바로 열려요.</p>' +
      '<div class="field"><label class="field-label" for="login-name">이름</label>' +
        '<input id="login-name" class="input" type="text" autocomplete="name" placeholder="예: 김민준" aria-describedby="login-error" value="' + esc(state.loginName) + '"></div>' +
      '<div class="field"><label class="field-label" for="login-mid4">학부모님 휴대폰 가운데 4자리</label>' +
        '<input id="login-mid4" class="input phone4-input" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="4" placeholder="숫자 4자리" aria-describedby="login-error" value="' + esc(state.loginMid4) + '"></div>' +
      '<p class="hint">예: 010-<b>1234</b>-5678 이면 가운데 <b>1234</b> 를 입력해 주세요.</p>' +
      '<p class="hint">친구·본인 번호 대신 학부모님 번호로 안전하게 확인해요.</p>' +
      '<p class="hint">이름과 학부모님 번호는 본인 확인 용도로만 사용해요.</p>' +
      demoHint +
      lastBlock +
      '<p class="form-error" id="login-error" role="alert" aria-live="assertive"></p>' +
      '<button class="btn primary wide" id="login-btn" data-action="student-login">' + (state.loginNeedLast4 ? LOGIN_BTN_LAST : '입장하기') + '</button>';
    app.innerHTML =
      '<div class="login-wrap">' +
        '<header class="brand-hero">' +
          '<div class="logo">' + logoMark() + '</div>' +
          '<p class="brand-kicker">노현주 선생님 자료실</p>' +
          '<h1>과제 &amp; 시험</h1>' +
          '<p class="brand-sub">숙제 사진 제출부터 온라인 시험 자동 채점까지, 한 곳에서</p>' +
          modePillHtml() +
        '</header>' +
        '<main class="login-card card">' + cardBody + '</main>' +
        '<div class="teacher-entry"><span>선생님이신가요?</span><button class="btn ghost small" data-action="goto-teacher-login">선생님 관리자 화면 →</button></div>' +
        '<footer class="site-foot">노현주 선생님 · 물리·화학' + (LMS.mode === 'demo' ? ' · <button class="link-btn" data-action="reset-demo">데모 데이터 초기화</button>' : '') + '</footer>' +
      '</div>';
  }

  function renderTeacherLogin() {
    var isSupa = LMS.mode === 'supabase';
    var emailBlock = isSupa
      ? '<label class="field-label" for="teacher-email">이메일</label>' +
        '<input id="teacher-email" class="input" type="email" inputmode="email" autocomplete="username" placeholder="선생님 계정 이메일" aria-describedby="t-error" value="' + esc(state.tEmail || '') + '">' +
        '<div class="field-gap"></div>'
      : '';
    app.innerHTML =
      '<div class="login-wrap">' +
        '<header class="brand-hero compact">' +
          '<div class="logo">' + logoMark() + '</div>' +
          '<p class="brand-kicker">노현주 선생님 자료실</p>' +
          '<h1>과제 &amp; 시험</h1>' +
          modePillHtml() +
        '</header>' +
        '<main class="login-card card">' +
          '<div class="lock-badge">' + ICON.lock + '</div>' +
          '<h2 class="card-title center">선생님 관리자 화면</h2>' +
          '<p class="hint center">' + (isSupa ? '선생님 계정으로만 들어갈 수 있어요.' : '데모 비밀번호는 <b>teacher</b> 예요.') + '</p>' +
          '<div class="field-gap"></div>' +
          emailBlock +
          '<label class="field-label" for="teacher-pw">비밀번호</label>' +
          '<input id="teacher-pw" class="input" type="password" autocomplete="current-password" placeholder="비밀번호를 입력하세요" aria-describedby="t-error">' +
          '<label class="keep-login" for="teacher-keep"><input type="checkbox" id="teacher-keep"' + (state.tKeep ? ' checked' : '') + '><span>이 기기에서 로그인 유지</span></label>' +
          '<p class="hint keep-note">체크하면 브라우저를 껐다 켜도 선생님 화면이 유지돼요. 공용 기기에서는 체크하지 마세요.</p>' +
          '<p class="form-error" id="t-error" role="alert" aria-live="assertive">' + esc(state.tError || '') + '</p>' +
          '<button class="btn primary wide" data-action="teacher-login">들어가기</button>' +
          '<button class="back-link center" data-action="goto-login">← 학생 화면으로</button>' +
        '</main>' +
      '</div>';
  }

  async function doStudentLogin() {
    var nameEl = document.getElementById('login-name');
    var midEl = document.getElementById('login-mid4');
    var lastEl = document.getElementById('login-last4');
    var name = (nameEl ? nameEl.value : state.loginName || '').trim();
    var mid = String(midEl ? midEl.value : state.loginMid4 || '').replace(/[^0-9]/g, '');
    var needLast = !!state.loginNeedLast4;
    var last = needLast ? String(lastEl ? lastEl.value : state.loginLast4 || '').replace(/[^0-9]/g, '') : '';
    if (!name) { setText('#login-error', '이름을 입력해 주세요.'); if (nameEl) { nameEl.setAttribute('aria-invalid', 'true'); nameEl.focus(); } return; }
    if (mid.length !== 4) { setText('#login-error', '학부모님 휴대폰 가운데 4자리 숫자를 입력해 주세요.'); if (midEl) { midEl.setAttribute('aria-invalid', 'true'); midEl.focus(); } return; }
    if (needLast && last.length !== 4) { setText('#login-error', '학부모님 휴대폰 뒷 4자리 숫자를 입력해 주세요.'); if (lastEl) { lastEl.setAttribute('aria-invalid', 'true'); lastEl.focus(); } return; }
    state.loginName = name; state.loginMid4 = mid; state.loginLast4 = last;
    var btn = document.getElementById('login-btn');
    if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }
    try {
      var st = await LMS.studentLoginByParent4(name, mid, needLast ? last : null);
      state.cls = st.cls || state.classes.filter(function (c) { return c.id === st.classId; })[0] || null;
      state.student = { id: st.id, classId: st.classId, name: st.name };
      state.studentData = await LMS.getStudentOverview(st.classId, st.id);
      if (state.cls && state.studentData.unlockedUnit != null) state.cls.unlockedUnit = state.studentData.unlockedUnit;
      state.studentTab = 'today';
      state.hwId = null; state.examId = null; state.examStage = null; state.examSession = null; state.filter = 'all'; state.onlyWrong = false;
      state.lessonId = null; state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
      state.hwDraft = { photos: [], memo: '' };
      state.hwBusy = false;
      state.loginName = ''; state.loginMid4 = ''; state.loginLast4 = ''; state.loginNeedLast4 = false;
      netState.checked = true; netState.ok = true;
      try { localStorage.setItem(SESSION_KEY, JSON.stringify({ studentId: st.id, classId: st.classId, name: st.name })); } catch (e) {}
      state.screen = 'student';
      resumeSavedExam(); /* 새로고침·탭 전환 전에 풀던 시험이 있으면 그 자리에서 이어 풉니다 */
      renderStudent();
      window.scrollTo(0, 0);
    } catch (err) {
      if (btn) { btn.disabled = false; btn.textContent = state.loginNeedLast4 ? LOGIN_BTN_LAST : '입장하기'; }
      noteNetworkError(err);
      if (err && err.code === 'AMBIGUOUS' && !state.loginNeedLast4) {
        /* v4.2: 같은 이름·가운데 4자리 학생이 2명 이상 → 그 자리에서 학부모님 번호 뒷 4자리 2차 확인 칸 표시 */
        state.loginNeedLast4 = true;
        state.loginLast4 = '';
        renderLogin();
        var lel = document.getElementById('login-last4');
        if (lel) lel.focus();
        return;
      }
      setText('#login-error', err.message || '입장에 실패했어요.');
      try { if (nameEl) nameEl.setAttribute('aria-invalid', 'true'); if (midEl) midEl.setAttribute('aria-invalid', 'true'); } catch (e) {}
      if (state.loginNeedLast4) {
        var lel2 = document.getElementById('login-last4');
        if (lel2) lel2.focus();
      }
    }
  }

  async function doTeacherLogin() {
    var pwEl = document.getElementById('teacher-pw');
    var emailEl = document.getElementById('teacher-email');
    var pw = pwEl ? pwEl.value : '';
    var email = emailEl ? String(emailEl.value || '').trim() : '';
    var errEl = document.getElementById('t-error');
    if (errEl) errEl.textContent = '';
    if (LMS.mode === 'supabase' && !email) { if (errEl) errEl.textContent = '이메일을 입력해 주세요.'; if (emailEl) emailEl.focus(); return; }
    if (!pw) { if (errEl) errEl.textContent = '비밀번호를 입력해 주세요.'; if (pwEl) pwEl.focus(); return; }
    state.tEmail = email;
    try {
      await LMS.teacherLogin(email, pw, !!state.tKeep); /* 데모는 email='' · supabase 는 이메일+비번+유지 여부 */
      state.tError = '';
      netState.checked = true; netState.ok = true;
      await enterTeacher();
      window.scrollTo(0, 0);
    } catch (err) {
      noteNetworkError(err);
      if (errEl) errEl.textContent = err.message || '로그인에 실패했어요.';
      else { state.tError = err.message || ''; renderTeacherLogin(); }
    }
  }

  /* ============================================================
     학생 화면
     ============================================================ */
  function renderStudent() {
    var cls = state.cls, st = state.student;
    var body = '', navTab = state.studentTab;

    if (state.hwId) { body = renderHwDetail(); navTab = 'homework'; }
    else if (state.examId) { body = renderExamArea(); navTab = 'exams'; }
    else if (state.lessonId) { body = renderLessonDetail(); navTab = 'lessons'; }
    else if (state.studentTab === 'today') body = renderToday();
    else if (state.studentTab === 'lessons') body = renderLessonList();
    else if (state.studentTab === 'homework') body = renderHwList();
    else if (state.studentTab === 'exams') body = renderExamList();
    else if (state.studentTab === 'overview') body = renderOverview();
    else if (state.studentTab === 'study') body = renderStudy();
    else body = renderResults();

    var taking = state.examStage === 'taking' && !!state.examSession;
    /* 학습실 인라인 뷰어는 화면 전체를 쓰는 전용 모드 — 하단 탭·푸터를 숨겨 가림·이중 스크롤을 없답니다 */
    var studyViewer = !taking && !state.hwId && !state.examId && !state.lessonId && state.studentTab === 'study' && !!state.studyView;
    var tabs = [
      ['today', '오늘', ICON.home],
      ['lessons', '강의·자료', ICON.video],
      ['homework', '숙제', ICON.book],
      ['exams', '시험', ICON.quiz],
      ['overview', '모두보기', ICON.more],
      ['results', '내 결과', ICON.chart],
      ['study', '학습실', ICON.flask]
    ];

    app.innerHTML =
      '<header class="app-header">' +
        '<div class="header-inner">' +
          '<div class="brand"><span class="brand-mark">' + logoMark() + '</span><span class="brand-text"><b>노현주 선생님 자료실</b><small>과제 &amp; 시험</small></span></div>' +
          '<div class="who">' +
            '<span class="book-badge book-' + cls.textbook + '">' + esc(BOOK[cls.textbook].name) + '</span>' +
            '<span class="who-name">' + esc(st.name) + '</span>' +
            (taking ? '' : '<button class="icon-btn" data-action="student-logout" aria-label="나가기" title="나가기">' + ICON.logout + '</button>') +
          '</div>' +
        '</div>' +
      '</header>' +
      '<main class="student-main ' + (taking ? 'is-exam' : '') + (studyViewer ? ' is-study-viewer' : '') + (!taking && !studyViewer && state.studentTab === 'overview' && !state.hwId && !state.examId && !state.lessonId ? ' is-wide' : '') + '">' + body + '</main>' +
      (taking || studyViewer ? '' :
        '<nav class="bottom-nav" aria-label="학생 메뉴">' +
          tabs.map(function (t) {
            return '<button class="nav-item ' + (navTab === t[0] ? 'on' : '') + '" data-action="student-tab" data-tab="' + t[0] + '">' + t[2] + '<span>' + t[1] + '</span></button>';
          }).join('') +
        '</nav>') +
      (studyViewer ? '' : '<footer class="site-foot student-foot">노현주 선생님 · 물리·화학</footer>');
    if (studyViewer) hookStudyViewer();
    else if (!state.hwId && !state.examId && !state.lessonId && state.studentTab === 'study' && !state.studyView) probeStudyCards();
    paintAllOverlays(app); /* v2.7: 사진 위 채점 오버레이 */
  }

  /* ---------- 오늘 할 일 ---------- */
  function renderToday() {
    var cls = state.cls, st = state.student, d = state.studentData;
    var items = [];
    d.assignments.forEach(function (a) {
      items.push({
        kind: 'homework', id: a.id, required: a.required, title: a.title, dueAt: a.dueAt,
        done: !!a.submission, graded: a.submission && a.submission.status === 'graded'
      });
    });
    d.exams.forEach(function (e) {
      items.push({
        kind: 'exam', id: e.id, required: true, title: e.title, dueAt: e.dueAt,
        done: !!e.attempt, graded: !!e.attempt,
        meta: e.questions.length + '문항 · ' + e.durationMin + '분'
      });
    });
    items.sort(function (x, y) {
      if (x.done !== y.done) return x.done ? 1 : -1;
      return new Date(x.dueAt) - new Date(y.dueAt);
    });

    var hwTotal = d.assignments.length;
    var hwDone = d.assignments.filter(function (a) { return !!a.submission; }).length;
    var exTotal = d.exams.length;
    var exDone = d.exams.filter(function (e) { return !!e.attempt; }).length;
    var gradedCount = d.assignments.filter(function (a) { return a.submission && a.submission.status === 'graded'; }).length;
    var publishedLessons = (d.lessons || []).filter(isPublished);
    var latestLesson = publishedLessons.length ? publishedLessons[publishedLessons.length - 1] : null;

    return '' +
      '<section class="hero-card book-' + cls.textbook + '">' +
        '<div class="hero-row"><span class="book-badge book-' + cls.textbook + '">' + esc(BOOK[cls.textbook].name) + '</span><span class="hero-class">' + esc(cls.name) + (cls.schedule ? ' · ' + esc(cls.schedule) : '') + '</span></div>' +
        '<h2>' + esc(st.name) + ' 학생,<br> 오늘 할 일을 확인해요</h2>' +
        '<p class="hero-date">' + fmtToday() + '</p>' +
        '<div class="hero-stats">' +
          '<div><b>' + (hwTotal ? hwDone + '<small>/' + hwTotal + '</small>' : '0<small>개</small>') + '</b><span>숙제 완료</span></div>' +
          '<div><b>' + (exTotal ? exDone + '<small>/' + exTotal + '</small>' : '0<small>개</small>') + '</b><span>시험 응시</span></div>' +
          '<div><b>' + gradedCount + '</b><span>채점 완료</span></div>' +
        '</div>' +
      '</section>' +
      '<section class="sec-head"><h3 class="sec-title">오늘 할 일</h3><span class="sec-count">' + items.length + '개</span></section>' +
      (items.length
        ? '<div class="todo-list">' + items.map(renderTodoItem).join('') + '</div>'
        : emptyBox('아직 이번 주 숙제·시험이 없어요.<br>선생님이 숙제나 시험을 올리면 여기에 보여요.')) +
      (latestLesson
        ? '<section class="sec-head"><h3 class="sec-title">최근 강의</h3><button class="link-btn" data-action="student-tab" data-tab="lessons">전체 보기 →</button></section>' + '<div id="today-lesson-slot">' + renderLessonCard(latestLesson) + '</div>'
        : '');
  }

  function renderTodoItem(it) {
    var due = dueLabel(it.dueAt);
    var badge = it.done
      ? (it.kind === 'exam' ? '<span class="badge done">응시 완료</span>' : (it.graded ? '<span class="badge done">채점 완료</span>' : '<span class="badge submitted">제출 완료</span>'))
      : '<span class="badge todo">미완료</span>';
    var reqTag = it.kind === 'homework'
      ? (it.required ? '<span class="tag req">[필수]</span>' : '<span class="tag opt">[선택]</span>')
      : '<span class="tag req">[필수]</span>';
    var kindTag = it.kind === 'homework' ? '<span class="tag kind-hw">숙제</span>' : '<span class="tag kind-ex">온라인 시험</span>';
    return '<button class="todo-item ' + (it.done ? 'is-done' : '') + '" data-action="open-todo" data-kind="' + it.kind + '" data-id="' + it.id + '">' +
      '<span class="todo-check ' + (it.done ? 'on' : '') + '">' + (it.done ? '✓' : '') + '</span>' +
      '<span class="todo-main">' +
        '<span class="todo-tags">' + reqTag + kindTag + '</span>' +
        '<strong class="todo-title">' + esc(it.title) + '</strong>' +
        '<span class="todo-due">' + (it.meta ? esc(it.meta) + ' · ' : '') + '마감 ' + fmtDate(it.dueAt) + ' <span class="due-chip ' + due.cls + '">' + due.text + '</span></span>' +
      '</span>' +
      badge +
    '</button>';
  }

  /* ---------- 숙제 목록 · 상세 ---------- */
  function renderHwList() {
    var d = state.studentData, cls = state.cls;
    var list = d.assignments.slice();
    if (state.filter === 'required') list = list.filter(function (a) { return a.required; });
    if (state.filter === 'todo') list = list.filter(function (a) { return !a.submission; });
    var chips = [['all', '전체'], ['required', '필수'], ['todo', '미완료']];
    return '' +
      '<div class="page-head"><h2 class="page-title">숙제</h2><p class="page-sub">' + esc(cls.name) + ' · 숙제 ' + d.assignments.length + '개</p></div>' +
      '<div class="filter-row">' + chips.map(function (c) {
        return '<button class="fchip ' + (state.filter === c[0] ? 'on' : '') + '" data-action="hw-filter" data-filter="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      (list.length ? '<div class="card-list">' + list.map(renderHwCard).join('') + '</div>' : emptyBox('해당하는 숙제가 없어요.'));
  }

  function renderHwCard(a) {
    var sub = a.submission, due = dueLabel(a.dueAt);
    var badge = !sub ? '<span class="badge todo">미제출</span>' : (sub.status === 'graded' ? '<span class="badge done">채점 완료</span>' : '<span class="badge submitted">제출 완료</span>');
    var total = sub && sub.status === 'graded' ? LMS.totalScore(sub) : null;
    return '<button class="hw-card card" data-action="open-hw" data-id="' + a.id + '">' +
      '<div class="hw-card-top">' +
        '<span class="tag ' + (a.required ? 'req' : 'opt') + '">' + (a.required ? '[필수]' : '[선택]') + '</span>' + badge +
      '</div>' +
      '<h3>' + esc(a.title) + '</h3>' +
      '<p class="hw-card-due">마감 ' + fmtDate(a.dueAt) + ' <span class="due-chip ' + due.cls + '">' + due.text + '</span></p>' +
      '<div class="hw-card-foot">' +
        (total !== null
          ? '<span class="score-inline"><b>' + total + '</b>점 <small>제출 ' + sub.scoreSubmit + ' · 완성도 ' + sub.scoreCompletion + ' · 정답률 ' + sub.scoreAccuracy + '</small></span>'
          : (sub ? '<span class="muted">사진 ' + sub.files.length + '장 · 채점을 기다리는 중</span>' : '<span class="muted">사진으로 제출해요</span>')) +
        '<span class="go">' + (sub ? '보기' : '제출하기') + ' →</span>' +
      '</div>' +
    '</button>';
  }

  function renderHwDetail() {
    var d = state.studentData;
    var a = d.assignments.filter(function (x) { return x.id === state.hwId; })[0];
    if (!a) { state.hwId = null; return renderHwList(); }
    var sub = a.submission, due = dueLabel(a.dueAt);
    var head =
      '<div class="detail-head">' +
        '<button class="back-link" data-action="back-hw">← 숙제 목록</button>' +
        '<div class="tag-row">' +
          '<span class="tag ' + (a.required ? 'req' : 'opt') + '">' + (a.required ? '[필수]' : '[선택]') + '</span>' +
          '<span class="book-badge book-' + state.cls.textbook + '">' + esc(BOOK[state.cls.textbook].name) + '</span>' +
          (!sub ? '<span class="badge todo">미제출</span>' : (sub.status === 'graded' ? '<span class="badge done">채점 완료</span>' : '<span class="badge submitted">제출 완료</span>')) +
        '</div>' +
        '<h2 class="detail-title">' + esc(a.title) + '</h2>' +
        '<p class="detail-meta">마감 ' + fmtDate(a.dueAt) + ' <span class="due-chip ' + due.cls + '">' + due.text + '</span></p>' +
      '</div>';

    if (sub && sub.status === 'graded') return head + renderGradedBlock(a, sub);

    if (sub) {
      return head +
        '<div class="done-banner"><span class="done-ico">✓</span><div><b>제출 완료!</b><p>' + fmtDate(sub.submittedAt) + ' · 사진 ' + sub.files.length + '장' + (sub.onTime ? '' : ' · 지각 제출') + '</p></div></div>' +
        (sub.memo ? '<div class="memo-card"><span>선생님께 남긴 메모</span><p>' + esc(sub.memo) + '</p></div>' : '') +
        '<h3 class="sec-title">제출한 사진 <small>사진을 누르면 크게 볼 수 있어요</small></h3>' +
        '<div class="photo-grid">' + sub.files.map(function (f, i) {
          return '<figure class="photo-tile"><button class="photo-btn" data-action="open-lightbox" data-src="' + esc(f.src) + '"><img src="' + esc(f.src) + '" alt="제출한 사진 ' + (i + 1) + '"></button><figcaption>' + (i + 1) + '쪽</figcaption></figure>';
        }).join('') + '</div>' +
        '<p class="hint center">제출 후에는 수정하거나 다시 낼 수 없어요. 선생님 채점이 끝나면 맞음 <b>O</b> · 틀림 <b>/</b> 표시와 점수, 코멘트가 여기에 보여요.</p>';
    }

    var photos = state.hwDraft.photos;
    return head +
      '<div class="card desc-card"><p class="field-label">숙제 안내</p><p class="desc-text">' + fmt(a.description || '안내문이 없어요.') + '</p></div>' +
      '<div class="card upload-card">' +
        '<div class="upload-head"><h3>사진으로 제출하기</h3><span class="counter">' + photos.length + ' / 30장</span></div>' +
        '<label class="upload-drop ' + (photos.length ? 'has' : '') + '">' +
          '<input type="file" id="hw-file" accept="image/*" multiple hidden>' +
          '<span class="up-icon">' + ICON.camera + '</span>' +
          '<b>' + (photos.length ? '사진 더 고르기' : '공책 사진 고르기') + '</b>' +
          '<small>카메라 촬영 또는 앨범에서 여러 장 선택 · 최대 30장</small>' +
        '</label>' +
        (photos.length
          ? '<div class="photo-grid preview">' + photos.map(function (p, i) {
              return '<figure class="photo-tile"><button type="button" class="photo-btn" data-action="open-lightbox" data-src="' + esc(p) + '" aria-label="선택한 사진 ' + (i + 1) + ' 크게 보기"><img src="' + esc(p) + '" alt="선택한 사진 ' + (i + 1) + '"></button><button class="rm" data-action="rm-photo" data-idx="' + i + '" aria-label="사진 ' + (i + 1) + ' 빼기">' + ICON.x + '</button><figcaption>사진 ' + (i + 1) + '</figcaption></figure>';
            }).join('') + '</div>'
          : '') +
        '<label class="field-label" for="hw-memo">선생님께 메모 <small>(선택)</small></label>' +
        '<textarea id="hw-memo" class="textarea" rows="3" placeholder="예: 3번 문제가 조금 헷갈려요.">' + esc(state.hwDraft.memo) + '</textarea>' +
        '<p class="form-error" id="hw-error"></p>' +
        '<button class="btn primary wide" data-action="submit-hw" ' + (photos.length && !state.hwBusy ? '' : 'disabled') + '>' +
          (state.hwBusy ? '제출 중…' : (photos.length ? '사진 ' + photos.length + '장 제출하기' : '사진을 먼저 골라 주세요')) +
        '</button>' +
      '</div>';
  }

  function bdRow(label, val, max) {
    var v = Number(val) || 0;
    var pct = max ? Math.max(0, Math.min(100, Math.round(v / max * 100))) : 0;
    return '<div class="bd-row"><span>' + label + '</span><div class="bd-track"><i style="width:' + pct + '%"></i></div><b>' + v + '<small>/' + max + '</small></b></div>';
  }

  function renderGradedBlock(a, sub) {
    var total = LMS.totalScore(sub);
    return '' +
      '<div class="card score-card">' +
        '<div class="score-left">' +
          '<div class="marks-row">' + (sub.marks || []).map(function (m) { return markSpan(m, 'lg'); }).join('') + '</div>' +
          '<div class="total-num"><b>' + total + '</b><span>/ 100점</span></div>' +
        '</div>' +
        '<div class="breakdown">' +
          bdRow('제출', sub.scoreSubmit, 75) + bdRow('완성도', sub.scoreCompletion, 15) + bdRow('정답률', sub.scoreAccuracy, 10) +
        '</div>' +
      '</div>' +
      (sub.comment
        ? '<div class="comment-card"><span class="avatar">선</span><div><span class="comment-who">선생님 한 줄 코멘트</span><p>' + esc(sub.comment) + '</p></div></div>'
        : '<p class="hint">선생님이 코멘트를 남기지 않았어요.</p>') +
      '<h3 class="sec-title">제출한 사진 <small>사진을 누르면 크게 볼 수 있어요</small></h3>' +
      '<div class="photo-grid">' + sub.files.map(function (f, i) {
        var m = (sub.marks || [])[i];
        var akey = registerAnnots(f.annotations); /* v2.7: 선생님이 사진 위에 직접 찍은 O·/·펜 표시 */
        var imgHtml = akey
          ? '<span class="annot-wrap"><img src="' + esc(f.src) + '" alt="제출한 사진 ' + (i + 1) + '"><svg class="annot-svg" data-ann-key="' + akey + '" aria-hidden="true"></svg></span>'
          : '<img src="' + esc(f.src) + '" alt="제출한 사진 ' + (i + 1) + '">';
        return '<figure class="photo-tile"><button class="photo-btn" data-action="open-lightbox" data-src="' + esc(f.src) + '"' + (akey ? ' data-ann="' + akey + '"' : '') + ' aria-label="제출한 사진 ' + (i + 1) + ' 크게 보기' + (akey ? ' (채점 표시 포함)' : '') + '">' + imgHtml + '</button><figcaption>' + (m ? markSpan(m, 'sm') + ' ' : '') + (i + 1) + '쪽' + (akey ? ' <span class="annot-chip" title="사진에 직접 채점한 표시">✎</span>' : '') + '</figcaption></figure>';
      }).join('') + '</div>' +
      '<p class="hint center">제출 ' + fmtDate(sub.submittedAt) + (sub.gradedAt ? ' · 채점 ' + fmtDate(sub.gradedAt) : '') + '</p>';
  }

  /* ---------- v3.8.1: 시험 추가 자료 (PDF) — 선생님 올리기·삭제 / 학생 다운로드 ---------- */
  var EXAM_EXTRA_MAX_BYTES = 20 * 1024 * 1024;
  function examExtraOf(e) { return (e && Array.isArray(e.extraMaterials)) ? e.extraMaterials : []; }
  function examExtraSupported(e) { return !(e && e.extraSupported === false); }
  function fmtFileSize(n) {
    n = Number(n) || 0;
    if (n <= 0) return '';
    if (n < 1024) return n + 'B';
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + 'KB';
    return (n / (1024 * 1024)).toFixed(1) + 'MB';
  }
  function examExtraLabel(m) {
    return m.name + (m.size ? ' · ' + fmtFileSize(m.size) : '');
  }
  function examExtraDlLink(m) {
    var label = '📄 ' + examExtraLabel(m);
    if (!m.url) {
      return '<span class="btn tiny exam-extra-dl-btn is-off" data-path="' + esc(m.path) + '" title="다운로드 링크를 잠시 만들 수 없어요">' + esc(label) + '</span>';
    }
    return '<a class="btn tiny primary exam-extra-dl-btn" data-action="exam-extra-download" data-path="' + esc(m.path) + '" href="' + esc(m.url) + '" target="_blank" rel="noopener" download="' + esc(m.name) + '">' + esc(label) + '</a>';
  }
  function examExtraDlBlock(e, idPrefix) {
    var list = examExtraOf(e);
    if (!list.length) return '';
    return '<div class="exam-extra-dl" id="' + esc(idPrefix) + esc(e.id) + '" data-exam-dl="' + esc(e.id) + '">' +
      '<span class="exam-extra-dl-title">📥 추가 자료 다운로드</span>' +
      '<div class="exam-extra-dl-list">' + list.map(examExtraDlLink).join('') + '</div>' +
    '</div>';
  }
  function renderExamExtraStudent(e) {
    var list = examExtraOf(e);
    if (!list.length) return '';
    return '<section class="exam-extra-card card" id="exam-extra-intro-' + esc(e.id) + '">' +
      '<div class="exam-extra-dl">' +
        '<span class="exam-extra-dl-title">📥 추가 자료 다운로드</span>' +
        '<div class="exam-extra-dl-list">' + list.map(examExtraDlLink).join('') + '</div>' +
      '</div>' +
      '<p class="exam-extra-card-note">선생님이 올려 주신 추가 자료예요. 필요할 때 언제든 다시 받아 가세요.</p>' +
    '</section>';
  }
  function renderExamExtraTeacher(e) {
    var list = examExtraOf(e);
    var ok = examExtraSupported(e);
    var busy = state.examExtraBusy && state.examExtraBusy.examId === e.id;
    var items = list.map(function (m) {
      return '<li class="exam-extra-item" data-path="' + esc(m.path) + '">' +
        '<span class="exam-extra-ico" aria-hidden="true">📄</span>' +
        '<span class="exam-extra-name">' + esc(m.name) + '</span>' +
        '<span class="exam-extra-size">' + esc(fmtFileSize(m.size)) + '</span>' +
        '<button type="button" class="btn tiny ghost exam-extra-del" data-action="exam-extra-delete" data-id="' + esc(e.id) + '" data-path="' + esc(m.path) + '" aria-label="' + esc(m.name + ' 삭제') + '">삭제</button>' +
      '</li>';
    }).join('');
    var addHtml;
    if (!ok) {
      addHtml = '<span class="exam-extra-off" id="exam-extra-off-' + esc(e.id) + '">저장소 준비 중</span>';
    } else if (busy) {
      addHtml = '<span class="btn tiny primary exam-extra-upload is-busy" id="exam-extra-busy-' + esc(e.id) + '">올리는 중…</span>';
    } else {
      addHtml = '<label class="btn tiny primary exam-extra-upload" for="exam-extra-file-' + esc(e.id) + '" id="exam-extra-upload-' + esc(e.id) + '">PDF 올리기</label>' +
        '<input type="file" id="exam-extra-file-' + esc(e.id) + '" class="exam-extra-input" data-exam-id="' + esc(e.id) + '" accept="application/pdf,.pdf" multiple hidden>';
    }
    return '<div class="exam-extra" id="exam-extra-' + esc(e.id) + '" data-exam-extra="' + esc(e.id) + '">' +
      '<div class="exam-extra-head">' +
        '<span class="exam-extra-title">📎 추가 자료</span>' +
        '<span class="exam-extra-sub">PDF · 최대 20MB · 학생 [시험] 탭에 보여요</span>' +
        addHtml +
      '</div>' +
      (list.length
        ? '<ul class="exam-extra-list" id="exam-extra-list-' + esc(e.id) + '">' + items + '</ul>'
        : '<p class="exam-extra-empty" id="exam-extra-empty-' + esc(e.id) + '">아직 추가 자료가 없어요. PDF를 올리면 학생 시험 카드에 다운로드 버튼이 생겨요.</p>') +
      (ok ? '' : '<p class="exam-extra-note" id="exam-extra-note-' + esc(e.id) + '">추가 자료 저장소가 아직 연결되지 않았어요. 설정이 끝나면 PDF 올리기를 쓸 수 있어요.</p>') +
    '</div>';
  }
  async function uploadExamExtraFiles(examId, files) {
    var d = state.teacherData;
    if (!d || !files || !files.length) return;
    var e = (d.exams || []).filter(function (x) { return x.id === examId; })[0];
    if (!e) return;
    if (!examExtraSupported(e)) { toast('추가 자료 저장소가 아직 연결되지 않았어요'); return; }
    var list = examExtraOf(e).slice();
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
      if (!isPdf) { toast('PDF 파일만 올릴 수 있어요 (' + (f.name || '파일') + ')'); continue; }
      if (f.size > EXAM_EXTRA_MAX_BYTES) { toast('PDF는 20MB 이하만 올릴 수 있어요 (' + f.name + ')'); continue; }
      if (!f.size) { toast('빈 파일은 올릴 수 없어요 (' + f.name + ')'); continue; }
      state.examExtraBusy = { examId: examId, name: f.name };
      rerender(renderTeacher);
      try {
        var res = await LMS.uploadExamMaterial({ classId: d['class'].id, examId: examId, name: f.name, size: f.size, blob: f, existing: list });
        list = (res && res.extraMaterials) ? res.extraMaterials : list;
        e.extraMaterials = list;
        e.extraSupported = true;
        state.examExtraBusy = null;
        rerender(renderTeacher);
        toast('추가 자료 「' + f.name + '」를 올렸어요');
      } catch (err) {
        state.examExtraBusy = null;
        rerender(renderTeacher);
        toast((err && err.message) || '추가 자료를 올리지 못했어요');
      }
    }
  }
  async function doDeleteExamExtra(examId, path) {
    var d = state.teacherData;
    if (!d) return;
    var e = (d.exams || []).filter(function (x) { return x.id === examId; })[0];
    if (!e) return;
    var list = examExtraOf(e);
    try {
      var res = await LMS.deleteExamMaterial({ examId: examId, path: path, existing: list });
      e.extraMaterials = (res && res.extraMaterials) ? res.extraMaterials : list.filter(function (m) { return m.path !== path; });
      rerender(renderTeacher);
      toast('추가 자료를 삭제했어요');
    } catch (err) {
      toast((err && err.message) || '추가 자료를 삭제하지 못했어요');
    }
  }

  /* ---------- v3.9: 강좌 추가자료 · 시험대비 자료함 (강의/자료 탭) ---------- */
  function classMatsOf(kind) {
    var d = state.studentData || {};
    return (d.classMaterials || []).filter(function (m) { return (m.kind || 'extra') === kind; });
  }
  function classMatDlLink(m) {
    var label = '📄 ' + examExtraLabel(m);
    if (!m.url) {
      return '<span class="btn tiny exam-extra-dl-btn is-off" data-path="' + esc(m.path) + '" title="다운로드 링크를 잠시 만들 수 없어요">' + esc(label) + '</span>';
    }
    return '<a class="btn tiny primary exam-extra-dl-btn" data-action="class-mat-download" data-path="' + esc(m.path) + '" href="' + esc(m.url) + '" target="_blank" rel="noopener" download="' + esc(m.name) + '">' + esc(label) + '</a>';
  }
  function classMatRow(m) {
    return '<div class="classmat-item" data-id="' + esc(m.id) + '">' +
      '<span class="classmat-ico" aria-hidden="true">📄</span>' +
      '<div class="classmat-main"><b>' + esc(m.name) + '</b><small>' + (m.unit ? esc(m.unit) + ' · ' : '') + 'PDF' + (m.size ? ' · ' + fmtFileSize(m.size) : '') + '</small></div>' +
      classMatDlLink(m) +
    '</div>';
  }
  function renderClassMatsStudent() {
    var extra = classMatsOf('extra'), prep = classMatsOf('prep');
    var extraHtml = '<section class="classmat-card card book-' + state.cls.textbook + '" id="class-extra-materials" aria-label="강좌 추가자료">' +
      '<div class="classmat-head"><span class="classmat-head-ico" aria-hidden="true">📚</span><div class="classmat-head-text"><h3>강좌 추가자료</h3><p>수업 전후 가볍게 복습하는 카드형 핵심 요약 &amp; 연습</p></div><span class="classmat-count">' + extra.length + '</span></div>' +
      (extra.length
        ? '<div class="classmat-list">' + extra.map(classMatRow).join('') + '</div>'
        : '<p class="classmat-empty">아직 등록된 강좌 추가자료가 없어요.</p>') +
    '</section>';
    var prepHtml = '<details class="prep-shelf card book-' + state.cls.textbook + '" id="exam-prep-shelf">' +
      '<summary class="prep-shelf-sum"><span class="prep-shelf-ico" aria-hidden="true">🗂</span><span class="prep-shelf-name">시험대비 자료함</span><span class="prep-shelf-count">' + prep.length + '개</span><span class="prep-shelf-arrow" aria-hidden="true">▾</span></summary>' +
      '<div class="prep-shelf-body">' +
        '<p class="prep-shelf-note">성취도평가·시험 대비 매칭 PDF 모음이에요. 인쇄해서 나눠 준 자료도 잃어버렸거나 결석했다면 여기서 언제든 다시 받아 가세요.</p>' +
        (prep.length
          ? '<div class="classmat-list">' + prep.map(classMatRow).join('') + '</div>'
          : '<p class="classmat-empty">아직 등록된 시험대비 자료가 없어요.</p>') +
      '</div>' +
    '</details>';
    return extraHtml + prepHtml;
  }

  /* ---------- 온라인 시험 ---------- */
  function renderExamList() {
    var d = state.studentData, cls = state.cls;
    return '' +
      '<div class="page-head"><h2 class="page-title">온라인 시험</h2><p class="page-sub">' + esc(cls.name) + ' · 시험 ' + d.exams.length + '개</p></div>' +
      (d.exams.length ? '<div class="card-list">' + d.exams.map(function (e) {
        var att = e.attempt, due = dueLabel(e.dueAt);
        /* v3.0: 이 기기에 저장된 답안이 있거나, 서버에 진행 중 세션이 있으면 '응시 중' (다른 기기에서 시작한 시험 포함) */
        var resuming = !att && (!!savedExamFor(e.id) || !!e.session);
        var cardHtml = '<button class="exam-card card" data-action="open-exam" data-id="' + e.id + '">' +
          '<div class="hw-card-top">' +
            '<span class="tag-row tight"><span class="tag kind-ex">온라인 시험</span>' + (e.paperUrl ? '<span class="tag paper">📎 시험지</span>' : '') + (examExtraOf(e).length ? '<span class="tag extra">📎 추가 자료</span>' : '') + '</span>' +
            (att ? '<span class="badge done">응시 완료</span>' : (resuming ? '<span class="badge submitted">응시 중</span>' : '<span class="badge todo">미응시</span>')) +
          '</div>' +
          '<h3>' + esc(e.title) + '</h3>' +
          '<p class="hw-card-due">' + e.questions.length + '문항 · ' + e.durationMin + '분 · 마감 ' + fmtDate(e.dueAt) + ' <span class="due-chip ' + due.cls + '">' + due.text + '</span></p>' +
          '<div class="hw-card-foot">' +
            (att
              ? '<span class="score-inline"><b>' + att.accuracy + '</b>점 <small>정답 ' + att.correctCount + '/' + att.totalCount + ' · 자동 채점</small></span><span class="go">결과 보기 →</span>'
              : '<span class="muted clamp1">' + esc(e.description || '') + '</span><span class="go">' + (resuming ? '이어서 풀기' : (due.cls === 'over' ? '마감' : '시험 보기')) + ' →</span>') +
          '</div>' +
        '</button>';
        var dl = examExtraDlBlock(e, 'exam-extra-dl-');
        return dl ? '<div class="exam-card-wrap" data-exam-wrap="' + esc(e.id) + '">' + cardHtml + dl + '</div>' : cardHtml;
      }).join('') + '</div>' : emptyBox('아직 등록된 시험이 없어요.'));
  }

  function renderExamArea() {
    var d = state.studentData;
    var e = d.exams.filter(function (x) { return x.id === state.examId; })[0];
    if (!e) { state.examId = null; state.examStage = null; return renderExamList(); }
    if (state.examStage === 'taking' && state.examSession) return renderExamTaking();
    if (state.examStage === 'result' && e.attempt) return renderExamResult(e, e.attempt);
    if (state.examStage === 'intro' && !e.attempt) return renderExamIntro(e);
    if (e.attempt) { state.examStage = 'result'; return renderExamResult(e, e.attempt); }
    state.examStage = 'intro';
    return renderExamIntro(e);
  }

  /* ---------- v2: 시험지 첨부 (PDF / 이미지) 미리보기 · 열기 ---------- */
  function renderExamPaper(e) {
    var url = e.paperUrl || '';
    if (!url) return '';
    var kind = e.paperKind || guessPaperKind(url);
    var isData = /^data:/i.test(url);
    var name = e.paperName || (kind === 'pdf' ? '시험지.pdf' : (kind === 'image' ? '시험지 이미지' : '시험지'));
    var html =
      '<section class="paper-card card" data-paper-kind="' + esc(kind) + '">' +
        '<div class="paper-head">' +
          '<span class="paper-ico">' + (kind === 'pdf' ? '📄' : '🖼️') + '</span>' +
          '<div class="paper-title"><b>첨부 시험지</b><small>' + esc(name) + '</small></div>' +
          '<div class="paper-actions">' +
            (kind === 'image' ? '<button type="button" class="btn tiny primary" data-action="open-lightbox" data-src="' + esc(url) + '">크게 보기 ↗</button>' : '') +
            (!isData
              ? '<a class="btn tiny primary" href="' + esc(url) + '" target="_blank" rel="noopener">' + (kind === 'pdf' ? 'PDF 열기 ↗' : '시험지 열기 ↗') + '</a>'
              : (kind === 'pdf' ? '<a class="btn tiny primary" href="' + esc(url) + '" download="' + esc(name) + '">PDF 내려받기 ↓</a>' : '')) +
          '</div>' +
        '</div>';
    if (kind === 'image') {
      html += '<button type="button" class="paper-thumb-btn" data-action="open-lightbox" data-src="' + esc(url) + '" aria-label="첨부 시험지 크게 보기"><img class="paper-thumb" src="' + esc(url) + '" alt="첨부 시험지 미리보기"></button>';
    } else if (kind === 'pdf') {
      html += '<div class="paper-frame-wrap"><iframe class="paper-frame" src="' + esc(url) + '" title="첨부 시험지 미리보기" loading="lazy"></iframe></div>';
    }
    html += '<p class="paper-note">시험지가 첨부되어 있어요. 시험을 시작하기 전에 한 번 읽어 보세요.</p>' +
    '</section>';
    return html;
  }

  function renderExamIntro(e) {
    var qs = e.questions, due = dueLabel(e.dueAt);
    var over = due.cls === 'over';
    var mc = qs.filter(function (q) { return q.kind === 'mc'; }).length;
    var short = qs.length - mc;
    return '' +
      '<div class="detail-head">' +
        '<button class="back-link" data-action="back-exams">← 시험 목록</button>' +
        '<div class="tag-row"><span class="tag kind-ex">온라인 시험</span>' + (e.paperUrl ? '<span class="tag paper">📎 시험지</span>' : '') + (examExtraOf(e).length ? '<span class="tag extra">📎 추가 자료</span>' : '') + '<span class="book-badge book-' + state.cls.textbook + '">' + esc(BOOK[state.cls.textbook].name) + '</span><span class="badge todo">미응시</span></div>' +
        '<h2 class="detail-title">' + esc(e.title) + '</h2>' +
        '<p class="detail-meta">' + esc(e.description || '') + '</p>' +
      '</div>' +
      renderExamPaper(e) +
      '<div class="card exam-info">' +
        '<div class="info-grid">' +
          '<div><span>문항</span><b>' + qs.length + '문항</b><small>객관식 ' + mc + ' · 단답형 ' + short + '</small></div>' +
          '<div><span>제한 시간</span><b>' + e.durationMin + '분</b><small>시간이 되면 자동 제출</small></div>' +
          '<div><span>채점</span><b>자동 채점</b><small>제출 즉시 · O 맞음 / 틀림</small></div>' +
          '<div><span>마감</span><b>' + fmtDate(e.dueAt) + '</b><small><span class="due-chip ' + due.cls + '">' + due.text + '</span></small></div>' +
        '</div>' +
        '<ul class="rules">' +
          '<li>한 번 제출하면 <b>다시 응시할 수 없어요.</b></li>' +
          '<li>남은 시간이 0이 되면 <b>자동으로 제출</b>돼요.</li>' +
          '<li>객관식은 보기 하나를 고르고, 단답형은 <b>숫자만</b> 입력해요.</li>' +
          '<li>계산은 모두 <b>g = 10 m/s²</b> 기준이에요.</li>' +
        '</ul>' +
        '<button class="btn primary wide big" data-action="start-exam" ' + (over ? 'disabled' : '') + '>' + (over ? '마감된 시험입니다' : '시험 시작하기 →') + '</button>' +
      '</div>' +
      renderExamExtraStudent(e);
  }

  /* v3.0: 서버 기준 시계 — 응시 세션을 서버에서 받을 때 server_now 와 기기 시계의 차이를 재 둡니다.
     기기 시계가 틀려 있어도 남은 시간 = 서버 expires_at - (지금 + offset) 로 서버 기준으로 계산. */
  function examNowMs(s) {
    return Date.now() + ((s && Number(s.clockOffsetMs)) || 0);
  }
  function examLeftSec() {
    var s = state.examSession;
    if (!s) return 0;
    return Math.max(0, Math.round((s.endsAt - examNowMs(s)) / 1000));
  }
  function applyExamTimerText() {
    var el = document.getElementById('exam-timer');
    if (!el || !state.examSession) return;
    var left = examLeftSec();
    var b = el.querySelector('b');
    if (b) b.textContent = mmss(left);
    el.classList.toggle('warn', left <= 60);
  }
  function stopTimer() {
    var s = state.examSession;
    if (s && s.timerId) { clearInterval(s.timerId); s.timerId = null; }
    if (s && s.syncTimer) { clearTimeout(s.syncTimer); s.syncTimer = null; }
  }
  function startTimer() {
    stopTimer();
    var s = state.examSession;
    if (!s) return;
    s.timerId = setInterval(function () {
      if (!state.examSession || state.examSession !== s) { clearInterval(s.timerId); return; }
      applyExamTimerText();
      if (s.dirty && !s.finished && !s.submitting && !s.syncing && !s.syncTimer) scheduleExamSync();
      if (examLeftSec() <= 0 && !s.finished) {
        s.finished = true;
        if (state.modal === 'confirm') { var repT = state.confirm && state.confirm.repush; state.modal = null; state.confirm = null; renderModal(); if (!repT) navBack(1); }
        submitExam(true);
      }
    }, 500);
  }

  /* ---------- 진행 중인 시험 저장 · 복구 (새로고침·탭 전환 뒤에도 답안·타이머 유지) ----------
     v3.0: 같은 내용을 서버(exam_sessions)에도 저장합니다.
       · 시작 시각(started_at)은 서버가 고정 → 다른 기기·시크릿 창·캐시 삭제 뒤에도 남은 시간이 이어져요.
       · 답안 초안(answers)과 보던 문항(index)도 서버에 함께 저장 → 기기를 바꿔도 이어서 풀 수 있어요.
       · 아래 함수 이름은 기기(localStorage) 저장을 뜻하고, 서버 동기화는 examSync* 함수들이 맡습니다. */
  var EXAM_SYNC_DEBOUNCE_MS = 700;   /* 답을 고친 뒤 서버로 보내기까지 잠깐 모았다가 */
  var EXAM_SYNC_PERIOD_MS = 12000;   /* 조용히 놓친 변경이 있어도 이 간격마다 한 번 */
  function answerIsBlank(v) {
    if (v === null || v === undefined) return true;
    var s = String(v).trim();
    return s === '' || s === '-';
  }
  function saveExamSession() {
    var s = state.examSession;
    if (!s || !state.student) return;
    try {
      localStorage.setItem(EXAM_SESSION_KEY, JSON.stringify({
        v: 1, studentId: state.student.id, examId: s.examId, examTitle: s.examTitle,
        answers: s.answers, index: s.index, startedAt: s.startedAt, endsAt: s.endsAt,
        clockOffsetMs: s.clockOffsetMs || 0, serverSynced: !!s.serverSynced
      }));
    } catch (e) {}
    s.dirty = true;
    if (s.finished || s.submitting) return;
    if (s.syncTimer) clearTimeout(s.syncTimer);
    s.syncTimer = setTimeout(function () { s.syncTimer = null; syncExamDraftToServer(); }, EXAM_SYNC_DEBOUNCE_MS);
  }
  function clearSavedExamSession() {
    try { localStorage.removeItem(EXAM_SESSION_KEY); } catch (e) {}
  }
  function readSavedExamSession() {
    try {
      var raw = localStorage.getItem(EXAM_SESSION_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || d.v !== 1 || !d.examId || !state.student || d.studentId !== state.student.id) return null;
      return d;
    } catch (e) { return null; }
  }
  function savedExamFor(examId) {
    var d = readSavedExamSession();
    return (d && d.examId === examId) ? d : null;
  }
  function examDraftPayload(s) {
    return s.questions.map(function (q, i) { return s.answers[i] == null ? '' : s.answers[i]; });
  }
  function examDraftKey(s) {
    return JSON.stringify(examDraftPayload(s)) + '#' + s.index;
  }
  function buildExamSession(e, saved, serverSess) {
    var n = e.questions.length;
    var answers = new Array(n).fill(null);
    /* 1) 서버에 저장된 초안(다른 기기에서 풀던 답안) 먼저 채우고
          — 서버는 답을 문자열로 보관하므로 객관식 보기 번호는 숫자로 되돌립니다 */
    if (serverSess && Array.isArray(serverSess.answers)) {
      for (var i = 0; i < n; i++) {
        var sv = serverSess.answers[i];
        if (sv === undefined || sv === null || sv === '') continue;
        var qq = e.questions[i];
        answers[i] = (qq && qq.kind === 'mc' && /^\d+$/.test(String(sv))) ? Number(sv) : sv;
      }
    }
    /* 2) 이 기기에 저장된 답안이 있으면 그대로 덮어씁니다 (이 기기에서 고친 답이 우선) */
    if (saved && Array.isArray(saved.answers)) {
      for (var j = 0; j < n; j++) {
        if (saved.answers[j] !== undefined && saved.answers[j] !== null) answers[j] = saved.answers[j];
      }
    }
    var now = Date.now();
    var startedAt = now, endsAt = now + e.durationMin * 60000, clockOffsetMs = 0, idx = 0;
    var fromServer = !!(serverSess && serverSess.startedAt && serverSess.expiresAt);
    if (fromServer) {
      /* 서버가 고정한 시작·종료 시각이 기준 (기기 시계와 무관) */
      startedAt = new Date(serverSess.startedAt).getTime();
      endsAt = new Date(serverSess.expiresAt).getTime();
      if (serverSess.serverNow) clockOffsetMs = new Date(serverSess.serverNow).getTime() - now;
      idx = (saved && saved.index != null) ? (parseInt(saved.index, 10) || 0) : (parseInt(serverSess.index, 10) || 0);
    } else if (saved) {
      startedAt = saved.startedAt || now;
      endsAt = saved.endsAt || (startedAt + e.durationMin * 60000);
      clockOffsetMs = Number(saved.clockOffsetMs) || 0;
      idx = parseInt(saved.index, 10) || 0;
    }
    var sess = {
      examId: e.id, examTitle: e.title, questions: e.questions,
      answers: answers,
      index: Math.max(0, Math.min(n - 1, idx)),
      startedAt: startedAt,
      endsAt: endsAt,
      clockOffsetMs: clockOffsetMs,
      serverSynced: fromServer,
      timerId: null, syncTimer: null, dirty: false, syncing: false, lastSyncedKey: null, lastSyncAt: 0,
      finished: false, submitting: false, restored: !!(saved || fromServer)
    };
    if (fromServer) sess.lastSyncedKey = examDraftKey(sess);
    return sess;
  }

  /* ---------- v3.0: 답안 초안을 서버(exam_sessions)로 조용히 동기화 ---------- */
  function examSyncErrorMessage(err) {
    return (err && err.message) || '';
  }
  async function syncExamDraftToServer() {
    var s = state.examSession;
    if (!s || !state.student || s.finished || s.submitting || s.syncing) return;
    var key = examDraftKey(s);
    if (key === s.lastSyncedKey) { s.dirty = false; return; }
    s.syncing = true;
    var sentAt = Date.now();
    try {
      var r = await LMS.saveExamSession({ examId: s.examId, studentId: state.student.id, answers: examDraftPayload(s), index: s.index });
      if (state.examSession !== s) return;
      if (r && (r.expiresAt || r.serverNow)) {
        /* 서버 시계로 종료 시각·시계 오차를 다시 맞춥니다 */
        if (r.expiresAt) s.endsAt = new Date(r.expiresAt).getTime();
        if (r.serverNow) s.clockOffsetMs = new Date(r.serverNow).getTime() - Date.now();
        applyExamTimerText();
      }
      s.lastSyncedKey = key; s.dirty = false; s.syncFailed = false; s.serverSynced = true; s.lastSyncAt = sentAt;
      if (r && r.status === 'expired') {
        /* 서버 기준으로 시간이 다 됐어요 → 자동 제출 */
        if (!s.finished) {
          s.finished = true;
          if (state.modal === 'confirm') { var repT = state.confirm && state.confirm.repush; state.modal = null; state.confirm = null; renderModal(); if (!repT) navBack(1); }
          submitExam(true);
        }
        return;
      }
    } catch (err) {
      if (state.examSession !== s) return;
      if (err && err.code === 'ALREADY_SUBMITTED') { handleAlreadySubmitted(s.examId); return; }
      if (err && err.code === 'NO_SESSION') {
        /* 서버 세션이 사라졌으면 같은 시험을 다시 시작(서버가 있으면 기존 시각 그대로 반환) */
        try { await LMS.startExamSession({ examId: s.examId, studentId: state.student.id }); } catch (e2) {}
        s.syncFailed = true;
        return;
      }
      s.syncFailed = true;   /* 네트워크 오류 등 — 학생 화면을 방해하지 않고 다음 기회에 다시 시도 */
      return;
    } finally {
      if (state.examSession === s) s.syncing = false;
    }
    /* 보내는 사이 답이 또 바뀌었으면 한 번 더 */
    if (state.examSession === s && s.dirty && examDraftKey(s) !== s.lastSyncedKey) scheduleExamSync();
  }
  function scheduleExamSync() {
    var s = state.examSession;
    if (!s || s.finished || s.submitting) return;
    if (s.syncTimer) return;
    var wait = (s.lastSyncAt && (Date.now() - s.lastSyncAt) < EXAM_SYNC_DEBOUNCE_MS) ? EXAM_SYNC_DEBOUNCE_MS : 30;
    if (s.dirty && s.lastSyncAt && (Date.now() - s.lastSyncAt) >= EXAM_SYNC_PERIOD_MS) wait = 0;
    s.syncTimer = setTimeout(function () { s.syncTimer = null; syncExamDraftToServer(); }, wait);
  }
  function flushExamSync() {
    var s = state.examSession;
    if (!s) return;
    if (s.syncTimer) { clearTimeout(s.syncTimer); s.syncTimer = null; }
    syncExamDraftToServer();
  }

  /* 이미 제출된 시험(다른 기기에서 제출 등) → 최신 결과로 결과 화면 */
  async function handleAlreadySubmitted(examId) {
    stopTimer();
    clearSavedExamSession();
    try { state.studentData = await LMS.getStudentOverview(state.cls.id, state.student.id); } catch (e) {}
    var done = state.studentData ? state.studentData.exams.filter(function (x) { return x.id === examId; })[0] : null;
    state.examSession = null;
    if (done && done.attempt) {
      state.examStage = 'result';
      renderStudent(); window.scrollTo(0, 0);
      toast('이미 제출한 시험이에요. 결과를 보여 드릴게요.');
    } else {
      state.examStage = 'intro';
      renderStudent(); window.scrollTo(0, 0);
    }
  }

  /* 응시 화면에 들어간 뒤 서버 세션과 맞추기 — 시작 시각·종료 시각은 서버가 기준, 다른 기기 답안은 합치기 */
  async function reconcileExamSessionWithServer(e) {
    var s = state.examSession;
    if (!s || s.examId !== e.id || !state.student) return;
    var ss = null;
    try {
      ss = await LMS.startExamSession({ examId: e.id, studentId: state.student.id });
    } catch (err) {
      if (state.examSession !== s) return;
      if (err && err.code === 'ALREADY_SUBMITTED') { handleAlreadySubmitted(e.id); return; }
      return;   /* 마감·네트워크 오류 — 이 기기에 저장된 세션으로 계속 (다음 동기화에서 다시 시도) */
    }
    if (state.examSession !== s) return;
    e.session = ss;
    if (ss && ss.startedAt && ss.expiresAt) {
      s.startedAt = new Date(ss.startedAt).getTime();
      s.endsAt = new Date(ss.expiresAt).getTime();
      s.clockOffsetMs = ss.serverNow ? (new Date(ss.serverNow).getTime() - Date.now()) : 0;
      s.serverSynced = true;
      saveExamSession();
      applyExamTimerText();
      if (state.examStage === 'taking') renderStudent();
    }
    /* 서버 초안에 이 기기에 없는 답이 있으면 합쳐요 (다른 기기에서 푼 답안) */
    if (ss && Array.isArray(ss.answers) && ss.answers.length) {
      var merged = false;
      for (var i = 0; i < s.questions.length; i++) {
        var sv = ss.answers[i];
        if (answerIsBlank(s.answers[i]) && sv !== undefined && sv !== null && !answerIsBlank(sv)) { s.answers[i] = sv; merged = true; }
      }
      if (merged) { saveExamSession(); if (state.examStage === 'taking') renderStudent(); }
    }
    if (ss && ss.status === 'expired' && !s.finished) {
      s.finished = true;
      if (state.modal === 'confirm') { var repT = state.confirm && state.confirm.repush; state.modal = null; state.confirm = null; renderModal(); if (!repT) navBack(1); }
      submitExam(true);
      return;
    }
    scheduleExamSync();
  }

  /* 저장된 시험이 있으면 (로그인 직후·새로고침 뒤) 시험 응시 화면으로 바로 이어 줍니다. */
  function resumeSavedExam() {
    var saved = readSavedExamSession();
    if (!saved || !state.studentData) return false;
    var e = state.studentData.exams.filter(function (x) { return x.id === saved.examId; })[0];
    if (!e || e.attempt) { clearSavedExamSession(); return false; }
    state.studentTab = 'exams';
    state.hwId = null; state.lessonId = null; state.studyView = null;
    state.examId = e.id;
    state.examStage = 'taking';
    state.examSession = buildExamSession(e, saved, e.session || null);
    startTimer();
    reconcileExamSessionWithServer(e);
    return true;
  }
  async function beginExam() {
    var e = state.studentData.exams.filter(function (x) { return x.id === state.examId; })[0];
    if (!e) return;
    if (dueLabel(e.dueAt).cls === 'over') { toast('마감된 시험입니다'); return; }
    if (state.examStarting) return;
    state.examStarting = true;
    var ss = null;
    try {
      /* v3.0: 시험 시작은 서버가 시작 시각을 고정합니다. 이미 시작한 시험이면 서버가 그 시각을 그대로 돌려줘요. */
      ss = await LMS.startExamSession({ examId: e.id, studentId: state.student.id });
    } catch (err) {
      state.examStarting = false;
      if (err && err.code === 'ALREADY_SUBMITTED') { handleAlreadySubmitted(e.id); return; }
      if (err && err.code === 'EXAM_CLOSED') { toast('마감된 시험입니다'); return; }
      noteNetworkError(err);
      toast((err && err.message) || '시험을 시작하지 못했어요. 다시 시도해 주세요.');
      return;
    }
    state.examStarting = false;
    if (state.screen !== 'student' || state.examId !== e.id) return;
    e.session = ss;
    var localSaved = savedExamFor(e.id);
    state.examSession = buildExamSession(e, localSaved, ss);
    state.examStage = 'taking';
    saveExamSession();
    renderStudent();
    window.scrollTo(0, 0);
    if (ss && ss.status === 'expired') {
      /* 서버 기준 제한 시간이 이미 지났어요 → 초안 그대로 자동 제출 안내 */
      state.examSession.finished = true;
      submitExam(true);
      return;
    }
    startTimer();
    scheduleExamSync();
  }
  /* 잠시 나가기 — 지금까지 답안은 저장되고, 타이머는 계속 흘러요. 시험 목록에서 '이어서 풀기'로 돌아옵니다. */
  function leaveExam() {
    if (!state.examSession) return;
    saveExamSession();
    flushExamSync();      /* 초안을 서버에도 바로 보내 두고 */
    stopTimer();
    state.examSession = null;
    state.examStage = null;
    state.examId = null;
    state.studentTab = 'exams';
    renderStudent();
    window.scrollTo(0, 0);
    toast('답안을 저장했어요. 시험 목록에서 이어서 풀 수 있어요.');
  }

  function renderExamTaking() {
    var s = state.examSession;
    var q = s.questions[s.index];
    var cur = s.answers[s.index];
    var last = s.index === s.questions.length - 1;
    var pct = Math.round((s.index + 1) / s.questions.length * 100);
    var left = examLeftSec();
    var curTxt = cur == null ? '' : String(cur);
    var neg = curTxt.trim().charAt(0) === '-';
    return '' +
      '<div class="exam-wrap">' +
        '<div class="exam-top card">' +
          '<div class="exam-title"><span class="book-badge book-' + state.cls.textbook + '">' + esc(BOOK[state.cls.textbook].name) + '</span><b>' + esc(s.examTitle) + '</b></div>' +
          '<div class="exam-top-side">' +
            '<div class="timer ' + (left <= 60 ? 'warn' : '') + '" id="exam-timer">' + ICON.clock + '<span>남은 시간</span><b>' + mmss(left) + '</b></div>' +
            '<button type="button" class="btn tiny ghost exam-leave-btn" data-action="leave-exam">잠시 나가기</button>' +
          '</div>' +
        '</div>' +
        '<div class="exam-progress"><div class="ep-bar"><i style="width:' + pct + '%"></i></div><span>문항 ' + (s.index + 1) + ' / ' + s.questions.length + '</span></div>' +
        '<div class="q-card card">' +
          '<div class="q-head"><span class="q-no">Q' + (s.index + 1) + '</span><span class="q-kind">' + (q.kind === 'mc' ? '객관식' : '단답형') + '</span></div>' +
          '<p class="q-prompt">' + fmt(q.prompt) + '</p>' +
          (q.kind === 'mc'
            ? '<div class="options">' + q.options.map(function (o, oi) {
                return '<button type="button" class="opt ' + (cur === oi ? 'on' : '') + '" data-action="pick-mc" data-idx="' + oi + '"><span class="opt-num">' + CIRCLED[oi] + '</span><span class="opt-text">' + fmt(o) + '</span></button>';
              }).join('') + '</div>'
            : '<div class="short-row">' +
                '<input id="short-ans" class="input short-input" type="text" inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="숫자만 입력하세요" value="' + esc(curTxt) + '">' +
                '<button type="button" class="sign-btn ' + (neg ? 'on' : '') + '" data-action="toggle-sign" aria-label="음수 부호 붙이기 (마이너스)" aria-pressed="' + (neg ? 'true' : 'false') + '">−</button>' +
              '</div>' +
              '<p class="hint">단위는 쓰지 말고 숫자만 입력해요. 음수는 오른쪽 <b>−</b> 버튼을 누르면 돼요. (예: 10, -2)</p>') +
        '</div>' +
        '<div class="exam-nav">' +
          '<div class="q-dots">' + s.questions.map(function (_, i) {
            var answered = !answerIsBlank(s.answers[i]);
            return '<button class="dot ' + (i === s.index ? 'cur ' : '') + (answered ? 'ans' : '') + '" data-action="goto-q" data-i="' + i + '" aria-label="' + (i + 1) + '번 문항' + (answered ? ' (답함)' : '') + '">' + (i + 1) + '</button>';
          }).join('') + '</div>' +
          '<div class="exam-nav-btns">' +
            '<button class="btn ghost" data-action="prev-q" ' + (s.index === 0 ? 'disabled' : '') + '>← 이전</button>' +
            (last
              ? '<button class="btn primary" data-action="finish-exam">제출하기</button>'
              : '<button class="btn primary" data-action="next-q">다음 →</button>') +
          '</div>' +
        '</div>' +
        '<p class="hint center">답안과 남은 시간은 자동으로 저장돼요. 새로고침해도 이어서 풀 수 있어요.</p>' +
      '</div>';
  }

  function answerText(q, val) {
    if (q.kind === 'mc') {
      var idx = Number(val);
      if (val === '' || val === null || isNaN(idx) || !q.options[idx]) return '답하지 않음';
      return CIRCLED[idx] + ' ' + fmt(q.options[idx]);
    }
    var t = String(val == null ? '' : val).trim();
    return t ? esc(t) : '답하지 않음';
  }
  function correctText(q) {
    if (q.kind === 'mc') {
      var idx = Number(q.answer);
      return CIRCLED[idx] + ' ' + fmt(q.options[idx]);
    }
    var list = Array.isArray(q.answer) ? q.answer : [q.answer];
    return list.map(function (a) { return esc(a); }).join(' 또는 ');
  }

  function renderExamResult(e, att) {
    var qs = e.questions;
    var detail = att.detail || [];
    var wrongCount = att.totalCount - att.correctCount;
    var score100 = att.accuracy;
    var cards = qs.map(function (q, i) {
      var d = detail[i] || { given: (att.answers || [])[i], correct: false };
      return { q: q, d: d, i: i };
    }).filter(function (x) { return !state.onlyWrong || !x.d.correct; });

    return '' +
      '<div class="detail-head">' +
        '<button class="back-link" data-action="back-exams">← 시험 목록</button>' +
        '<div class="tag-row"><span class="book-badge book-' + state.cls.textbook + '">' + esc(BOOK[state.cls.textbook].name) + '</span><span class="badge done">응시 완료</span><span class="tag kind-ex">자동 채점</span></div>' +
      '</div>' +
      '<section class="result-hero card book-' + state.cls.textbook + '">' +
        '<div class="ring" style="--p:' + score100 + '"><div class="ring-in"><b>' + score100 + '</b><small>점</small></div></div>' +
        '<h2>' + esc(e.title) + '</h2>' +
        '<p class="muted">' + (att.autoSubmitted ? '시간이 다 되어 자동 제출됐어요' : '제출 완료') + ' · ' + fmtDate(att.submittedAt) + '</p>' +
        '<div class="result-chips">' +
          '<span class="rchip ok"><i class="mark sm o">O</i> ' + att.correctCount + '개</span>' +
          '<span class="rchip no"><i class="mark sm s">/</i> ' + wrongCount + '개</span>' +
          '<span class="rchip">' + att.correctCount + ' / ' + att.totalCount + ' 정답</span>' +
        '</div>' +
        '<p class="result-note">자동 채점 결과예요. 틀린 문제는 해설을 보고 꼭 다시 풀어 보세요.</p>' +
      '</section>' +
      '<div class="filter-row">' +
        '<button class="fchip ' + (!state.onlyWrong ? 'on' : '') + '" data-action="res-filter" data-only="0">전체 ' + qs.length + '</button>' +
        '<button class="fchip ' + (state.onlyWrong ? 'on' : '') + '" data-action="res-filter" data-only="1">오답만 ' + wrongCount + '</button>' +
      '</div>' +
      (cards.length
        ? '<div class="result-list">' + cards.map(function (x) {
            var q = x.q, d = x.d, i = x.i;
            return '<article class="q-result card ' + (d.correct ? 'ok' : 'no') + '">' +
              '<div class="qr-head">' + markSpan(d.correct ? 'o' : '/', 'lg') +
                '<div class="qr-title"><b>문항 ' + (i + 1) + '</b><span class="q-kind">' + (q.kind === 'mc' ? '객관식' : '단답형') + '</span></div>' +
                '<span class="qr-verdict">' + (d.correct ? '정답' : '오답') + '</span>' +
              '</div>' +
              '<p class="q-prompt">' + fmt(q.prompt) + '</p>' +
              '<div class="qa-row"><span>내 답</span><b' + (d.correct ? '' : ' class="wrong"') + '>' + answerText(q, d.given) + '</b></div>' +
              (!d.correct ? '<div class="qa-row right"><span>정답</span><b>' + correctText(q) + '</b></div>' : '') +
              (q.explanation ? '<div class="explain"><span>해설</span><p>' + fmt(q.explanation) + '</p></div>' : '') +
            '</article>';
          }).join('') + '</div>'
        : emptyBox('오답이 없어요! 모두 정답이에요 🎉')) +
      '<div class="result-actions"><button class="btn ghost wide" data-action="back-exams">← 시험 목록으로</button></div>';
  }

  /* ---------- 강의 · 자료 ---------- */
  /* v3.3: 강의 목차 — PC(≥768px)는 표(회차 | 제목 | 시청내역 | 동영상 | 수업자료), 모바일은 압축 카드형 행 */
  function renderLessonList() {
    var d = state.studentData, cls = state.cls;
    var lessons = (d.lessons || []).slice().sort(function (a, b) { return new Date(a.publishAt) - new Date(b.publishAt); });
    var pub = lessons.filter(isPublished).length;
    return '' +
      '<div class="page-head"><h2 class="page-title">강의 · 자료</h2><p class="page-sub">' + esc(cls.name) + ' · 전체 ' + lessons.length + '회차 · 공개 ' + pub + '개</p></div>' +
      (lessons.length
        ? '<div class="lesson-table-wrap"><div class="lesson-table" role="table" aria-label="강의 목차">' +
            '<div class="lesson-thead" role="row">' +
              '<span class="lt-c lt-no" role="columnheader">회차</span>' +
              '<span class="lt-c lt-title" role="columnheader">제목</span>' +
              '<span class="lt-c lt-watch" role="columnheader">시청내역</span>' +
              '<span class="lt-c lt-video" role="columnheader">동영상</span>' +
              '<span class="lt-c lt-res" role="columnheader">수업자료</span>' +
            '</div>' +
            lessons.map(function (l, i) { return renderLessonRow(l, i + 1); }).join('') +
          '</div></div>'
        : emptyBox('아직 등록된 강의가 없어요. 선생님이 강의를 올리면 여기서 보여요.')) +
      '<p class="hint center">강의 영상은 일부 공개 YouTube로 올라와요. 공개일이 되면 자동으로 열려요.<br>시청내역은 <b>실제로 본 구간</b> 기준이에요 — 90% 이상 보면 자동으로 1회 완료!</p>' +
      renderClassMatsStudent();
  }

  /* v3.3: 강의 목차 한 줄 — 회차 · 제목 · 시청내역(진행 바 + % + 배지) · 동영상 · 수업자료 */
  function renderLessonRow(l, no) {
    var ok = isPublished(l);
    var dateTxt = fmtDate(l.publishAt);
    var allRes = ok ? (l.resources || []) : [];
    var resCount = (l.resources || []).length;
    var p = ok ? getProgress(l.id) : null;
    var f = ok ? formatWatchCount(p) : null;
    var pct = ok ? watchCoveragePct(p) : 0;
    var resCell = '<span class="lt-dash" aria-hidden="true">–</span>';
    if (allRes.length) {
      var linked = allRes.filter(function (r) { return !!r.url; })[0];
      var cnt = allRes.length > 1 ? '<b>' + allRes.length + '</b>' : '';
      if (linked) {
        resCell = '<a class="lt-ico-btn lt-res-btn" href="' + esc(linked.url) + '" target="_blank" rel="noopener" data-action="open-resource" data-id="' + esc(l.id) + '" aria-label="' + esc(l.title + ' 수업자료 열기 · ' + linked.title) + '" title="' + esc(linked.title + ' · 새 창에서 열기') + '">📎' + cnt + '</a>';
      } else {
        resCell = '<button type="button" class="lt-ico-btn lt-res-btn" data-action="open-lesson" data-id="' + esc(l.id) + '" aria-label="' + esc(l.title + ' 수업자료 보기') + '" title="' + esc(allRes[0].title + ' · 강의 상세에서 열기') + '">📎' + cnt + '</button>';
      }
    }
    var watchCell = ok
      ? '<span class="lt-bar-wrap"><span class="lt-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span><b class="lt-pct">' + pct + '%</b></span>' +
        (f ? progressBadgeHtml(p) : '')
      : '<span class="lt-dash">–</span>';
    return '<div class="lesson-card lesson-row ' + (ok ? '' : 'locked') + '" role="row" data-id="' + esc(l.id) + '" data-action="open-lesson">' +
      '<span class="lt-c lt-no" role="cell"><b>' + no + '</b><small>회차</small></span>' +
      '<span class="lt-c lt-title" role="cell">' +
        '<span class="lt-tags">' + (l.unit ? '<span class="tag unit">' + esc(l.unit) + '</span>' : '') + (ok ? '<span class="tag kind-lecture">강의</span>' : '<span class="tag neutral">공개 예정</span>') + '</span>' +
        '<strong class="lt-name">' + esc(l.title) + '</strong>' +
        '<small class="lt-meta">' + (ok ? '공개 ' + dateTxt : dateTxt + ' 공개 예정') + (resCount ? ' · 자료 ' + resCount + '개' : '') + '</small>' +
      '</span>' +
      '<span class="lt-c lt-watch" role="cell">' + watchCell + '</span>' +
      '<span class="lt-c lt-video" role="cell">' +
        '<button type="button" class="lt-ico-btn lt-vid-btn' + (ok ? '' : ' is-locked') + '" data-action="open-lesson" data-id="' + esc(l.id) + '" aria-label="' + esc(l.title + (ok ? ' 동영상 보기' : ' · 공개 예정')) + '" title="' + (ok ? '동영상 보기' : '공개 예정') + '">' + (ok ? '🎥' : '🔒') + '</button>' +
      '</span>' +
      '<span class="lt-c lt-res" role="cell">' + resCell + '</span>' +
    '</div>';
  }

  /* v3.5: 오늘 탭 「최근 강의」 — 시청 현황 요약
     강의·자료 목차에서 쓰는 헬퍼(formatWatchCount · watchCoveragePct · isRewatching · fmtRateVal · mmss)를 그대로 재사용 */
  function recentWatchMaxRate(p) {
    if (!p) return 0;
    var max = Number(p.maxPlaybackRate) || 1;
    var wall = Number(p.wallWatchedSec) || 0;
    var rw = Number(p.rateWeightedSec) || 0;
    if (wall > 0 && rw > 0) {
      var avg = rw / wall;
      if (isFinite(avg) && avg > max) max = avg;
    }
    return max > 1.02 ? max : 0;
  }
  function recentWatchInfo(p) {
    var count = p ? (Number(p.completedCount) || 0) : 0;
    var pos = p ? Math.max(0, Math.round(Number(p.lastPositionSec) || 0)) : 0;
    var dur = p ? (Number(p.durationSec) || 0) : 0;
    var pct = p ? watchCoveragePct(p) : 0;
    var maxRate = recentWatchMaxRate(p);
    var rateText = maxRate ? '최고 ' + fmtRateVal(maxRate) : '';
    if (!p || (count === 0 && pos === 0 && p.status !== 'watching')) {
      return { kind: 'none', chip: '미시청', chipCls: 'lp-rs-none', barCls: 'is-none', pctCls: 'pct-none', barPct: 0, pct: 0, rateText: '' };
    }
    if (count === 0) {
      return {
        kind: 'watching',
        chip: '시청 중 · ' + mmss(pos) + (dur > 0 ? ' (' + pct + '%)' : ''),
        chipCls: 'lp-rs-watch', barCls: 'is-watching', pctCls: 'pct-watch',
        barPct: pct, pct: pct, rateText: rateText
      };
    }
    /* 1회 이상 완료 (재시청 1회+0.5회 포함) — 진행 바 가득 채움(100%) + 실재생·풀타임/건너뜀·최고 배속 */
    if (!(dur > 0)) {
      return { kind: 'manual', chip: '수동 완료 · 재생 기록 없음', chipCls: 'lp-rs-manual', barCls: 'is-manual', pctCls: 'pct-manual', barPct: 100, pct: 100, rateText: rateText };
    }
    var full = !!(p.isFullWatch || pct >= FULL_WATCH_PCT);
    return {
      kind: isRewatching(p) ? 'rewatch' : 'done',
      chip: '실재생 ' + pct + '% · ' + (full ? '풀타임 ✓' : '건너뜀'),
      chipCls: full ? 'lp-rs-done' : 'lp-rs-skip',
      barCls: full ? 'is-done' : 'is-skip',
      pctCls: full ? 'pct-done' : 'pct-skip',
      barPct: 100, pct: 100, rateText: rateText
    };
  }
  function recentWatchHtml(p) {
    var w = recentWatchInfo(p);
    return '<span class="lp-recent" data-lp-recent="' + w.kind + '" aria-label="시청 현황">' +
      '<span class="lp-recent-top">' +
        '<span class="lp-recent-chip ' + w.chipCls + '" data-lp-recent-chip>' + esc(w.chip) + '</span>' +
        (w.rateText ? '<span class="lp-recent-rate" data-lp-recent-rate>' + esc(w.rateText) + '</span>' : '') +
      '</span>' +
      '<span class="lp-recent-bar-row">' +
        '<span class="lp-recent-bar ' + w.barCls + '" role="progressbar" aria-label="시청 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + w.barPct + '"><i style="width:' + w.barPct + '%"></i></span>' +
        '<b class="lp-recent-pct ' + w.pctCls + '">' + w.pct + '%</b>' +
      '</span>' +
    '</span>';
  }

  function renderLessonCard(l) {
    var ok = isPublished(l);
    var dateTxt = fmtDate(l.publishAt);
    var resCount = (l.resources || []).length;
    var p = ok ? getProgress(l.id) : null;
    return '<button class="lesson-card card is-recent ' + (ok ? '' : 'locked') + '" data-action="open-lesson" data-id="' + l.id + '">' +
      '<span class="lesson-thumb ' + (ok ? '' : 'locked') + '">' + (ok ? ICON.play : ICON.lock) + '</span>' +
      '<span class="lesson-main">' +
        '<span class="todo-tags">' + (l.unit ? '<span class="tag unit">' + esc(l.unit) + '</span>' : '') + (ok ? '<span class="tag kind-lecture">강의</span>' : '<span class="tag neutral">공개 예정</span>') + (p ? progressBadgeHtml(p) : '') + '</span>' +
        '<strong>' + esc(l.title) + '</strong>' +
        '<span class="lesson-meta">' + (ok ? '공개 ' + dateTxt : dateTxt + ' 공개 예정') + (resCount ? ' · 자료 ' + resCount + '개' : '') + '</span>' +
      '</span>' +
      (ok ? '<span class="go">보기 →</span>' : '<span class="badge todo">잠금</span>') +
      (ok ? recentWatchHtml(p) : '') +
    '</button>';
  }

  function renderLessonDetail() {
    var d = state.studentData;
    var l = (d.lessons || []).filter(function (x) { return x.id === state.lessonId; })[0];
    if (!l) { state.lessonId = null; return renderLessonList(); }
    var ok = isPublished(l);
    var vid = youtubeId(l.youtubeUrl);
    var spd = Number(state.lessonSpeed) || 1;
    var p = getProgress(l.id);
    var originQ = /^https?:/.test(location.protocol) ? '&origin=' + encodeURIComponent(location.origin) : '';
    var startQ = (state.lessonPlaying && Number(state.lessonStartAt) > 0) ? '&start=' + Math.floor(Number(state.lessonStartAt)) : '';
    var player;
    if (!ok) {
      player = '<div class="player-box locked"><span class="player-ico">' + ICON.lock + '</span><b>아직 공개 전인 강의예요</b><p>' + fmtDate(l.publishAt) + '에 열려요</p></div>';
    } else if (vid && state.lessonPlaying) {
      player = '<div class="player-box playing"><iframe id="lesson-player-frame" class="lesson-frame" src="https://www.youtube.com/embed/' + esc(vid) + '?rel=0&modestbranding=1&enablejsapi=1&playsinline=1' + startQ + originQ + '" title="' + esc(l.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>';
    } else if (vid) {
      player = '<button class="player-box playable" data-action="play-lesson"><span class="play-btn">' + ICON.play + '</span><b>' + esc(l.title) + '</b><small>일부 공개 YouTube 강의 · 눌러서 재생</small></button>';
    } else if (state.lessonPlaying) {
      var rt = lessonRt && lessonRt.lessonId === l.id ? lessonRt : null;
      var curPos = rt ? rt.position : 0;
      var curDur = rt && rt.duration > 0 ? rt.duration : DEMO_DURATION_SEC;
      var pct = Math.max(0, Math.min(100, curPos / curDur * 100));
      var playingNow = rt ? !!rt.demoPlaying : true;
      player = '<div class="player-box demo-playing" id="demo-player-box"><div class="demo-stage">' +
        '<span class="play-btn">' + ICON.play + '</span><b>' + esc(l.title) + '</b>' +
        '<small>일부 공개 YouTube 임베드 플레이어 · 데모</small>' +
        '<span class="demo-speed" id="demo-speed">재생 배속 <b>' + speedLabel(spd) + '</b> · 데모</span>' +
        '<div class="demo-progress" aria-hidden="true"><i id="demo-progress-bar" style="width:' + pct.toFixed(1) + '%"></i></div>' +
        '<span class="demo-time" id="demo-player-time">' + mmss(Math.floor(curPos)) + ' / ' + mmss(Math.round(curDur)) + '</span>' +
        '<button type="button" class="btn tiny demo-toggle-btn" id="demo-toggle-btn" data-action="demo-toggle-play">' + (playingNow ? '⏸ 일시정지' : '▶ 이어 보기') + '</button>' +
      '</div></div>';
    } else {
      player = '<button class="player-box playable demo" data-action="play-lesson"><span class="play-btn">' + ICON.play + '</span><b>' + esc(l.title) + '</b><small>일부 공개 YouTube 임베드 플레이어 · 데모</small><span class="demo-speed" id="demo-speed">재생 배속 <b>' + speedLabel(spd) + '</b> · 데모</span></button>';
    }

    var resources = l.resources || [];
    var resumeHtml = (ok && shouldOfferResume(p) && !state.resumeChoice) ? renderResumeBanner(p) : '';
    return '' +
      '<div class="detail-head">' +
        '<button class="back-link" data-action="back-lessons">← 강의 목록</button>' +
        '<div class="tag-row">' + (l.unit ? '<span class="tag unit">' + esc(l.unit) + '</span>' : '') + '<span class="tag kind-lecture">강의 · 자료</span>' + (ok ? '<span class="badge submitted">공개됨</span>' : '<span class="badge todo">공개 예정</span>') + '<span id="detail-lp-badge" class="lp-badge-slot">' + (ok ? progressBadgeHtml(p) : '') + '</span></div>' +
        '<h2 class="detail-title">' + esc(l.title) + '</h2>' +
        '<p class="detail-meta">공개 ' + fmtDate(l.publishAt) + '</p>' +
      '</div>' +
      resumeHtml +
      player +
      renderSpeedBar(ok, vid) +
      (ok ? renderWatchControl(l, ok, p) : '') +
      (l.description ? '<div class="card desc-card"><p class="field-label">강의 안내</p><p class="desc-text">' + fmt(l.description) + '</p></div>' : '') +
      '<h3 class="sec-title">단원 자료 받기 <span class="sec-count">' + resources.length + '</span></h3>' +
      (resources.length
        ? '<div class="res-list card">' + resources.map(function (r) {
            var has = !!r.url;
            var isLink = r.kind === 'link';
            return '<div class="res-item">' +
              '<span class="res-ico">' + (isLink ? '🔗' : '📄') + '</span>' +
              '<div class="res-main"><b>' + esc(r.title) + '</b><small>' + (has ? esc(shortUrl(r.url)) : '데모 자료 · 선생님이 링크를 등록하면 받을 수 있어요') + '</small></div>' +
              (has
                ? '<a class="btn tiny primary" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + (isLink ? '열기 ↗' : 'PDF 보기 ↗') + '</a>'
                : '<button class="btn tiny" data-action="demo-resource">PDF 보기 ↗</button>') +
            '</div>';
          }).join('') + '</div>'
        : emptyBox('이 강의에 연결된 자료가 아직 없어요.')) +
      '<p class="hint center">자료는 선생님이 등록한 단원 학습지 · 복습 PDF 링크예요.</p>';
  }

  /* v2.6: 이어보기 안내 (last_position_sec >= 15 · 완료 전/재시청 중) */
  function renderResumeBanner(p) {
    return '<section class="resume-banner card" id="resume-banner" aria-label="이어 보기">' +
      '<div class="resume-text"><span class="resume-ico">⏯️</span><p><b>지난번 ' + mmss(Math.round(Number(p.lastPositionSec) || 0)) + '까지 봤어요</b> · 이어 보시겠습니까?</p></div>' +
      '<div class="resume-actions">' +
        '<button type="button" class="btn tiny primary" data-action="resume-yes">이어 보기</button>' +
        '<button type="button" class="btn tiny ghost" data-action="resume-no">처음부터</button>' +
      '</div>' +
    '</section>';
  }

  /* v3.3: 시청률(%) — 실제로 본 구간(uniqueWatchedSec) ÷ 영상 길이 */
  function watchCoveragePct(p) {
    if (!p) return 0;
    var dur = Number(p.durationSec) || 0;
    if (!(dur > 0)) return 0;
    var u = Math.min(dur, Number(p.uniqueWatchedSec) || 0);
    return Math.max(0, Math.min(100, Math.round(u / dur * 100)));
  }
  function watchProgressText(pct, completed) {
    return (completed ? '자동 기록 완료 · ' : '자동 기록 중 · ') + pct + '% 시청';
  }
  function watchHintText(pct, completed) {
    if (completed) return '실제로 본 구간이 90%를 넘어 자동으로 완료 기록됐어요. 다시 끝까지 보면 시청 횟수가 늘어나요.';
    if (pct > 0) return '지금까지 실제로 본 구간이 ' + pct + '% 예요. 90% 이상 보면 자동으로 1회 완료로 기록돼요.';
    return '영상을 재생하면 실제로 본 구간이 자동으로 쌓여요. 90% 이상 보면 1회 완료로 기록돼요.';
  }

  /* v3.3: 수동 [✓ 시청 완료] 버튼 없음 — 실제 시청 구간(90% 이상)이 쌓이면 자동으로 1회 완료 */
  function renderWatchControl(l, ok, p) {
    if (!ok) return '';
    var f = formatWatchCount(p);
    var pct = watchCoveragePct(p);
    var completed = !!(p && (Number(p.completedCount) || 0) >= 1);
    return '<section class="watch-ctl card book-' + state.cls.textbook + '" id="watch-ctl" aria-label="시청 상태">' +
      '<div class="watch-ctl-row">' +
        '<div class="watch-ctl-state">' +
          '<span class="watch-ctl-label">내 시청 상태 <em class="watch-auto-chip">자동 기록</em></span>' +
          '<span class="watch-ctl-now" id="watch-ctl-now">' + (f ? esc(f.text) : '아직 안 봤어요') + '</span>' +
        '</div>' +
        '<span class="watch-pct" id="watch-progress-text">' + esc(watchProgressText(pct, completed)) + '</span>' +
      '</div>' +
      '<div class="watch-bar" id="watch-progress" role="progressbar" aria-label="실제 시청률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i id="watch-progress-bar" style="width:' + pct + '%"></i></div>' +
      '<p class="watch-ctl-hint" id="watch-ctl-hint">' + watchHintText(pct, completed) + '</p>' +
    '</section>';
  }

  /* ---------- v2: 강의 배속 (0.75x · 1x · 1.25x · 1.5x · 2x) ---------- */
  function renderSpeedBar(ok, vid) {
    if (!ok) return '';
    var spd = Number(state.lessonSpeed) || 1;
    return '<section class="speed-bar card book-' + state.cls.textbook + '" id="speed-bar" aria-label="강의 배속">' +
      '<div class="speed-head"><span class="speed-label">⚡ 강의 배속</span><span class="speed-now">지금 배속 <b id="speed-now">' + speedLabel(spd) + '</b></span></div>' +
      '<div class="speed-row" role="group" aria-label="배속 선택">' + SPEEDS.map(function (r) {
        var on = Math.abs(r - spd) < 1e-9;
        return '<button type="button" class="speed-btn ' + (on ? 'on' : '') + '" data-action="set-speed" data-rate="' + r + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + speedLabel(r) + '</button>';
      }).join('') + '</div>' +
      '<p class="speed-hint">유튜브 내장 ⚙️ 에서도 배속 조절 가능' + (vid ? '' : ' · 데모는 표시만 변경') + '</p>' +
    '</section>';
  }

  /* 버튼 선택 상태 · 표시 배속을 즉시 바꿉니다 (화면을 다시 그리지 않아 재생이 끊기지 않아요). */
  function applySpeedDom(rate) {
    var lbl = speedLabel(rate);
    var btns = app.querySelectorAll('.speed-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = Math.abs(parseFloat(btns[i].dataset.rate) - rate) < 1e-9;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var now = document.getElementById('speed-now');
    if (now) now.textContent = lbl;
    var demo = document.getElementById('demo-speed');
    if (demo) { var b = demo.querySelector('b'); if (b) b.textContent = lbl; }
  }

  /* YouTube IFrame Player API(enablejsapi=1) 에 postMessage 로 setPlaybackRate 명령을 보냅니다. */
  function postPlayerSpeed(rate) {
    var ifr = app.querySelector('.player-box.playing iframe');
    if (!ifr || !ifr.contentWindow) return;
    try {
      ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [Number(rate) || 1] }), '*');
    } catch (e) { /* 임베드가 아직 준비 전이면 다음 기회에 다시 보냅니다 */ }
  }

  function attachFrameSpeed() {
    var ifr = app.querySelector('.player-box.playing iframe');
    if (!ifr) return;
    var send = function () {
      setTimeout(function () { postPlayerSpeed(Number(state.lessonSpeed) || 1); }, 300);
      setTimeout(function () { postPlayerSpeed(Number(state.lessonSpeed) || 1); }, 1200);
    };
    ifr.addEventListener('load', send);
    send();
  }

  /* ============================================================
     v2.6 — 강의 재생 추적 엔진
     · YouTube IFrame Player API(enablejsapi=1 + YT.Player) 로 현재 시각·길이·배속을 읽고
       postMessage(infoDelivery) 를 보조로 쓴다.
     · 1초마다 영상 타임라인 구간([start,end] 초)을 샘플 → 10초 넘는 건너뛰기는 빈 구간을 채우지 않음
     · 10초마다 위치·구간·배속을 저장, 일시정지/화면 숨김/강의 이탈 시 즉시 저장
     · 데모 모드(YouTube URL 없음)는 가상 플레이어(10:00)로 같은 규칙을 그대로 재현
     ============================================================ */
  var lessonRt = null;
  var ytApiPromise = null;

  function addRangeLocal(rt, a, b) {
    a = Math.max(0, Math.floor(a)); b = Math.max(a, Math.ceil(b));
    if (b <= a) return;
    rt.ranges = mergeRangesApp((rt.ranges || []).concat([[a, b]]));
    /* v3.3: 이번 재생(세션)에서 실제로 본 구간 — 재시청 시 완료 횟수 판정에 사용 */
    if (!rt.sessionRanges) rt.sessionRanges = [];
    rt.sessionRanges = mergeRangesApp(rt.sessionRanges.concat([[a, b]]));
    var u = rangesLenApp(rt.ranges);
    if (rt.duration > 0 && u > rt.duration) u = Math.round(rt.duration);
    rt.unique = u;
  }
  function sampleTimeline(rt, t) {
    if (!rt || t == null || t < 0) return;
    var sec = Math.floor(t);
    if (rt.lastSampleSec == null) {
      rt.lastSampleSec = sec;
      addRangeLocal(rt, sec, sec + 1);
      return;
    }
    var prev = rt.lastSampleSec;
    var d = sec - prev;
    if (d < -2 || d > RANGE_MAX_GAP) {
      addRangeLocal(rt, sec, sec + 1);            /* 큰 건너뛰기·되감기: 빈 구간 채우지 않음 */
    } else if (d >= 0) {
      addRangeLocal(rt, Math.min(prev, sec), Math.max(prev, sec) + 1);
    } else {
      addRangeLocal(rt, sec, sec + 1);
    }
    rt.lastSampleSec = sec;
  }

  function loadYouTubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(function (resolve) {
      var done = false;
      var finish = function () { if (done) return; done = true; resolve((window.YT && window.YT.Player) ? window.YT : null); };
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === 'function') { try { prev(); } catch (e) {} }
        finish();
      };
      try {
        var s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        s.onerror = function () { finish(); };
        document.head.appendChild(s);
      } catch (e) { finish(); }
      setTimeout(finish, 6000);
    });
    return ytApiPromise;
  }

  function initYtPlayer(rt, YT) {
    if (!rt || rt.ytPlayer || rt.destroyed) return;
    var curIfr = document.getElementById('lesson-player-frame');
    if (!curIfr) return;
    try {
      rt.ytPlayer = new YT.Player(curIfr, {
        events: {
          onReady: function (ev) {
            try {
              var pl = ev.target;
              var rate = Number(state.lessonSpeed) || 1;
              if (pl.setPlaybackRate) pl.setPlaybackRate(rate);
              if (rt.startAt > 0 && pl.seekTo) pl.seekTo(rt.startAt, true);
              if (pl.playVideo) pl.playVideo();
            } catch (e) {}
          },
          onStateChange: function (ev) { applyYtState(rt, Number(ev.data)); }
        }
      });
    } catch (e) { rt.ytPlayer = null; }
  }

  function readYtTime(rt) {
    try {
      if (rt.ytPlayer && typeof rt.ytPlayer.getCurrentTime === 'function') {
        var t = Number(rt.ytPlayer.getCurrentTime());
        if (isFinite(t) && t >= 0) return t;
      }
    } catch (e) {}
    if (rt.ytInfo && typeof rt.ytInfo.currentTime === 'number' && isFinite(rt.ytInfo.currentTime)) return rt.ytInfo.currentTime;
    return null;
  }
  function readYtRate(rt) {
    try {
      if (rt.ytPlayer && typeof rt.ytPlayer.getPlaybackRate === 'function') {
        var r = Number(rt.ytPlayer.getPlaybackRate());
        if (isFinite(r) && r > 0) return r;
      }
    } catch (e) {}
    if (rt.ytInfo && rt.ytInfo.rate > 0) return rt.ytInfo.rate;
    return rt.lastRate || 1;
  }
  function sampleYtNow(rt) {
    if (!rt || rt.destroyed) return;
    var t = readYtTime(rt);
    if (t == null) return;
    if (rt.duration > 0 && t > rt.duration) t = rt.duration;
    rt.position = t;
    sampleTimeline(rt, Math.floor(t));
    var rate = readYtRate(rt);
    if (rate > 0) { rt.lastRate = rate; if (rate > rt.maxRate) rt.maxRate = rate; }
  }

  function applyYtState(rt, st) {
    if (!rt || rt.destroyed || !isFinite(st)) return;
    var prev = rt.ytState;
    rt.ytState = st;
    if (st === 1) {
      if (!rt.playing) rt.lastTickAt = Date.now();
      rt.playing = true;
    } else if (st === 0) {
      if (rt.playing) sampleYtNow(rt);
      rt.playing = false;
      onLessonEnded(rt);
    } else if (st === 2 || st === 3 || st === 5) {
      if (rt.playing) sampleYtNow(rt);
      rt.playing = false;
      if (prev === 1 && st === 2) periodicSave(true);
    }
  }
  function applyYtInfo(rt, info) {
    if (!rt || rt.destroyed || !info || typeof info !== 'object') return;
    if (typeof info.currentTime === 'number' && isFinite(info.currentTime)) rt.ytInfo.currentTime = info.currentTime;
    if (typeof info.duration === 'number' && info.duration > 0) {
      if (rt.duration <= 0) rt.duration = info.duration;
      rt.ytInfo.duration = info.duration;
    }
    if (typeof info.playbackRate === 'number' && info.playbackRate > 0) rt.ytInfo.rate = info.playbackRate;
    rt.ytInfo.at = Date.now();
    if (!rt.ytApiRequested) {
      /* 실제 YouTube 임베드가 응답한 경우에만 외부 IFrame API 스크립트를 불러 YT.Player 로 감싼다
         (스텁/차단된 환경에서는 외부 스크립트 요청 없음) */
      rt.ytApiRequested = true;
      loadYouTubeApi().then(function (YT) { if (YT && lessonRt === rt) initYtPlayer(rt, YT); });
    }
    if (typeof info.playerState === 'number') applyYtState(rt, info.playerState);
  }
  function onPlayerMessage(rt, e) {
    if (!rt || rt.destroyed) return;
    var curIfr = document.getElementById('lesson-player-frame');
    if (!curIfr || e.source !== curIfr.contentWindow) return;
    var d = e.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (err) { return; } }
    if (!d || typeof d !== 'object') return;
    if (d.event === 'infoDelivery' && d.info) applyYtInfo(rt, d.info);
    else if (d.event === 'onStateChange' && d.info != null) applyYtState(rt, Number(d.info));
  }
  function sendPlayerListening(ifr) {
    if (!ifr || !ifr.contentWindow) return;
    try {
      ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: ifr.id || 'lesson-player-frame', channel: 'widget' }), '*');
    } catch (e) {}
  }

  function attachYoutubeRuntime(lesson) {
    var ifr = document.getElementById('lesson-player-frame');
    if (!ifr) return;
    var saved = getProgress(lesson.id);
    var start = Number(state.lessonStartAt) || 0;
    var rt = {
      lessonId: lesson.id, mode: 'yt', iframe: ifr,
      ranges: saved ? cloneRanges(saved.watchedRanges) : [],
      unique: saved ? (Number(saved.uniqueWatchedSec) || 0) : 0,
      duration: saved && Number(saved.durationSec) > 0 ? Number(saved.durationSec) : 0,
      position: start,
      lastSampleSec: null,
      lastTickAt: Date.now(),
      lastRate: Number(state.lessonSpeed) || 1,
      maxRate: Math.max(saved ? (Number(saved.maxPlaybackRate) || 1) : 1, Number(state.lessonSpeed) || 1),
      rateWeighted: saved ? (Number(saved.rateWeightedSec) || 0) : 0,
      wallWatched: saved ? (Number(saved.wallWatchedSec) || 0) : 0,
      playing: true, ytState: null, ended: false, destroyed: false, errShown: false,
      sessionRanges: [], autoCredited: false,
      ytInfo: { currentTime: null, duration: 0, rate: 0, at: 0 },
      ytPlayer: null, ytApiRequested: false, startAt: start,
      msgHandler: null, sampleTimer: null, saveTimer: null
    };
    lessonRt = rt;
    rt.msgHandler = function (e) { onPlayerMessage(rt, e); };
    window.addEventListener('message', rt.msgHandler);
    sendPlayerListening(ifr);
    /* iframe 이 로드된 뒤에도 한 번 더 listening 핸드셰이크 (첫 메시지가 로드 전에 버려질 수 있음) */
    if (ifr.addEventListener) ifr.addEventListener('load', function () { sendPlayerListening(ifr); setTimeout(function () { sendPlayerListening(ifr); }, 400); });
    rt.lastListenAt = Date.now();
    rt.sampleTimer = setInterval(function () { lessonTick(); }, WATCH_SAMPLE_MS);
    rt.saveTimer = setInterval(function () { periodicSave(false); }, PROGRESS_SAVE_MS);
  }

  function startDemoPlayback(lesson, startAt) {
    var saved = getProgress(lesson.id);
    var dur = saved && Number(saved.durationSec) > 0 ? Number(saved.durationSec) : DEMO_DURATION_SEC;
    var start = Math.max(0, Math.min(dur, Number(startAt) || 0));
    var rt = {
      lessonId: lesson.id, mode: 'demo',
      ranges: saved ? cloneRanges(saved.watchedRanges) : [],
      unique: saved ? (Number(saved.uniqueWatchedSec) || 0) : 0,
      duration: dur,
      position: start,
      lastSampleSec: null,
      lastTickAt: Date.now(),
      lastRate: Number(state.lessonSpeed) || 1,
      maxRate: Math.max(saved ? (Number(saved.maxPlaybackRate) || 1) : 1, Number(state.lessonSpeed) || 1),
      rateWeighted: saved ? (Number(saved.rateWeightedSec) || 0) : 0,
      wallWatched: saved ? (Number(saved.wallWatchedSec) || 0) : 0,
      demoPlaying: true, ended: false, destroyed: false, errShown: false,
      sessionRanges: [], autoCredited: false,
      sampleTimer: null, saveTimer: null
    };
    lessonRt = rt;
    rt.sampleTimer = setInterval(function () { lessonTick(); }, WATCH_SAMPLE_MS);
    rt.saveTimer = setInterval(function () { periodicSave(false); }, PROGRESS_SAVE_MS);
    updateDemoProgressDom();
  }

  function updateDemoProgressDom() {
    var r = lessonRt;
    if (!r || r.mode !== 'demo') return;
    var posEl = document.getElementById('demo-player-time');
    if (posEl) posEl.textContent = mmss(Math.floor(r.position)) + ' / ' + mmss(Math.round(r.duration));
    var bar = document.getElementById('demo-progress-bar');
    if (bar) bar.style.width = Math.max(0, Math.min(100, r.position / (r.duration || 1) * 100)).toFixed(1) + '%';
    var btn = document.getElementById('demo-toggle-btn');
    if (btn) btn.textContent = r.demoPlaying ? '⏸ 일시정지' : '▶ 이어 보기';
  }

  /* ============================================================
     v3.3 — 자동 시청 기록 (수동 [✓ 시청 완료] 버튼 제거)
     · 완료 이력이 없으면: 누적 실제 재생 구간이 영상의 90% 이상에 도달할 때
     · 이미 1회 이상 완료한 뒤 다시 볼 때: 이번 재생에서 실제로 본 구간이 90% 이상일 때
     · 한 번의 재생에서 완료 기록은 1회만 (rt.autoCredited)
     ============================================================ */
  function watchCoverageOf(rt) {
    var dur = rt && rt.duration > 0 ? Number(rt.duration) : 0;
    if (!dur) return 0;
    return Math.max(0, Math.min(dur, Number(rt.unique) || 0)) / dur * 100;
  }
  function sessionCoverageOf(rt) {
    var dur = rt && rt.duration > 0 ? Number(rt.duration) : 0;
    if (!dur) return 0;
    return Math.min(dur, rangesLenApp(rt.sessionRanges || [])) / dur * 100;
  }
  function shouldAutoComplete(rt) {
    if (!rt || rt.ended || rt.destroyed || rt.autoCredited) return false;
    if (!(rt.duration > 0)) return false;
    var prev = getProgress(rt.lessonId);
    var prevCount = prev ? (Number(prev.completedCount) || 0) : 0;
    if (prevCount >= 1) return sessionCoverageOf(rt) >= FULL_WATCH_PCT;
    return watchCoverageOf(rt) >= FULL_WATCH_PCT;
  }
  function autoCompleteCredit(rt) {
    if (!rt) return 0;
    rt.autoCredited = true;
    var prev = getProgress(rt.lessonId);
    var prevCount = prev ? (Number(prev.completedCount) || 0) : 0;
    var nextCount = prevCount + 1;
    var nowIso = new Date().toISOString();
    var local = Object.assign({}, prev || { lessonId: rt.lessonId, studentId: state.student.id }, {
      status: 'completed', completedCount: nextCount,
      lastPositionSec: rt.position >= MIN_SAVE_POS_SEC ? Math.floor(rt.position) : (prev ? prev.lastPositionSec : 0),
      durationSec: rt.duration > 0 ? Math.round(rt.duration) : (prev ? prev.durationSec : null),
      watchedRanges: cloneRanges(rt.ranges), uniqueWatchedSec: Math.round(rt.unique),
      isFullWatch: !!(rt.duration > 0 && Math.round(rt.unique / rt.duration * 100) >= FULL_WATCH_PCT),
      lastPlaybackRate: rt.lastRate, maxPlaybackRate: rt.maxRate,
      rateWeightedSec: rt.rateWeighted, wallWatchedSec: rt.wallWatched,
      completedAt: nowIso
    });
    setLocalProgress(local);
    refreshProgressDom(rt.lessonId);
    enqueueProgress(buildProgressPayload(rt, { status: 'completed', downgrade: true, completeDelta: 1 }))
      .then(function (row) { if (row) { setLocalProgress(row); refreshProgressDom(row.lessonId); } })
      .catch(function (err) { rt.autoCredited = false; toast(progressErrorText(err)); });
    if (state.screen === 'student' && state.lessonId === rt.lessonId) {
      toast('시청 완료! 실제 재생 90%를 넘어 ' + nextCount + '회 완료로 자동 기록했어요');
    }
    return nextCount;
  }
  /* 재생 중 '자동 기록 중 · N% 시청' 진행 바를 1초마다 갱신 */
  function updateWatchProgressDom(rt) {
    if (!rt || state.screen !== 'student' || state.lessonId !== rt.lessonId) return;
    var bar = document.getElementById('watch-progress-bar');
    var txt = document.getElementById('watch-progress-text');
    var wrap = document.getElementById('watch-progress');
    if (!bar && !txt) return;
    var pct = rt.duration > 0 ? Math.max(0, Math.min(100, Math.round(Math.min(rt.duration, Number(rt.unique) || 0) / rt.duration * 100))) : 0;
    var p = getProgress(rt.lessonId);
    var completed = !!(p && (Number(p.completedCount) || 0) >= 1);
    if (bar) bar.style.width = pct + '%';
    if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
    if (txt) txt.textContent = watchProgressText(pct, completed);
    var hint = document.getElementById('watch-ctl-hint');
    if (hint) hint.textContent = watchHintText(pct, completed);
  }

  function lessonTick() {
    var r = lessonRt;
    if (!r || r.destroyed) return;
    var now = Date.now();
    if (r.mode === 'demo') {
      if (r.demoPlaying) {
        var wdt = Math.min(Math.max((now - r.lastTickAt) / 1000, 0), 3);
        r.lastTickAt = now;
        var rate = Number(state.lessonSpeed) || 1;
        r.lastRate = rate;
        if (rate > r.maxRate) r.maxRate = rate;
        r.position = Math.min(r.duration, r.position + wdt * rate);
        r.rateWeighted += rate * wdt;
        r.wallWatched += wdt;
        sampleTimeline(r, Math.floor(r.position));
        updateDemoProgressDom();
        if (r.position >= r.duration - 0.001) { onLessonEnded(r); return; }
        if (shouldAutoComplete(r)) autoCompleteCredit(r);
        updateWatchProgressDom(r);
      } else {
        r.lastTickAt = now;
      }
      return;
    }
    /* YouTube 모드 — PLAYING 상태일 때만 1초마다 샘플 */
    if (!r.ytApiRequested && now - (r.lastListenAt || 0) > 1500) {
      /* 아직 YouTube 임베드 응답이 없으면(로드 직후 메시지 유실 등) listening 핸드셰이크를 다시 보냄 */
      r.lastListenAt = now;
      var lifr = document.getElementById('lesson-player-frame');
      if (lifr) sendPlayerListening(lifr);
    }
    if (r.playing) {
      var cur = readYtTime(r);
      if (cur != null) {
        var wallDt = Math.min(Math.max((now - r.lastTickAt) / 1000, 0), 3);
        r.lastTickAt = now;
        if (r.duration > 0 && cur > r.duration) cur = r.duration;
        r.position = cur;
        var pr = readYtRate(r);
        if (pr > 0) { r.lastRate = pr; if (pr > r.maxRate) r.maxRate = pr; }
        r.rateWeighted += r.lastRate * wallDt;
        r.wallWatched += wallDt;
        sampleTimeline(r, Math.floor(cur));
        if (shouldAutoComplete(r)) autoCompleteCredit(r);
        updateWatchProgressDom(r);
      } else {
        r.lastTickAt = now;
      }
    } else {
      r.lastTickAt = now;
    }
  }

  function buildProgressPayload(rt, extra) {
    var d = {
      studentId: state.student.id,
      lessonId: rt.lessonId,
      watchedRanges: cloneRanges(rt.ranges),
      lastPlaybackRate: Math.round((Number(rt.lastRate) || 1) * 100) / 100,
      rateWeightedSec: Math.round((Number(rt.rateWeighted) || 0) * 100) / 100,
      wallWatchedSec: Math.round((Number(rt.wallWatched) || 0) * 100) / 100
    };
    if (rt.duration > 0) d.durationSec = Math.round(rt.duration);
    if (rt.position >= MIN_SAVE_POS_SEC) d.positionSec = Math.floor(rt.position);
    return Object.assign(d, extra || {});
  }
  function periodicSave(force) {
    var r = lessonRt;
    if (!r || r.destroyed || r.ended) return;
    if (!force) {
      if (!(r.position >= MIN_SAVE_POS_SEC) && !(r.ranges && r.ranges.length)) return;
    }
    var payload = buildProgressPayload(r, null);
    enqueueProgress(payload).then(function (row) {
      if (!row || row.lessonId !== r.lessonId) return;
      setLocalProgress(row);
      refreshProgressDom(row.lessonId);
    }).catch(function (err) {
      if (!r.errShown) { r.errShown = true; toast(progressErrorText(err)); }
    });
  }
  function flushLessonProgress(r, silent) {
    if (!r || r.destroyed || r.ended) return;
    if (r.mode === 'yt') sampleYtNow(r);
    if (!(r.position >= MIN_SAVE_POS_SEC) && !(r.ranges && r.ranges.length)) return;
    var payload = buildProgressPayload(r, null);
    enqueueProgress(payload).then(function (row) {
      if (!row) return;
      setLocalProgress(row);
      refreshProgressDom(row.lessonId);
    }).catch(function (err) { if (!silent) toast(progressErrorText(err)); });
  }
  function stopLessonEngine(save) {
    var r = lessonRt;
    if (!r) return;
    if (save) flushLessonProgress(r, true);
    r.destroyed = true;
    if (r.sampleTimer) clearInterval(r.sampleTimer);
    if (r.saveTimer) clearInterval(r.saveTimer);
    if (r.msgHandler) window.removeEventListener('message', r.msgHandler);
    try { if (r.ytPlayer && r.ytPlayer.destroy) r.ytPlayer.destroy(); } catch (e) {}
    if (lessonRt === r) lessonRt = null;
  }

  /* YouTube ENDED 또는 데모 끝 → 실제 시청 구간이 90% 이상이고 이번 재생에서 아직 기록 전이면 완료(+1) · 위치 0 초기화 · 실제 재생 구간은 그대로 보존 */
  function onLessonEnded(rt) {
    if (!rt || rt.ended || rt.destroyed) return;
    rt.ended = true;
    rt.demoPlaying = false;
    rt.playing = false;
    if (rt.duration > 0) {
      var tail = rt.lastSampleSec != null ? rt.lastSampleSec : Math.floor(rt.position);
      if (rt.duration - tail <= RANGE_MAX_GAP + 1) addRangeLocal(rt, tail, rt.duration);
      else addRangeLocal(rt, Math.max(tail, Math.floor(rt.position)), rt.duration);
    }
    var prev = getProgress(rt.lessonId);
    var prevCount = prev ? (Number(prev.completedCount) || 0) : 0;
    var creditedEarlier = !!rt.autoCredited;
    /* v3.3: 90% 이상 실제 시청할 때만 완료 — 이미 1회 이상 본 강의의 재시청은 이번 재생 구간 기준 */
    var cov = rt.duration > 0 ? (prevCount >= 1 ? sessionCoverageOf(rt) : watchCoverageOf(rt)) : 0;
    var credit = !creditedEarlier && rt.duration > 0 && cov >= FULL_WATCH_PCT;
    var nextCount = prevCount + (credit ? 1 : 0);
    rt.autoCredited = true;
    var local = Object.assign({}, prev || { lessonId: rt.lessonId, studentId: state.student.id }, {
      status: nextCount >= 1 ? 'completed' : 'watching',
      completedCount: nextCount, lastPositionSec: 0,
      durationSec: rt.duration > 0 ? Math.round(rt.duration) : (prev ? prev.durationSec : null),
      watchedRanges: cloneRanges(rt.ranges), uniqueWatchedSec: rt.unique,
      isFullWatch: !!(rt.duration > 0 && Math.round(rt.unique / rt.duration * 100) >= FULL_WATCH_PCT),
      lastPlaybackRate: rt.lastRate, maxPlaybackRate: rt.maxRate,
      rateWeightedSec: rt.rateWeighted, wallWatchedSec: rt.wallWatched,
      completedAt: nextCount >= 1 ? (credit ? new Date().toISOString() : (prev ? prev.completedAt : null)) : (prev ? prev.completedAt : null)
    });
    setLocalProgress(local);
    refreshProgressDom(rt.lessonId);
    enqueueProgress(buildProgressPayload(rt, {
      status: local.status, downgrade: true, completeDelta: credit ? 1 : 0, resetPosition: true
    }))
      .then(function (row) { if (row) { setLocalProgress(row); refreshProgressDom(row.lessonId); } })
      .catch(function (err) { toast(progressErrorText(err)); });
    var lessonId = rt.lessonId;
    rt.destroyed = true;
    if (rt.sampleTimer) clearInterval(rt.sampleTimer);
    if (rt.saveTimer) clearInterval(rt.saveTimer);
    if (rt.msgHandler) window.removeEventListener('message', rt.msgHandler);
    if (lessonRt === rt) lessonRt = null;
    if (state.screen === 'student' && state.lessonId === lessonId) {
      state.lessonPlaying = false;
      state.lessonStartAt = 0;
      state.resumeChoice = null;
      renderStudent();
      if (credit) toast('시청 완료! ' + nextCount + '회 완료로 기록했어요');
      else if (creditedEarlier) toast('끝까지 봤어요! ' + nextCount + '회 완료로 기록돼 있어요');
      else toast('시청 완료 기준(실제 재생 90%)에 아직 못 미쳐요. 건너뛴 부분을 이어서 보면 완료로 기록돼요.');
    }
  }

  /* 재생 시작(탭) → status 'watching' 자동 기록 (이미 완료면 내리지 않음) */
  function recordWatchingOnPlay(lessonId) {
    var p = getProgress(lessonId);
    if (p && p.status === 'completed') return;   /* 시청 완료 상태는 재생 시작으로 내려가지 않음 */
    var prev = p;
    var optimistic = Object.assign({
      lessonId: lessonId, studentId: state.student.id, completedCount: 0, lastPositionSec: 0,
      durationSec: null, watchedRanges: [], uniqueWatchedSec: 0, isFullWatch: false,
      lastPlaybackRate: 1, maxPlaybackRate: 1, rateWeightedSec: 0, wallWatchedSec: 0
    }, p || {}, { status: 'watching' });
    setLocalProgress(optimistic);
    refreshProgressDom(lessonId);
    enqueueProgress({ studentId: state.student.id, lessonId: lessonId, status: 'watching' })
      .then(function (row) { if (row) { setLocalProgress(row); refreshProgressDom(row.lessonId); } })
      .catch(function (err) {
        if (prev) setLocalProgress(prev); else removeLocalProgress(lessonId);
        refreshProgressDom(lessonId);
        toast(progressErrorText(err));
      });
  }

  /* 강의 재생 시작 (play-lesson · 이어 보기 · 처음부터 공용) */
  function playLessonNow(lesson, startAt) {
    if (!lesson || !isPublished(lesson)) return;
    var vid = youtubeId(lesson.youtubeUrl);
    var start = Math.max(0, Math.floor(Number(startAt) || 0));
    stopLessonEngine(true);
    state.lessonStartAt = start;
    state.lessonPlaying = true;
    recordWatchingOnPlay(lesson.id);
    if (vid) {
      rerender(renderStudent);
      attachFrameSpeed();
      attachYoutubeRuntime(lesson);
    } else {
      toast('데모 강의 영상이에요. 선생님이 YouTube URL을 등록하면 여기서 바로 재생돼요.');
      rerender(renderStudent);
      startDemoPlayback(lesson, start);
    }
  }

  /* 학습실 탭을 열 때 반 진도 단원을 다시 읽어, 선생님이 방금 올린 단원 카드를 바로 엽니다. */
  function refreshStudyUnits() {
    if (!state.cls || !state.student || !LMS.getStudentOverview) return;
    var clsId = state.cls.id, stId = state.student.id;
    LMS.getStudentOverview(clsId, stId).then(function (fresh) {
      if (state.screen !== 'student' || !state.cls || state.cls.id !== clsId) return;
      state.studentData = fresh;
      if (fresh.unlockedUnit != null) state.cls.unlockedUnit = fresh.unlockedUnit;
      if (state.studentTab === 'study' && !state.hwId && !state.examId && !state.lessonId) {
        var y = window.scrollY;
        renderStudent();
        window.scrollTo(0, y);
      }
    }).catch(function () {});
  }

  /* ---------- 학습실 · 복습카드 ---------- */
  /* 인라인 뷰어는 화면 높이에 꼭 맞춰 펼칩니다 — 상단 헤더 아래부터 화면 끝까지, 바깥 스크롤 없이. */
  function fitStudyViewer() {
    var main = app.querySelector('.student-main.is-study-viewer');
    if (!main) return;
    var hdr = app.querySelector('.app-header');
    var hb = hdr ? hdr.getBoundingClientRect().bottom : 0;
    var h = Math.max(280, Math.floor(window.innerHeight - hb));
    main.style.height = h + 'px';
  }
  function hookStudyViewer() {
    fitStudyViewer();
    var fr = document.getElementById('study-view-frame');
    var ld = document.getElementById('study-view-loading');
    if (fr && ld) {
      var hide = function () { ld.classList.add('hide'); };
      fr.addEventListener('load', hide);
      setTimeout(hide, 4000);
    }
  }
  function renderStudyViewer(cls, st) {
    var v = state.studyView;
    return '' +
      '<section class="study-viewer card book-' + cls.textbook + '" aria-label="' + esc(v.title || '학습실') + '">' +
        '<div class="sv-bar">' +
          '<button type="button" class="btn tiny ghost" id="study-view-close" data-action="close-study-view">← 목록으로</button>' +
          '<div class="sv-title"><b>' + esc(v.title || '학습실') + '</b><small>' + esc(BOOK[cls.textbook].name) + ' · ' + esc(cls.name) + '</small></div>' +
          '<a class="btn tiny ghost" id="study-view-external" href="' + esc(v.url) + '" target="_blank" rel="noopener">크게 보기 ↗</a>' +
        '</div>' +
        '<div class="sv-frame-wrap">' +
          '<div class="sv-loading" id="study-view-loading">불러오는 중…</div>' +
          '<iframe class="sv-frame" id="study-view-frame" src="' + esc(v.url) + '" title="' + esc(v.title || '학습실') + '" loading="eager"></iframe>' +
        '</div>' +
      '</section>';
  }

  function renderStudy() {
    var cls = state.cls;
    var st = STUDY[cls.textbook] || STUDY.guide;
    if (state.studyView) return renderStudyViewer(cls, st);
    var total = totalUnits(cls);
    var unlocked = unlockedUnit();
    var units = [];
    for (var u = 1; u <= total; u++) units.push(u);
    return '' +
      '<div class="page-head"><h2 class="page-title">학습실 · 복습카드</h2><p class="page-sub">' + esc(BOOK[cls.textbook].name) + ' 교재의 복습 앱과 단원별 복습카드예요.</p></div>' +
      '<section class="card study-hero book-' + cls.textbook + '">' +
        '<div class="hero-row"><span class="book-badge book-' + cls.textbook + '">' + esc(BOOK[cls.textbook].name) + '</span><span class="hero-class">' + esc(cls.name) + '</span></div>' +
        '<h3>' + esc(st.name) + '</h3>' +
        '<p class="muted">' + esc(st.desc) + '</p>' +
        '<div class="study-actions">' +
          '<a class="btn primary wide" id="study-open-link" href="' + esc(studyRoomUrl(cls)) + '" target="_blank" rel="noopener" data-action="open-study-view" data-kind="room" data-url="' + esc(studyRoomUrl(cls)) + '" data-title="' + esc(st.name) + '">🧪 학습실 열기</a>' +
        '</div>' +
      '</section>' +
      '<section class="sec-head"><h3 class="sec-title">단원별 복습카드</h3><span class="sec-count" id="unit-count">' + unlocked + ' / ' + total + '단원 열림</span></section>' +
      '<div class="unit-progress card book-' + cls.textbook + '">' +
        '<div class="up-row"><span class="up-ico">🔓</span><div><b>지금 ' + unlocked + '단원까지 열려 있어요</b><p>선생님이 진도를 나가면 다음 단원 복습카드가 순서대로 열려요.</p></div></div>' +
        '<div class="up-track" aria-hidden="true"><i style="width:' + Math.round(unlocked / total * 100) + '%"></i></div>' +
      '</div>' +
      '<div class="unit-list">' + units.map(function (u) {
        var open = u <= unlocked;
        var href = cardUrlFor(cls.textbook, u);
        if (open) {
          return '<a class="unit-card card is-open" href="' + esc(href) + '" target="_blank" rel="noopener" data-action="open-study-view" data-kind="card" data-url="' + esc(href) + '" data-title="' + u + '단원 복습카드" data-unit="' + u + '" data-open="1">' +
            '<span class="unit-no"><b>' + u + '</b><small>단원</small></span>' +
            '<span class="unit-main"><strong>' + u + '단원 복습카드</strong><small>✅ 열림 · 복습카드 열기 →</small></span>' +
            '<span class="unit-go" aria-hidden="true">→</span>' +
          '</a>';
        }
        return '<div class="unit-card card is-locked" data-unit="' + u + '" data-open="0" aria-disabled="true">' +
          '<span class="unit-no"><b>' + u + '</b><small>단원</small></span>' +
          '<span class="unit-main"><strong>' + u + '단원 복습카드</strong><small>🔒 아직 (진도 전)</small></span>' +
        '</div>';
      }).join('') + '</div>' +
      '<section class="card study-info">' +
        '<h3>이 학습실에 들어 있는 것</h3>' +
        '<ul class="study-feats">' + st.labs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<div class="study-note">' +
          '<p><b>진도 잠금</b> — 지금은 ' + unlocked + '단원까지 열려 있어요. 선생님이 진도를 나가면 다음 복습카드가 바로 열려요.</p>' +
          '<p><b>복습카드</b> — 카드를 누르면 이 화면에서 바로 열려요. 전체 화면으로 보고 싶으면 「크게 보기 ↗」를 눌러 주세요.</p>' +
        '</div>' +
      '</section>';
  }

  /* ---------- 내 결과 ---------- */
  function renderResults() {
    var d = state.studentData;
    var graded = d.assignments.filter(function (a) { return a.submission && a.submission.status === 'graded'; })
      .sort(function (a, b) {
        return new Date(b.submission.gradedAt || b.submission.submittedAt) - new Date(a.submission.gradedAt || a.submission.submittedAt);
      });
    var attempted = d.exams.filter(function (e) { return !!e.attempt; });
    return '' +
      '<div class="page-head"><h2 class="page-title">내 결과</h2><p class="page-sub">채점된 숙제와 온라인 시험 결과를 모아 봤어요.</p></div>' +
      '<h3 class="sec-title">숙제 채점 결과 <span class="sec-count">' + graded.length + '</span></h3>' +
      (graded.length ? '<div class="card-list">' + graded.map(function (a) {
        var sub = a.submission, total = LMS.totalScore(sub);
        return '<article class="res-card card" data-action="open-hw" data-id="' + a.id + '" role="button" tabindex="0">' +
          '<div class="res-card-head"><div><b>' + esc(a.title) + '</b><span class="muted">' + fmtDate(sub.gradedAt || sub.submittedAt) + '</span></div><div class="total-pill"><b>' + total + '</b><small>점</small></div></div>' +
          '<div class="marks-row">' + (sub.marks || []).map(function (m) { return markSpan(m, 'md'); }).join('') + '</div>' +
          '<div class="mini-breakdown"><span>제출 ' + sub.scoreSubmit + '</span><span>완성도 ' + sub.scoreCompletion + '</span><span>정답률 ' + sub.scoreAccuracy + '</span></div>' +
          (sub.comment ? '<div class="comment-bubble"><span>선생님 코멘트</span><p>' + esc(sub.comment) + '</p></div>' : '') +
        '</article>';
      }).join('') + '</div>' : emptyBox('아직 채점된 숙제가 없어요. 숙제를 제출하면 선생님 채점이 끝난 뒤 여기에 보여요.')) +
      '<h3 class="sec-title">온라인 시험 결과 <span class="sec-count">' + attempted.length + '</span></h3>' +
      (attempted.length ? '<div class="card-list">' + attempted.map(function (e) {
        var att = e.attempt;
        return '<article class="res-card exam-res card">' +
          '<div class="res-card-head"><div><b>' + esc(e.title) + '</b><span class="muted">' + fmtDate(att.submittedAt) + ' · ' + (att.autoSubmitted ? '자동 제출' : '제출 완료') + '</span></div><div class="total-pill"><b>' + att.accuracy + '</b><small>점</small></div></div>' +
          '<div class="result-chips small"><span class="rchip ok"><i class="mark sm o">O</i> ' + att.correctCount + '</span><span class="rchip no"><i class="mark sm s">/</i> ' + (att.totalCount - att.correctCount) + '</span><span class="rchip">정답 ' + att.correctCount + ' / ' + att.totalCount + '</span></div>' +
          '<button class="btn ghost small wide" data-action="open-exam" data-id="' + e.id + '">오답 확인 · 결과 다시 보기 →</button>' +
        '</article>';
      }).join('') + '</div>' : emptyBox('아직 응시한 시험이 없어요.'));
  }

  /* ============================================================
     v3.3 — 모두보기 (제출한 숙제 목록 표 · 시험 점수 추이 그래프)
     ============================================================ */
  function fmtDateTime(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return '–';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function truncateText(s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s;
  }
  /* 응시한 시험만 시간(응시) 순으로 — 점수는 정답률을 100점 만점으로 환산 */
  function scorePointsOf(exams) {
    return (exams || []).map(function (e) {
      var att = e && e.attempt;
      if (!att) return null;
      return {
        examId: e.id, title: e.title || '시험',
        score: Math.max(0, Math.min(100, Math.round(Number(att.accuracy) || 0))),
        correctCount: att.correctCount, totalCount: att.totalCount,
        submittedAt: att.submittedAt || att.startedAt || e.dueAt || ''
      };
    }).filter(Boolean).sort(function (a, b) { return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime(); });
  }
  function avgScoreOf(pts) {
    if (!pts.length) return null;
    return Math.round(pts.reduce(function (s, p) { return s + p.score; }, 0) / pts.length);
  }

  /* 순수 SVG 꺾은선 그래프 (외부 CDN 없음) — 파스텔 블루·틸 부드러운 곡선 + 점 + 점수 라벨 + 기울인 x축 제목 */
  var scoreChartSeq = 0;
  function renderScoreTrendChart(exams) {
    var pts = scorePointsOf(exams);
    if (!pts.length) {
      return '<div class="card ov-chart-card ov-chart-empty" id="score-trend-empty">' +
        emptyBox('아직 응시한 시험이 없어요.<br>시험을 보면 점수 추이가 여기에 그래프로 그려져요.') + '</div>';
    }
    var n = pts.length;
    var W = 720, H = 304;
    var labels = pts.map(function (p) { return truncateText(p.title, 12); });
    var longest = labels.reduce(function (m, t) { return Math.max(m, t.length); }, 0);
    var overhang = n > 1 ? Math.min(150, longest * 13.5 * 0.93) : 0;  /* 첫 라벨이 왼쪽으로 기울어도 잘리지 않게 왼쪽 여백 */
    var padL = 62 + overhang, padR = 24, padT = 34, padB = 96;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var baseY = padT + plotH;
    function yOf(score) { return padT + (100 - score) / 100 * plotH; }
    var coords = pts.map(function (p, i) {
      var x = n === 1 ? (padL + plotW / 2) : (padL + i / (n - 1) * plotW);
      return { x: x, y: yOf(p.score), p: p, label: labels[i] };
    });
    var gid = 'scoreTrendFill' + (++scoreChartSeq);
    var grid = [0, 20, 40, 60, 80, 100].map(function (v) {
      var y = yOf(v);
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#E1EAE6" stroke-width="1"/>' +
        '<text x="' + (padL - 10) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="end" font-size="15" font-weight="700" fill="#6E7D77">' + v + '</text>';
    }).join('');
    var curve = '';
    if (n >= 2) {
      curve = 'M' + coords[0].x.toFixed(1) + ' ' + coords[0].y.toFixed(1);
      for (var i = 0; i < n - 1; i++) {
        var p0 = coords[i - 1] || coords[i], p1 = coords[i], p2 = coords[i + 1], p3 = coords[i + 2] || coords[i + 1];
        var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
        var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
        curve += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
      }
    }
    var area = n >= 2 ? '<path class="trend-area" d="' + curve + ' L' + coords[n - 1].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' L' + coords[0].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' Z" fill="url(#' + gid + ')"/>' : '';
    var dots = coords.map(function (c, i) {
      var labelY = Math.max(padT - 10, c.y - 14);
      var anchor = n === 1 ? 'middle' : (i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle'));
      return '<g class="trend-pt" data-score="' + c.p.score + '">' +
        '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="6.5" fill="#FFFFFF" stroke="#3E8FB8" stroke-width="3.2"><title>' + esc(c.p.title) + ' · ' + c.p.score + '점</title></circle>' +
        '<text x="' + c.x.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="' + anchor + '" font-size="17" font-weight="800" fill="#1F5E7E">' + c.p.score + '점</text>' +
        '</g>';
    }).join('');
    var xLabels = coords.map(function (c, i) {
      var ly = baseY + 20;
      var anchor = n === 1 ? 'middle' : (i === 0 ? 'end' : 'end');
      return '<text class="trend-x-label" x="' + c.x.toFixed(1) + '" y="' + ly + '" text-anchor="' + anchor + '" font-size="14.5" font-weight="700" fill="#4E5D57"' + (n > 1 ? ' transform="rotate(-22 ' + c.x.toFixed(1) + ' ' + ly + ')"' : '') + '>' + esc(c.label) + '</text>';
    }).join('');
    return '<div class="card ov-chart-card" id="score-trend" data-points="' + n + '">' +
      '<div class="ov-chart-legend"><span><i></i> 시험 점수 (100점 만점)</span><span class="ov-chart-sub">응시 ' + n + '회 · 최근 ' + pts[n - 1].score + '점 · 평균 ' + avgScoreOf(pts) + '점</span></div>' +
      '<svg class="ov-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="시험 점수 추이 꺾은선 그래프 · ' + n + '회 응시">' +
        '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7CC3E0" stop-opacity="0.32"/><stop offset="100%" stop-color="#7CC3E0" stop-opacity="0.02"/></linearGradient></defs>' +
        grid +
        '<text x="14" y="' + (padT + plotH / 2).toFixed(1) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#6E7D77" transform="rotate(-90 14 ' + (padT + plotH / 2).toFixed(1) + ')">점수</text>' +
        area +
        (curve ? '<path class="trend-line" d="' + curve + '" fill="none" stroke="#3E8FB8" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
        dots + xLabels +
        '<text x="' + (padL + plotW / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#6E7D77">시험 (응시 순)</text>' +
      '</svg>' +
    '</div>';
  }

  /* 모두보기 · 선생님 리포트 공용 — 제출한 숙제 목록 표 */
  function renderHomeworkOverviewTable(assignments, opts) {
    opts = opts || {};
    var isTeacher = opts.context === 'teacher';
    if (!assignments.length) return emptyBox('아직 등록된 숙제가 없어요. 선생님이 숙제를 올리면 여기에 보여요.');
    var rows = assignments.map(function (a) {
      var sub = a.submission || null;
      var graded = !!(sub && sub.status === 'graded');
      var total = graded ? LMS.totalScore(sub) : null;
      var files = sub ? (sub.files || []) : [];
      var annFile = files.filter(function (f) { return (f.annotations || []).length > 0; })[0] || null;
      var rowCls = !sub ? 'ov-missing' : 'ov-submitted';
      var stateBadge = !sub
        ? '<span class="ov-state is-missing">미제출</span>'
        : '<span class="ov-state is-done">제출됨</span>';
      var dateCell = sub ? '<span class="ov-date">' + esc(fmtDateTime(sub.submittedAt)) + '</span>' : '<span class="ov-dash">–</span>';
      var ansCell = (sub && files.length)
        ? '<button type="button" class="ov-eye-btn" data-action="ov-photos" data-id="' + esc(a.id) + '" aria-label="' + esc(a.title + ' 답안 보기') + '" title="답안 보기 · ' + files.length + '장">' + ICON.eye + '</button>'
        : '<span class="ov-dash">–</span>';
      var annotCell;
      if (annFile) {
        var akey = registerAnnots(annFile.annotations);
        annotCell = '<button type="button" class="ov-annot-btn" data-action="ov-annot" data-id="' + esc(a.id) + '" data-file="' + esc(annFile.id) + '" aria-label="' + esc(a.title + ' 채점 이미지 보기') + '" title="채점 이미지 보기 (O · / 표시)">' +
          '<span class="annot-wrap"><img src="' + esc(annFile.src) + '" alt="채점 이미지"><svg class="annot-svg" data-ann-key="' + akey + '" aria-hidden="true"></svg></span><em>✎</em></button>';
      } else {
        annotCell = '<span class="ov-dash">–</span>';
      }
      var scoreCell = graded ? '<b class="ov-score">' + total + '</b><small>점</small>' : (sub ? '<span class="ov-pending">채점 전</span>' : '<span class="ov-dash">–</span>');
      var commentCell = (sub && sub.comment) ? '<span class="ov-comment">' + esc(sub.comment) + '</span>' : '<span class="ov-dash">–</span>';
      var nameCell = isTeacher
        ? '<span class="ov-name">' + esc(a.title) + '</span>'
        : '<button type="button" class="ov-name-btn" data-action="open-hw" data-id="' + esc(a.id) + '">' + esc(a.title) + '</button>';
      return '<tr class="ov-row ' + rowCls + '" data-id="' + esc(a.id) + '">' +
        '<th scope="row" class="ov-c-name">' + nameCell + '<span class="ov-req inline-tag ' + (a.required ? 'req' : 'opt') + '">' + (a.required ? '필수' : '선택') + '</span></th>' +
        '<td class="ov-c-state">' + stateBadge + '</td>' +
        '<td class="ov-c-date">' + dateCell + '</td>' +
        '<td class="ov-c-ans">' + ansCell + '</td>' +
        '<td class="ov-c-annot">' + annotCell + '</td>' +
        '<td class="ov-c-score">' + scoreCell + '</td>' +
        '<td class="ov-c-comment">' + commentCell + '</td>' +
      '</tr>';
    }).join('');
    return (isTeacher ? '' : '<p class="hint ov-scroll-hint">표를 좌우로 넘기면 답안 보기 · 채점 이미지 · 점수 · 코멘트까지 볼 수 있어요.</p>') +
      '<div class="ov-table-wrap" tabindex="0" role="region" aria-label="숙제 목록 표 (좌우로 넘겨서 볼 수 있어요)">' +
      '<table class="ov-table" id="overview-hw-table"><thead><tr>' +
        '<th scope="col">숙제명</th><th scope="col">제출여부</th><th scope="col">제출일시</th><th scope="col">답안 보기</th><th scope="col">채점 이미지</th><th scope="col">점수</th><th scope="col">선생님 코멘트</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function renderOverview() {
    var d = state.studentData, cls = state.cls;
    var assignments = d.assignments || [];
    var exams = d.exams || [];
    var subCount = assignments.filter(function (a) { return !!a.submission; }).length;
    var pts = scorePointsOf(exams);
    var avg = avgScoreOf(pts);
    return '' +
      '<div class="page-head"><h2 class="page-title">모두보기</h2><p class="page-sub">' + esc(cls.name) + ' · 제출한 숙제와 시험 점수를 한눈에 봐요.</p></div>' +
      '<div class="ov-summary" aria-label="한눈에 요약">' +
        '<div class="ov-sum-card c-mint"><span>숙제 제출</span><b>' + subCount + '<small> / ' + assignments.length + '</small></b></div>' +
        '<div class="ov-sum-card c-sky"><span>시험 응시</span><b>' + pts.length + '<small> / ' + exams.length + '</small></b></div>' +
        '<div class="ov-sum-card c-lav"><span>시험 평균</span><b>' + (avg === null ? '–' : avg + '<small>점</small>') + '</b></div>' +
      '</div>' +
      '<section class="ov-sec" id="ov-homework">' +
        '<div class="sec-head"><h3 class="sec-title">제출한 숙제 목록</h3><span class="sec-count">' + assignments.length + '개</span></div>' +
        renderHomeworkOverviewTable(assignments, { context: 'student' }) +
        '<p class="hint"><b>미제출</b> 숙제는 주황빛으로 표시돼요 · <b>답안 보기</b>는 내가 올린 사진 · <b>채점 이미지</b>는 선생님이 찍은 O · / 표시예요.</p>' +
      '</section>' +
      '<section class="ov-sec" id="ov-score-trend">' +
        '<div class="sec-head"><h3 class="sec-title">시험 점수 추이</h3><span class="sec-count">' + pts.length + '회 응시</span></div>' +
        renderScoreTrendChart(exams) +
      '</section>';
  }

  /* 선생님 리포트 · 모두보기 라이트박스 — 지금 화면의 숙제 목록(학생 / 선생님 리포트)을 돌려줍니다 */
  function reportAssignments(d, studentId) {
    return (d.assignments || []).slice().sort(function (a, b) { return new Date(a.dueAt) - new Date(b.dueAt); }).map(function (a) {
      return Object.assign({}, a, {
        submission: (d.submissions || []).filter(function (s) { return s.assignmentId === a.id && s.studentId === studentId; })[0] || null
      });
    });
  }
  function reportExams(d, studentId) {
    return (d.exams || []).filter(isExamPublished).map(function (e) {
      return Object.assign({}, e, {
        attempt: (d.attempts || []).filter(function (a) { return a.examId === e.id && a.studentId === studentId; })[0] || null
      });
    });
  }
  function currentOverviewAssignments() {
    if (state.screen === 'teacher' && state.report && state.teacherData) {
      return reportAssignments(state.teacherData, state.report.studentId);
    }
    return (state.studentData && state.studentData.assignments) || [];
  }
  function openOverviewLightbox(assignmentId, fileId) {
    var a = currentOverviewAssignments().filter(function (x) { return x.id === assignmentId; })[0];
    var sub = a && a.submission;
    if (!sub || !(sub.files || []).length) return;
    var list = sub.files.map(function (f) {
      return { src: f.src || '', annKey: registerAnnots(f.annotations || []) };
    });
    var idx = 0;
    if (fileId) {
      for (var i = 0; i < sub.files.length; i++) if (sub.files[i].id === fileId) { idx = i; break; }
    }
    state.lightbox = { list: list, idx: idx, view: 'annot' };
    lbZoomReset();   /* v3.12: 사진을 새로 열면 100% 로 초기화 */
    navPush();
    renderModal();
  }

  /* ============================================================
     선생님 관리자 화면
     ============================================================ */
  function computeStats(d) {
    var students = activeStudents(d);
    var idSet = activeIdSet(d);
    var assignments = d.assignments;
    var exams = d.exams.filter(isExamPublished);   /* v3.1: 비공개 초안은 응시율·미완료에서 제외 */
    var examDrafts = d.exams.length - exams.length;
    var submissions = d.submissions.filter(function (s) { return idSet[s.studentId]; });
    /* v3.1: 응시율·평균·집중 보완은 공개 중인 시험의 응시만 집계 (비공개 초안은 제외) */
    var attempts = d.attempts.filter(function (a) {
      return idSet[a.studentId] && exams.some(function (e) { return e.id === a.examId; });
    });
    var nS = students.length;
    var hwTotal = nS * assignments.length;
    var hwRate = hwTotal ? Math.round(submissions.length / hwTotal * 100) : 0;
    var graded = submissions.filter(function (s) { return s.status === 'graded'; }).length;
    var examTotal = nS * exams.length;
    var examRate = examTotal ? Math.round(attempts.length / examTotal * 100) : 0;
    var examSeen = {};
    attempts.forEach(function (a) { examSeen[a.studentId] = true; });
    var avgAcc = attempts.length ? Math.round(attempts.reduce(function (s, a) { return s + a.accuracy; }, 0) / attempts.length) : null;
    var focus = [], missing = [];
    students.forEach(function (st) {
      var low = attempts.filter(function (a) { return a.studentId === st.id && a.accuracy <= 30; });
      if (low.length) focus.push({ student: st, attempts: low });
      var missHw = assignments.filter(function (a) { return a.required && !submissions.some(function (s) { return s.assignmentId === a.id && s.studentId === st.id; }); });
      var missEx = exams.filter(function (e) { return !attempts.some(function (a) { return a.examId === e.id && a.studentId === st.id; }); });
      if (missHw.length || missEx.length) missing.push({ student: st, missHw: missHw, missEx: missEx });
    });
    return {
      nS: nS, hwTotal: hwTotal, hwSubs: submissions.length, hwRate: hwRate, graded: graded,
      examTotal: examTotal, examRate: examRate, examStudents: Object.keys(examSeen).length,
      examPublished: exams.length, examDrafts: examDrafts,
      avgAcc: avgAcc, focus: focus, missing: missing, attempts: attempts
    };
  }

  /* ---------- 폰 문자 (sms: 링크에 자동 문구 채우기) ---------- */
  /* 문자 수신 대상: 학부모(parent) · 학생(student) · 둘 다(both) — 기본 학부모 */
  var SMS_TARGETS = [['parent', '학부모'], ['student', '학생'], ['both', '둘 다']];
  function smsTarget() {
    var t = state.smsTarget;
    return (t === 'student' || t === 'both') ? t : 'parent';
  }
  function digitsOnly(v) { return String(v || '').replace(/[^0-9+]/g, ''); }
  function stParentPhone(st) { return String(st.parentPhone || st.phone || '').trim(); }
  /* v3.2: 두 번째 학부모님 번호 (nullable · 없으면 '') */
  function stParentPhone2(st) { return String(st.parentPhone2 || '').trim(); }
  function stStudentPhone(st) { return String(st.studentPhone || '').trim(); }
  /* v3.2: 학부모님 번호 목록 — parent_phone → parent_phone_2 순 · 숫자만 · 같은 번호는 1번만 */
  function stParentPhones(st) {
    var out = [];
    [stParentPhone(st), stParentPhone2(st)].forEach(function (p) {
      var d = digitsOnly(p);
      if (d && out.indexOf(d) === -1) out.push(d);
    });
    return out;
  }
  function smsNumbers(st, target) {
    target = target || smsTarget();
    var ps = stParentPhones(st), s = digitsOnly(stStudentPhone(st));
    if (target === 'parent') return ps;
    if (target === 'student') return s ? [s] : [];
    var out = ps.slice();
    if (s && out.indexOf(s) === -1) out.push(s);
    return out;
  }
  function smsHref(phones, msg) {
    var arr = Array.isArray(phones) ? phones : [phones];
    var nums = arr.map(digitsOnly).filter(Boolean);
    if (!nums.length) nums = ['01000000000']; /* 데모 샘플 번호 */
    return 'sms:' + nums.join(',') + '?body=' + encodeURIComponent(msg);
  }
  function smsPhoneTitle(st) {
    var target = smsTarget();
    /* v3.2: 학부모님 번호가 두 개면 둘 다 안내 (같은 번호는 1번만) */
    var ps = [], seenP = {};
    [stParentPhone(st), stParentPhone2(st)].forEach(function (x) {
      var d = digitsOnly(x);
      if (d && !seenP[d]) { seenP[d] = true; ps.push(x); }
    });
    var pTxt = ps.length > 1 ? ('학부모 ' + ps[0] + ' · 보호자2 ' + ps[1]) : (ps.length === 1 ? '학부모 ' + ps[0] : '');
    var s = stStudentPhone(st);
    if (target === 'parent') return pTxt || '학부모 번호 미입력 · 데모 샘플 번호(010-0000-0000)로 열려요';
    if (target === 'student') return s ? '학생 ' + s : '학생 번호 미입력 · 데모 샘플 번호(010-0000-0000)로 열려요';
    if (pTxt && s) return pTxt + ' + 학생 ' + s;
    if (pTxt) return pTxt + ' (학생 번호 미입력)';
    if (s) return '학생 ' + s + ' (학부모 번호 미입력)';
    return '번호 미입력 · 데모 샘플 번호(010-0000-0000)로 열려요';
  }
  function buildSmsMessage(d, st, opts) {
    opts = opts || {};
    var target = opts.target || smsTarget();
    var head = '[노현주 선생님 자료실] ';
    if (opts.focusAttempt) {
      var att = opts.focusAttempt;
      var ex = d.exams.filter(function (x) { return x.id === att.examId; })[0];
      var wrong = (att.detail || []).map(function (x, i) { return x.correct ? null : (i + 1); }).filter(Boolean);
      var exTitle = ex ? ex.title : '온라인 시험';
      var scoreTxt = att.accuracy + '% (' + att.correctCount + '/' + att.totalCount + ')';
      var wrongTxt = wrong.length ? wrong.join(', ') + '번' : '';
      var fl;
      if (target === 'parent') {
        fl = [head + '안녕하세요, ' + st.name + ' 어머님.'];
        fl.push('[' + exTitle + '] 정답률이 ' + scoreTxt + '로 나왔습니다.');
        if (wrongTxt) fl.push('틀린 문항: ' + wrongTxt + ' — 해설을 확인하고 다시 풀어 볼 수 있게 살펴봐 주세요.');
        fl.push('강의 · 자료 탭의 1단원 강의와 복습카드, 학습실도 함께 활용해 주시면 좋겠습니다. 감사합니다.');
      } else if (target === 'both') {
        fl = [head + st.name + ' 학생, 학부모님께 안내드려요.'];
        fl.push('[' + exTitle + '] 정답률이 ' + scoreTxt + '로 나왔어요.');
        if (wrongTxt) fl.push('틀린 문항: ' + wrongTxt + ' — 해설을 꼭 확인하고 다시 풀어 보면 좋겠어요.');
        fl.push('강의 · 자료 탭의 1단원 강의와 복습카드, 학습실을 함께 보면 훨씬 쉬워질 거예요. 화이팅!');
      } else {
        fl = [head + st.name + ' 학생!'];
        fl.push('[' + exTitle + '] 정답률이 ' + scoreTxt + '로 나왔어.');
        if (wrongTxt) fl.push('틀린 문항: ' + wrongTxt + ' — 해설 꼭 확인하고 다시 풀어 보자!');
        fl.push('강의 · 자료 탭의 1단원 강의와 복습카드, 학습실을 보고 오면 훨씬 쉬워질 거야. 화이팅!');
      }
      return fl.join('\n');
    }
    var missHw = d.assignments.filter(function (a) { return a.required && !d.submissions.some(function (s) { return s.assignmentId === a.id && s.studentId === st.id; }); });
    var missEx = d.exams.filter(function (e) { return isExamPublished(e) && !d.attempts.some(function (a) { return a.examId === e.id && a.studentId === st.id; }); });
    var hwLine, exLine;
    if (missHw.length || missEx.length) {
      if (missHw.length) hwLine = '· 못 낸 숙제: ' + missHw.map(function (a) { return a.title + ' (' + fmtDate(a.dueAt) + ' 마감)'; }).join(' / ');
      if (missEx.length) exLine = '· 안 본 시험: ' + missEx.map(function (e) { return e.title + ' (' + fmtDate(e.dueAt) + ' 마감)'; }).join(' / ');
      var lines = [];
      if (target === 'parent') {
        lines = [head + '안녕하세요, ' + st.name + ' 어머님.', '이번 주에 아직 완료되지 않은 숙제·시험이 있어 안내드립니다.'];
        if (hwLine) lines.push(hwLine);
        if (exLine) lines.push(exLine);
        lines.push('마감 전에 숙제는 사진으로 제출하고, 시험도 꼭 응시할 수 있도록 확인 부탁드립니다. 감사합니다.');
      } else if (target === 'both') {
        lines = [head + st.name + ' 학생, 학부모님께 안내드려요.', '이번 주에 아직 못 한 게 있어서 알려드려요.'];
        if (hwLine) lines.push(hwLine);
        if (exLine) lines.push(exLine);
        lines.push('마감 전에 숙제는 사진으로 올리고, 시험도 꼭 봐 주세요. 모르는 건 언제든 물어봐요!');
      } else {
        lines = [head + st.name + ' 학생!', '이번 주에 아직 못 한 게 있어서 알려 줄게 : )'];
        if (hwLine) lines.push(hwLine);
        if (exLine) lines.push(exLine);
        lines.push('마감 전에 숙제는 사진으로 올리고, 시험도 꼭 봐 줘! 모르는 건 언제든 물어봐~');
      }
      return lines.join('\n');
    }
    var hwSubs = d.assignments.filter(function (a) { return d.submissions.some(function (s) { return s.assignmentId === a.id && s.studentId === st.id; }); }).length;
    var pubExams = d.exams.filter(isExamPublished);
    var exSubs = pubExams.filter(function (e) { return d.attempts.some(function (a) { return a.examId === e.id && a.studentId === st.id; }); }).length;
    var atts = d.attempts.filter(function (a) { return a.studentId === st.id; })
      .sort(function (x, y) { return new Date(y.submittedAt) - new Date(x.submittedAt); });
    var sumLines = ['· 숙제 ' + hwSubs + ' / ' + d.assignments.length + '개 제출',
      '· 시험 ' + exSubs + ' / ' + pubExams.length + '개 응시' + (atts.length ? ' (정답률 ' + atts[0].accuracy + '%)' : '')];
    var doneLines;
    if (target === 'parent') {
      doneLines = [head + '안녕하세요, ' + st.name + ' 어머님.', '이번 주 숙제·시험 현황을 알려드립니다.'].concat(sumLines);
      doneLines.push('이번 주도 잘 마쳤습니다. 궁금한 점은 언제든 연락 주세요. 감사합니다.');
    } else if (target === 'both') {
      doneLines = [head + st.name + ' 학생, 학부모님께 이번 주 숙제·시험 현황을 알려드려요.'].concat(sumLines);
      doneLines.push('이번 주도 잘했어요! 궁금한 점은 언제든 물어봐요 :)');
    } else {
      doneLines = [head + st.name + ' 학생!', '이번 주 숙제·시험 정리해 줄게!'].concat(sumLines);
      doneLines.push('이번 주도 잘했어! 궁금한 점은 언제든 물어봐 : )');
    }
    return doneLines.join('\n');
  }
  function smsActions(st, msg) {
    var target = smsTarget();
    return '<span class="sms-actions">' +
      '<a class="btn tiny sms" href="' + esc(smsHref(smsNumbers(st, target), msg)) + '" data-sms-target="' + target + '" title="' + esc(smsPhoneTitle(st)) + '">📱 폰 문자</a>' +
      '<button class="btn tiny ghost" data-action="copy-sms" data-msg="' + esc(msg) + '" data-sms-target="' + target + '" title="문자를 열지 않고 문구만 복사">문구 복사</button>' +
    '</span>';
  }
  /* v2.3: 수신 대상 라벨 · 이 반 재원생 번호 모으기 · 학생 명단 📱 버튼 */
  function smsTargetLabel(t) {
    return t === 'student' ? '학생' : (t === 'both' ? '학부모·학생' : '학부모');
  }
  /* 현재 반의 재원생(is_active !== false)만 — 수신 대상에 맞는 번호 · 중복 제거 · 빈 번호 제외 */
  function rosterPhoneList(d, target) {
    target = target || smsTarget();
    var seen = {}, out = [];
    activeStudents(d).forEach(function (st) {
      smsNumbers(st, target).forEach(function (n) {
        if (n && !seen[n]) { seen[n] = true; out.push(n); }
      });
    });
    return out;
  }
  /* 번호가 없을 때 안내 문구 — 다른 번호(학부모↔학생)로 잘못 열지 않도록 토스트·title에 씀 */
  function rosterSmsEmptyHint(st, target) {
    if (target === 'both') return st.name + ' 학생은 번호가 아직 없어요.';
    var tn = target === 'student' ? '학생' : '학부모';
    var other = target === 'student' ? 'parent' : 'student';
    if (smsNumbers(st, other).length) {
      return st.name + ' 학생은 ' + tn + ' 번호가 없어요. 수신 대상을 [' + (other === 'parent' ? '학부모' : '학생') + ']로 바꿔 보내 주세요.';
    }
    return st.name + ' 학생은 ' + tn + ' 번호가 아직 없어요.';
  }
  function rosterSmsButton(d, st) {
    var target = smsTarget();
    var nums = smsNumbers(st, target);
    if (!nums.length) {
      var hint = rosterSmsEmptyHint(st, target);
      return '<button type="button" class="btn tiny sms roster-sms is-off" data-action="roster-sms-empty" data-id="' + esc(st.id) + '" data-target="' + target + '" aria-disabled="true" aria-label="' + esc(st.name + ' 학생에게 문자 보내기 (' + smsTargetLabel(target) + ' 번호 없음)') + '" title="' + esc(hint) + '">📱</button>';
    }
    return '<a class="btn tiny sms roster-sms" href="' + esc(smsHref(nums, buildSmsMessage(d, st))) + '" data-sms-target="' + target + '" data-roster-sms="' + esc(st.id) + '" aria-label="' + esc(st.name + ' 학생에게 문자 보내기 (' + smsTargetLabel(target) + ' 번호)') + '" title="' + esc(smsPhoneTitle(st) + ' · 눌러서 문자 앱 열기') + '">📱</a>';
  }
  function smsTargetRow(d) {
    var target = smsTarget();
    var hint = target === 'parent' ? '정중한 존댓말 · 학부모 번호로 (두 번호 있으면 둘 다)'
      : (target === 'student' ? '다정한 선생님 톤 · 학생 번호로' : '공용 톤 · 학부모·학생 번호 함께 연결');
    var nums = d ? rosterPhoneList(d, target) : [];
    var act = d ? activeStudents(d).length : 0;
    var copyTitle = nums.length
      ? '이 반 재원생 ' + smsTargetLabel(target) + ' 번호 ' + nums.length + '건을 쉼표(,)로 이어 복사'
      : '복사할 ' + smsTargetLabel(target) + ' 번호가 없어요';
    return '<div class="sms-target-row">' +
      '<span class="sms-target-label">수신 대상</span>' +
      '<div class="sms-target" role="group" aria-label="문자 수신 대상">' +
        SMS_TARGETS.map(function (x) {
          var on = x[0] === target;
          return '<button type="button" class="sms-target-btn ' + (on ? 'on' : '') + '" data-action="sms-target" data-target="' + x[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + x[1] + '</button>';
        }).join('') +
      '</div>' +
      '<span class="sms-target-hint">' + hint + '</span>' +
      '<button type="button" class="btn tiny sms-copy-all' + (nums.length ? '' : ' is-empty') + '" id="sms-copy-all" data-action="copy-all-phones" data-count="' + nums.length + '" data-students="' + act + '" title="' + esc(copyTitle) + '">📋 이 반 번호 전체 복사</button>' +
      /* v3.2: 학생 수와 실제 발송 번호 수를 나란히 (학부모 번호 2개면 번호가 학생 수보다 많을 수 있음) */
      '<span class="sms-count-note" id="sms-count-note">재원 ' + act + '명 · ' + smsTargetLabel(target) + ' 번호 ' + nums.length + '건</span>' +
    '</div>';
  }

  /* ---------- v2.4: 학생 명단 복수 선택 → 단체 문자 발송 · 번호 복사 ---------- */
  /* 선택된 학생 = 재원생(is_active !== false) 중 체크된 학생만 (퇴원생은 Set에 있어도 제외) */
  function rosterSelected(d) {
    return activeStudents(d).filter(function (st) { return state.selectedStudentIds.has(st.id); });
  }
  /* 선택된 학생들의 수신 대상 번호 — 중복 제거 · 빈 번호 제외 */
  function rosterSelectedPhoneList(d, target) {
    target = target || smsTarget();
    var seen = {}, out = [];
    rosterSelected(d).forEach(function (st) {
      smsNumbers(st, target).forEach(function (n) {
        if (n && !seen[n]) { seen[n] = true; out.push(n); }
      });
    });
    return out;
  }
  /* 단체 문자 공용 문구 — 학생 이름 없이 수신 대상 톤에 맞춰 생성 */
  function buildGroupSmsMessage(target) {
    target = target || smsTarget();
    var head = '[노현주 선생님 자료실] ';
    if (target === 'parent') return head + '안녕하세요, 학부모님. 이번 주 숙제·온라인 시험 안내드립니다. 마감 전에 숙제 제출과 시험 응시 꼭 확인 부탁드립니다. 감사합니다.';
    if (target === 'student') return head + '안녕! 이번 주 숙제·온라인 시험 안내야. 마감 전에 숙제는 사진으로 올리고 시험도 꼭 봐 줘! 모르는 건 언제든 물어봐~';
    return head + '안녕하세요, 학생·학부모님께 이번 주 숙제·온라인 시험 안내드립니다. 마감 전에 숙제 제출과 시험 응시 꼭 확인해 주세요.';
  }
  /* 선택 학생 중 수신 대상 번호가 0건일 때 안내 문구 */
  function rosterGroupEmptyHint(d, target) {
    target = target || smsTarget();
    var label = smsTargetLabel(target);
    var sel = rosterSelected(d);
    var hasOther = false;
    if (target !== 'both') {
      var other = target === 'student' ? 'parent' : 'student';
      hasOther = sel.some(function (st) { return smsNumbers(st, other).length > 0; });
    }
    if (hasOther) return '선택한 학생 중 ' + label + ' 번호가 있는 학생이 없어요. 수신 대상을 [' + (target === 'student' ? '학부모' : '학생') + ']로 바꿔 보내 주세요.';
    return '선택한 학생 중 ' + label + ' 번호가 있는 학생이 없어요.';
  }
  /* 학생이 퇴원 처리되거나 반이 바뀌면 선택 목록에서 빠진 학생 제거 */
  function pruneRosterSelection(d) {
    if (!d || !d.students) { state.selectedStudentIds.clear(); return; }
    var valid = {};
    activeStudents(d).forEach(function (s) { valid[s.id] = true; });
    Array.from(state.selectedStudentIds).forEach(function (id) {
      if (!valid[id]) state.selectedStudentIds.delete(id);
    });
  }
  /* renderTeacher 직후: 부분 선택이면 전체 선택 체크박스에 indeterminate 표시 */
  function syncRosterCheckAll() {
    var cb = document.getElementById('roster-check-all');
    if (cb) cb.indeterminate = cb.dataset.partial === '1';
  }
  /* 하단 고정 액션 바 (1명 이상 선택되면 표시) */
  function rosterDock(d) {
    var sel = rosterSelected(d);
    var n = sel.length;
    if (!n) return '';
    var target = smsTarget();
    var label = smsTargetLabel(target);
    var nums = rosterSelectedPhoneList(d, target);
    var smsBtn;
    if (nums.length) {
      smsBtn = '<a class="btn roster-dock-sms" id="roster-group-sms" href="' + esc(smsHref(nums, buildGroupSmsMessage(target))) + '" data-group-sms="1" data-count="' + nums.length + '" data-sms-target="' + target + '" title="' + esc('선택한 ' + n + '명의 ' + label + ' 번호 ' + nums.length + '건(중복 제거)으로 문자 앱 열기') + '">📱 선택 ' + n + '명 문자 보내기</a>';
    } else {
      var hint = rosterGroupEmptyHint(d, target);
      smsBtn = '<button type="button" class="btn roster-dock-sms is-off" id="roster-group-sms" data-action="group-sms-empty" data-count="0" data-sms-target="' + target + '" aria-disabled="true" title="' + esc(hint) + '">📱 선택 ' + n + '명 문자 보내기</button>';
    }
    return '<div class="roster-dock" id="roster-dock" role="region" aria-label="선택 학생 단체 문자">' +
      '<div class="roster-dock-inner">' +
        '<div class="roster-dock-head">' +
          '<span class="roster-dock-count" id="roster-dock-count">' + n + '명 선택</span>' +
          '<span class="roster-dock-target">수신 대상: <b>' + label + '</b> · ' + (nums.length === n ? ('번호 ' + nums.length + '건') : (n + '명 · 번호 ' + nums.length + '건')) + '</span>' +
          '<button type="button" class="roster-clear-btn" data-action="roster-select-clear">선택 해제</button>' +
        '</div>' +
        '<div class="roster-dock-actions">' + smsBtn +
          '<button type="button" class="btn roster-dock-copy" id="roster-copy-selected" data-action="roster-copy-selected" title="' + esc('선택한 ' + n + '명의 ' + label + ' 번호를 쉼표(, )로 이어 복사') + '">📋 선택 번호 복사</button>' +
        '</div>' +
        '<p class="roster-dock-warn">⚠️ 전송 전 문자 앱에서 \'개별 발송\'(상대방 번호 비공개)인지 꼭 확인하세요!</p>' +
      '</div>' +
    '</div>';
  }

  /* ============================================================
     v3.4: 선생님 출석부
     — 상태 5종: 출석(present) · 결석(absent) · 지각(late) · 조퇴(early) · 보강(makeup)
     — 한 탭 체크 → 즉시 저장(데모 localStorage · 온라인 Supabase upsert) + 저장 버튼
     ============================================================ */
  var ATT_STATUS = [
    { key: 'present', label: '출석' },
    { key: 'absent', label: '결석' },
    { key: 'late', label: '지각' },
    { key: 'early', label: '조퇴' },
    { key: 'makeup', label: '보강' }
  ];
  function attStatusLabel(k) {
    for (var i = 0; i < ATT_STATUS.length; i++) if (ATT_STATUS[i].key === k) return ATT_STATUS[i].label;
    return '';
  }
  function attIsStatus(k) { return !!attStatusLabel(k); }
  function attIsYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
  function attTodayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function attParseYmd(ymd) {
    var p = String(ymd || '').split('-');
    if (p.length !== 3) return new Date();
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function attFmtYmd(ymd) {
    var d = attParseYmd(ymd);
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' (' + WEEK[d.getDay()] + ')';
  }
  function attShiftYmd(ymd, delta) {
    var d = attParseYmd(ymd);
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function attCurDate() {
    if (!attIsYmd(state.attDate)) state.attDate = attTodayStr();
    return state.attDate;
  }
  function attSortedStudents(d) {
    /* v3.8.2: 가나다 순 + 동명이인 tie-breaker (activeStudents 가 이미 정렬하지만 명시적으로 한 번 더) */
    return sortStudentsKo(activeStudents(d));
  }
  /* 동명이인 구분용 — 같은 이름이 2명 이상일 때만 번호 뒷 4자리(없으면 순번)를 붙인다 */
  function attDupMap(studs) {
    var cnt = {};
    studs.forEach(function (s) { cnt[s.name] = (cnt[s.name] || 0) + 1; });
    var idx = {}, map = {};
    studs.forEach(function (s) {
      if (cnt[s.name] > 1) {
        idx[s.name] = (idx[s.name] || 0) + 1;
        var ph = stParentPhones(s)[0] || digitsOnly(stStudentPhone(s));
        map[s.id] = ph ? ph.slice(-4) : ('#' + idx[s.name]);
      }
    });
    return map;
  }
  function attRowsOf(d) { return (d && Array.isArray(d.attendance)) ? d.attendance : []; }
  function attRowOf(d, studentId, date) {
    return attRowsOf(d).filter(function (a) { return a.studentId === studentId && a.sessionDate === date; })[0] || null;
  }
  /* 로컬 상태(state.teacherData.attendance) 갱신 — status 가 없으면 그 행 삭제 */
  function attSetLocal(d, studentId, date, status, memo) {
    if (!Array.isArray(d.attendance)) d.attendance = [];
    var cur = attRowOf(d, studentId, date);
    if (!status) {
      d.attendance = d.attendance.filter(function (a) { return !(a.studentId === studentId && a.sessionDate === date); });
      return null;
    }
    var now = new Date().toISOString();
    if (cur) { cur.status = status; cur.memo = memo || ''; cur.updatedAt = now; return cur; }
    var row = {
      id: 'att-local-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      classId: d['class'].id, studentId: studentId, sessionDate: date,
      status: status, memo: memo || '', updatedAt: now
    };
    d.attendance.push(row);
    return row;
  }
  function attDatesOf(d) {
    var seen = {}, out = [];
    attRowsOf(d).forEach(function (a) { if (a.sessionDate && !seen[a.sessionDate]) { seen[a.sessionDate] = true; out.push(a.sessionDate); } });
    return out.sort();
  }
  function attCountOf(d, date) {
    var c = { present: 0, absent: 0, late: 0, early: 0, makeup: 0 };
    attSortedStudents(d).forEach(function (st) {
      var r = attRowOf(d, st.id, date);
      if (r && c[r.status] != null) c[r.status]++;
    });
    return c;
  }
  function attPresentStudents(d, date) {
    return attSortedStudents(d).filter(function (st) {
      var r = attRowOf(d, st.id, date);
      return !!(r && r.status === 'present');
    });
  }
  /* ---------- v3.5: 출결문자 (등원 안내 · 등원 확인) ---------- */
  function attDateShort(date) {
    var dd = attParseYmd(date);
    return (dd.getMonth() + 1) + '/' + dd.getDate() + '(' + WEEK[dd.getDay()] + ')';
  }
  /* 등원 안내 대상 — 출석 체크 학생 */
  function attArriveStudents(d, date) { return attPresentStudents(d, date); }
  /* 등원 확인 대상 — 미체크(상태 없음) · 결석 · 지각 학생 */
  function attPendingStudents(d, date) {
    return attSortedStudents(d).filter(function (st) {
      var r = attRowOf(d, st.id, date);
      return !r || r.status === 'absent' || r.status === 'late';
    });
  }
  /* v3.6: 문자 말머리 — 반의 교재·수업명 기준 [노현주 선생님의 {수업명}]
     예) 프라임물화 일7 → [노현주 선생님의 프라임물화] · 엘리트물리 토6 → [노현주 선생님의 엘리트물리]
     [테스트 전용] 점검반 처럼 대괄호로 시작하는 이름은 대괄호를 떼고 [노현주 선생님의 점검반] 으로 깔끔하게 매칭 */
  var SMS_CLASS_LABELS = { guide: '물리길라잡이', didim: '디딤물리', elite: '엘리트물리', prime: '프라임물화' };
  function smsClassLabel(cls) {
    var obj = (cls && typeof cls === 'object') ? cls : { name: String(cls || '') };
    var name = String(obj.name || '').trim();
    var tb = String(obj.textbook || '').toLowerCase();
    var clean = name.replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    var pick = function (s) {
      if (s.indexOf('프라임') !== -1) return '프라임물화';
      if (s.indexOf('디딤') !== -1) return '디딤물리';
      if (s.indexOf('길라잡이') !== -1) return '물리길라잡이';
      if (s.indexOf('엘리트') !== -1) return '엘리트물리';
      return '';
    };
    var byName = pick(clean) || pick(name);
    if (byName) return byName;
    if (clean && clean !== name) return clean;   /* [테스트 전용] 점검반 → 점검반 */
    if (SMS_CLASS_LABELS[tb]) return SMS_CLASS_LABELS[tb];
    return clean || name || '수업';
  }
  function smsPrefixForClass(cls) {
    return '[노현주 선생님의 ' + smsClassLabel(cls) + ']';
  }
  /* v3.5: 출결문자 기본 문구 — 단체 발송용 공통 문구 / studentName 을 주면 개별 학생용 이름 포함
     등원 안내: [노현주 선생님의 {수업명}] 안녕하세요, {M/D(요일)} 수업 정상 등원했습니다.
     등원 확인: [노현주 선생님의 {수업명}] 안녕하세요, {M/D(요일)} 수업 아직 등원 확인되지 않아 연락드립니다. 확인 부탁드립니다. */
  function attSmsMessage(kind, cls, date, studentName) {
    var head = smsPrefixForClass(cls) + ' 안녕하세요, ' + attDateShort(date) + ' 수업';
    if (kind === 'arrive') {
      if (studentName) return head + '에 ' + studentName + ' 학생이 정상 등원했습니다.';
      return head + ' 정상 등원했습니다.';
    }
    if (studentName) return head + '에 ' + studentName + ' 학생이 아직 등원 확인되지 않아 연락드립니다. 확인 부탁드립니다.';
    return head + ' 아직 등원 확인되지 않아 연락드립니다. 확인 부탁드립니다.';
  }
  /* 출결문자 번호 — 대상 학생의 학부모 번호(parent_phone + parent_phone_2) · 중복 제거 */
  function attSmsPhones(studs) {
    var seen = {}, out = [];
    studs.forEach(function (st) {
      stParentPhones(st).forEach(function (n) { if (n && !seen[n]) { seen[n] = true; out.push(n); } });
    });
    return out;
  }
  function rerenderAttendance() {
    if (state.screen !== 'teacher') return;
    var y = window.scrollY;
    renderTeacher();
    window.scrollTo(0, y);
  }

  function renderAttendance(d) {
    var date = attCurDate();
    var studs = attSortedStudents(d);
    var cls = d['class'] || {};
    var dups = attDupMap(studs);
    var counts = attCountOf(d, date);
    var view = state.attView === 'table' ? 'table' : 'day';
    var dates = attDatesOf(d);
    var presentList = attPresentStudents(d, date);

    var dateRow = '<div class="att-date-row">' +
        '<button type="button" class="att-arrow" data-action="att-prev-day" aria-label="이전 날짜" title="이전 날짜">‹</button>' +
        '<div class="att-date-main"><b class="att-date-label" id="att-date-label">' + esc(attFmtYmd(date)) + '</b>' +
          '<span class="att-class-name" id="att-class-name">' + esc(cls.name || '') + '</span></div>' +
        '<button type="button" class="att-arrow" data-action="att-next-day" aria-label="다음 날짜" title="다음 날짜">›</button>' +
        '<input type="date" id="att-date-input" class="input att-date-input" value="' + esc(date) + '" aria-label="날짜 추가·선택">' +
      '</div>';

    var countsHtml = '<div class="att-counts" role="group" aria-label="출석 집계">' + ATT_STATUS.map(function (s) {
      return '<div class="att-count st-' + s.key + '" data-status="' + s.key + '"><span>' + s.label + '</span><b class="att-count-num" id="att-count-' + s.key + '" data-count="' + counts[s.key] + '">' + counts[s.key] + '</b></div>';
    }).join('') + '</div>';

    var actions = '<div class="att-actions">' +
        '<div class="att-actions-main">' +
          '<button type="button" class="btn att-act-all" id="att-all-present" data-action="att-all-present">전체출석</button>' +
          '<button type="button" class="btn primary att-act-save" id="att-save" data-action="att-save">저장</button>' +
          '<button type="button" class="btn ghost att-act-reset" data-action="att-reset" title="이 날짜의 출석 체크를 모두 지워요">초기화</button>' +
        '</div>' +
        '<button type="button" class="btn ghost att-view-toggle" id="att-view-toggle" data-action="att-toggle-view" aria-pressed="' + (view === 'table' ? 'true' : 'false') + '">' + (view === 'table' ? '오늘 체크' : '전체 표') + '</button>' +
      '</div>';

    var bodyHtml;
    if (view === 'table') {
      if (!dates.length) {
        bodyHtml = '<div class="att-empty" id="att-table-empty"><span>🗓️</span><p>아직 저장된 출석 기록이 없어요.<br>날짜를 골라 출석을 체크하면 여기에 날짜별로 모여요.</p></div>';
      } else {
        var thead = '<thead><tr><th class="att-sticky-col att-th-name" scope="col">학생</th>' + dates.map(function (dt) {
          var dd = attParseYmd(dt);
          var curC = dt === date ? ' is-cur' : '';
          return '<th scope="col" class="att-th-date' + curC + '" data-action="att-pick-date" data-date="' + esc(dt) + '" title="이 날짜 출석 체크로 이동">' + (dd.getMonth() + 1) + '/' + dd.getDate() + '<small>(' + WEEK[dd.getDay()] + ')</small></th>';
        }).join('') + '</tr></thead>';
        var tbody = '<tbody>' + studs.map(function (st) {
          var cells = dates.map(function (dt) {
            var r = attRowOf(d, st.id, dt);
            if (!r) return '<td class="att-td-cell"><span class="att-cell-empty">–</span></td>';
            var memo = String(r.memo || '').trim();
            var hasMemo = !!memo;
            return '<td class="att-td-cell"><button type="button" class="att-cell-btn st-' + r.status + (hasMemo ? ' has-memo' : '') + '" data-action="att-reason" data-id="' + esc(st.id) + '" data-date="' + esc(dt) + '" aria-label="' + esc(st.name + ' ' + attFmtYmd(dt) + ' ' + attStatusLabel(r.status) + (hasMemo ? ' · 사유: ' + memo : ' · 사유 입력')) + '" title="' + esc(attStatusLabel(r.status) + (hasMemo ? ' · ' + memo : ' · 눌러서 사유 입력')) + '">' + attStatusLabel(r.status) + (hasMemo ? '<i class="att-cell-dot" aria-hidden="true"></i>' : '') + '</button></td>';
          }).join('');
          var sfx = dups[st.id] ? '<small class="att-dup">' + esc(dups[st.id]) + '</small>' : '';
          return '<tr><th scope="row" class="att-sticky-col att-row-name">' + esc(st.name) + sfx + '</th>' + cells + '</tr>';
        }).join('') + '</tbody>';
        bodyHtml = '<div class="att-table-wrap" id="att-table-wrap"><table class="att-table" id="att-table">' + thead + tbody + '</table></div>' +
          '<p class="att-table-note">표의 칸을 누르면 그날 사유를 확인·수정할 수 있어요. · <b>' + dates.length + '일</b> 기록</p>';
      }
    } else if (!studs.length) {
      bodyHtml = emptyBox('이 반에 재원 학생이 없어요. 학생을 먼저 등록해 주세요.');
    } else {
      bodyHtml = '<div class="att-list" id="att-list">' + studs.map(function (st) {
        var r = attRowOf(d, st.id, date);
        var cur = r ? r.status : '';
        var memo = r ? String(r.memo || '').trim() : '';
        var sfx = dups[st.id] ? '<small class="att-dup">' + esc(dups[st.id]) + '</small>' : '';
        var pencil = r ? '<button type="button" class="att-pencil' + (memo ? ' has-memo' : '') + '" data-action="att-reason" data-id="' + esc(st.id) + '" data-date="' + esc(date) + '" aria-label="' + esc(st.name + ' 사유 입력' + (memo ? ' (저장됨)' : '')) + '" title="' + esc(memo ? ('사유: ' + memo) : '사유 입력') + '" aria-pressed="' + (memo ? 'true' : 'false') + '">✎</button>' : '';
        var btns = ATT_STATUS.map(function (s) {
          var on = cur === s.key;
          return '<button type="button" class="att-btn st-' + s.key + (on ? ' on' : '') + '" data-action="att-set" data-id="' + esc(st.id) + '" data-status="' + s.key + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(st.name + ' ' + s.label + (on ? ' (선택됨 · 다시 누르면 해제)' : '')) + '">' + s.label + '</button>';
        }).join('');
        return '<div class="att-row' + (cur ? ' is-set' : '') + '" data-id="' + esc(st.id) + '" data-status="' + esc(cur) + '">' +
          '<div class="att-who"><b>' + esc(st.name) + '</b>' + sfx + '</div>' + pencil +
          '<div class="att-btns" role="group" aria-label="' + esc(st.name + ' 출결') + '">' + btns + '</div>' +
        '</div>';
      }).join('') + '</div>';
    }

    var dock = '<div class="att-dock" id="att-dock" role="region" aria-label="출석부 하단 바"><div class="att-dock-inner">' +
        '<span class="att-total" id="att-total">총원 <b>' + studs.length + '</b>명</span>' +
        '<button type="button" class="btn att-sms-btn" id="att-home-sms" data-action="att-home-sms" data-count="' + presentList.length + '">출결문자발송</button>' +
      '</div></div>';

    return '<div class="att-wrap" id="att-panel">' +
      '<section class="att-card card" aria-label="출석부">' +
        '<div class="att-head">' + dateRow + countsHtml + actions + '</div>' +
        bodyHtml +
      '</section>' + dock +
    '</div>';
  }

  function renderAttReasonModal() {
    var ar = state.attReason;
    var d = state.teacherData || { students: [] };
    var st = (d.students || []).filter(function (s) { return s.id === ar.studentId; })[0] || { name: '' };
    var row = attRowOf(d, ar.studentId, ar.date);
    var stKey = row ? row.status : '';
    var stTxt = stKey ? attStatusLabel(stKey) : '';
    return '<div class="overlay att-reason-overlay"><div class="modal-card att-reason-card" role="dialog" aria-modal="true" aria-labelledby="att-reason-title">' +
      '<div class="att-reason-body">' +
        '<h3 class="att-reason-title" id="att-reason-title">사유를 입력하세요</h3>' +
        '<p class="att-reason-sub">' + esc(st.name) + (stTxt ? ' · <span class="att-chip-mini st-' + stKey + '">' + stTxt + '</span>' : '') + ' · ' + esc(attFmtYmd(ar.date)) + '</p>' +
        '<input class="input att-reason-input" id="att-reason-input" type="text" maxlength="120" autocomplete="off" value="' + esc(ar.text || '') + '" placeholder="예: 병원 방문, 교통 지연, 개인 사정" aria-label="사유 입력">' +
        '<div class="att-reason-actions">' +
          '<button type="button" class="btn ghost" data-action="att-reason-cancel">취소</button>' +
          '<button type="button" class="btn primary" data-action="att-reason-ok">확인</button>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* v3.5: 출결문자 종류 선택 모달 — 등원 안내(출석) | 등원 확인(미체크·결석·지각) */
  function renderAttSmsMenuModal() {
    var mn = state.attSmsMenu;
    var d = state.teacherData || { students: [] };
    var cls = d['class'] || {};
    var date = mn.date;
    var arrive = attArriveStudents(d, date);
    var pending = attPendingStudents(d, date);
    return '<div class="overlay att-sms-overlay"><div class="modal-card att-sms-menu-card" id="att-sms-menu" role="dialog" aria-modal="true" aria-labelledby="att-sms-menu-title">' +
      '<header class="modal-head"><div><p class="kicker">' + esc(attFmtYmd(date)) + ' · ' + esc(cls.name || '') + '</p><h2 id="att-sms-menu-title">출결문자 보내기</h2></div>' +
        '<button class="icon-btn" data-action="att-sms-cancel" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<p class="att-sms-lead">보낼 문자를 골라 주세요. 학부모님 번호(<b>보호자 2 포함</b> · 중복 제거)로 문자 앱을 열어요.</p>' +
        '<div class="att-sms-opts">' +
          '<button type="button" class="att-sms-opt opt-arrive" id="att-sms-opt-arrive" data-action="att-sms-pick" data-kind="arrive">' +
            '<span class="att-sms-opt-ico" aria-hidden="true">🟢</span>' +
            '<span class="att-sms-opt-main"><b>등원 안내 문자</b><small>출석 체크 <b>' + arrive.length + '명</b>에게 · 정상 등원 안내</small></span>' +
            '<span class="att-sms-opt-go" aria-hidden="true">→</span>' +
          '</button>' +
          '<button type="button" class="att-sms-opt opt-check" id="att-sms-opt-check" data-action="att-sms-pick" data-kind="check">' +
            '<span class="att-sms-opt-ico" aria-hidden="true">🟠</span>' +
            '<span class="att-sms-opt-main"><b>등원 확인 문자</b><small>미체크 · 결석 · 지각 <b>' + pending.length + '명</b>에게 · 등원 확인 안내</small></span>' +
            '<span class="att-sms-opt-go" aria-hidden="true">→</span>' +
          '</button>' +
        '</div>' +
        '<p class="att-sms-menu-note">문자 앱에서 <b>개별 발송</b>(상대방 번호 비공개)인지 꼭 확인하세요.</p>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn ghost" data-action="att-sms-cancel">닫기</button></div>' +
    '</div></div>';
  }

  /* v3.5: 출결문자 확인 모달 — 보낼 문구 미리보기 · 번호/문구 복사 · 대상 학생 리스트(개별 문자) · 한 번에 문자 앱 열기 */
  function renderAttSmsModal() {
    var sm = state.attSms;
    var arrive = sm.kind === 'arrive';
    var listHtml = sm.students.map(function (s) {
      var labels = s.labels && s.labels.length ? s.labels : s.phones;
      var ph = labels.length ? labels.join(', ') : '번호 없음';
      var btn = s.phones.length
        ? '<a class="btn tiny sms att-sms-stu-btn" href="' + esc(s.href) + '" aria-label="' + esc(s.name + ' 학부모님께 문자') + '" title="' + esc(s.name + ' · ' + ph) + '">📱 문자</a>'
        : '<span class="att-sms-stu-none">번호 없음</span>';
      return '<li class="att-sms-stu' + (s.phones.length ? '' : ' no-phone') + '" data-id="' + esc(s.id) + '">' +
        '<span class="att-sms-stu-name">' + esc(s.name) + '</span>' +
        (s.phones.length ? '<span class="att-sms-stu-phones">' + esc(ph) + '</span>' : '') +
        btn +
      '</li>';
    }).join('');
    var zeroPhone = sm.count === 0;
    var smKicker = sm.kicker || (attFmtYmd(sm.date) + (sm.className ? ' · ' + sm.className : ''));
    var smLead = sm.leadHtml || ((arrive ? '출석 체크' : '미체크·결석·지각') + ' <b>' + sm.students.length + '명</b> · 학부모님 번호 <b>' + sm.count + '건</b>(보호자 2 포함 · 중복 제거)');
    return '<div class="overlay att-sms-overlay"><div class="modal-card att-sms-card" role="dialog" aria-modal="true" aria-labelledby="att-sms-title">' +
      '<header class="modal-head"><div><p class="kicker">' + esc(smKicker) + '</p><h2 id="att-sms-title">' + esc(sm.title) + '</h2></div>' +
        '<button class="icon-btn" data-action="att-sms-cancel" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<p class="att-sms-lead">' + smLead + '</p>' +
        '<div class="att-sms-preview"><span>보낼 문구</span><p id="att-sms-preview-text">' + esc(sm.msg) + '</p></div>' +
        autoSmsBoxHtml(sm) +
        '<div class="att-sms-tools">' +
          '<button type="button" class="btn tiny ghost" id="att-sms-copy-phones" data-action="att-sms-copy-phones"' + (zeroPhone ? ' disabled' : '') + '>📋 번호 전체 복사</button>' +
          '<button type="button" class="btn tiny ghost" id="att-sms-copy-msg" data-action="att-sms-copy-msg">📄 문구 복사</button>' +
        '</div>' +
        (zeroPhone ? '<p class="att-sms-zero">학부모님 번호가 등록된 학생이 없어요. 학생 명단에서 번호를 확인해 주세요.</p>' : '') +
        '<ul class="att-sms-list" id="att-sms-list" aria-label="대상 학생">' + listHtml + '</ul>' +
        '<p class="roster-dock-warn">⚠️ 전송 전 문자 앱에서 \'개별 발송\'(상대방 번호 비공개)인지 꼭 확인하세요!</p>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn ghost" data-action="att-sms-cancel">취소</button>' +
        (zeroPhone
          ? '<button type="button" class="btn primary" id="att-sms-open" disabled>한 번에 문자 앱 열기 (학생 ' + sm.students.length + '명 · 번호 0개)</button>'
          : '<a class="btn primary" id="att-sms-open" href="' + esc(sm.href) + '" data-action="att-sms-open" data-count="' + sm.count + '" data-students="' + sm.students.length + '">한 번에 문자 앱 열기 (학생 ' + sm.students.length + '명 · 번호 ' + sm.count + '개)</a>') +
      '</div>' +
    '</div></div>';
  }

  /* 한 학생 상태 칩 토글 — 선택된 걸 다시 누르면 해제 */
  function attToggleStatus(studentId, status) {
    var d = state.teacherData;
    if (!d || !attIsStatus(status)) return;
    var st = (d.students || []).filter(function (s) { return s.id === studentId; })[0];
    if (!st) return;
    var date = attCurDate();
    var clsId = d['class'].id;
    var cur = attRowOf(d, studentId, date);
    if (cur && cur.status === status) {
      attSetLocal(d, studentId, date, null, '');
      rerenderAttendance();
      LMS.deleteAttendance(clsId, studentId, date).catch(function (err) { toast(err.message || '출석 저장에 실패했어요.'); });
      return;
    }
    var memo = cur ? (cur.memo || '') : '';
    attSetLocal(d, studentId, date, status, memo);
    rerenderAttendance();
    LMS.saveAttendance(clsId, [{ studentId: studentId, sessionDate: date, status: status, memo: memo }])
      .catch(function (err) { toast(err.message || '출석 저장에 실패했어요.'); });
  }

  function attAllPresent() {
    var d = state.teacherData;
    if (!d) return;
    var date = attCurDate();
    var studs = attSortedStudents(d);
    if (!studs.length) { toast('이 반에 재원 학생이 없어요.'); return; }
    var list = [];
    studs.forEach(function (st) {
      var cur = attRowOf(d, st.id, date);
      var memo = cur ? (cur.memo || '') : '';
      attSetLocal(d, st.id, date, 'present', memo);
      list.push({ studentId: st.id, sessionDate: date, status: 'present', memo: memo });
    });
    rerenderAttendance();
    LMS.saveAttendance(d['class'].id, list)
      .then(function () { toast('전원 출석으로 체크했어요'); })
      .catch(function (err) { toast(err.message || '출석 저장에 실패했어요.'); });
  }

  function attSaveDay() {
    var d = state.teacherData;
    if (!d) return;
    var date = attCurDate();
    var list = [];
    attSortedStudents(d).forEach(function (st) {
      var r = attRowOf(d, st.id, date);
      if (r) list.push({ studentId: st.id, sessionDate: date, status: r.status, memo: r.memo || '' });
    });
    if (!list.length) { toast('먼저 출석을 체크해 주세요'); return; }
    LMS.saveAttendance(d['class'].id, list)
      .then(function () { toast('출석부가 저장됐어요'); })
      .catch(function (err) { toast(err.message || '출석 저장에 실패했어요. 다시 시도해 주세요.'); });
  }

  function doAttReset() {
    var d = state.teacherData;
    if (!d) return;
    var date = attCurDate();
    var clsId = d['class'].id;
    d.attendance = attRowsOf(d).filter(function (a) { return !(a.classId === clsId && a.sessionDate === date); });
    rerenderAttendance();
    LMS.clearAttendanceDay(clsId, date)
      .then(function () { toast('이 날짜의 출석을 초기화했어요'); })
      .catch(function (err) { toast(err.message || '초기화에 실패했어요.'); });
  }

  function openAttReason(studentId, date) {
    var d = state.teacherData;
    if (!d) return;
    var st = (d.students || []).filter(function (s) { return s.id === studentId; })[0];
    if (!st) return;
    if (!attIsYmd(date)) date = attCurDate();
    var r = attRowOf(d, studentId, date);
    state.attReason = { studentId: studentId, date: date, text: r ? (r.memo || '') : '' };
    navPush();
    renderModal();
  }

  function closeAttReason() {
    if (!state.attReason) return;
    state.attReason = null;
    renderModal();
    navBack(1);
  }

  function doAttReasonSave() {
    var ar = state.attReason;
    if (!ar) return;
    var d = state.teacherData;
    var text = String(ar.text || '').trim();
    state.attReason = null;
    renderModal();
    navBack(1);
    if (!d) return;
    var row = attRowOf(d, ar.studentId, ar.date);
    if (!row) return;   /* 상태를 먼저 체크해야 사유가 저장돼요 */
    if (String(row.memo || '') === text) return;
    attSetLocal(d, ar.studentId, ar.date, row.status, text);
    rerenderAttendance();
    LMS.saveAttendance(d['class'].id, [{ studentId: ar.studentId, sessionDate: ar.date, status: row.status, memo: text }])
      .then(function () { toast('사유를 저장했어요'); })
      .catch(function (err) { toast(err.message || '사유 저장에 실패했어요.'); });
  }

  /* v3.5: 출결문자발송 → 종류 선택 모달(등원 안내 | 등원 확인) */
  function attOpenSmsMenu() {
    var d = state.teacherData;
    if (!d) return;
    state.attSms = null;
    state.attSmsMenu = { date: attCurDate() };
    navPush();
    renderModal();
  }

  /* v3.5: 선택한 종류의 대상 학생·번호·문구로 확인 모달 열기 (대상 0명이면 토스트) */
  function attPickSmsKind(kind) {
    var d = state.teacherData;
    if (!d || (kind !== 'arrive' && kind !== 'check')) return;
    var date = attCurDate();
    var cls = d['class'] || {};
    var clsName = cls.name || '';
    var studs = kind === 'arrive' ? attArriveStudents(d, date) : attPendingStudents(d, date);
    if (!studs.length) {
      toast(kind === 'arrive' ? '등원(출석) 체크된 학생이 없어요' : '확인할 미출석 학생이 없어요');
      return;
    }
    var phones = attSmsPhones(studs);
    /* v3.8.1: 「한 번에 문자 앱 열기」 대상이 딱 1명(보호자 2번호 포함)이면 그 학생 이름이 들어간 맞춤 문구로 */
    var msg = studs.length === 1 ? attSmsMessage(kind, cls, date, studs[0].name) : attSmsMessage(kind, cls, date);
    state.attSmsMenu = null;
    state.attSms = {
      date: date, kind: kind,
      title: kind === 'arrive' ? '등원 안내 문자' : '등원 확인 문자',
      className: clsName,
      classLabel: smsClassLabel(cls),
      autoTemplate: withClassVar(attSmsMessage(kind, cls, date, '{이름}'), cls),   /* v3.8: 자동 발송 기본 문구 ({이름}·{수업명} 치환) */
      students: studs.map(function (st) {
        var seen = {}, ps = [];
        stParentPhones(st).forEach(function (n) { if (n && !seen[n]) { seen[n] = true; ps.push(n); } });
        var pmsg = attSmsMessage(kind, cls, date, st.name);
        var labels = ps.map(function (n) { return normPhoneInput(n) || n; });
        return { id: st.id, name: st.name, phones: ps, labels: labels, msg: pmsg, href: ps.length ? smsHref(ps, pmsg) : '' };
      }),
      phones: phones, count: phones.length, href: smsHref(phones, msg), msg: msg
    };
    renderModal();
  }

  function closeAttSms() {
    if (!state.attSms && !state.attSmsMenu && !state.hwcSmsMenu) return;
    state.attSms = null;
    state.attSmsMenu = null;
    state.hwcSmsMenu = null;
    state.autoSms = null;
    renderModal();
    navBack(1);
  }

  /* ============================================================
     v3.10: 선생님 「숙제 체크」 탭 — 출석부형 제출·완성도 체크 + 숙제 문자
     — 제출 상태 3종: 온라인(online) · 오프라인(offline) · 제출 안함(missing)
     — 완성도: 채점(isGraded) · 오답(isWrongDone) · 풀이과정(hasSolution) 토글 +
       풀어온 문제량 5단계(0 / 30미만 / 50미만 / 80미만 / 100)
     — 사이트에 사진으로 제출된 submissions 는 자동으로 온라인 제출(GitHub 배지)로 보여 주고,
       「GitHub 제출 불러오기」로 public.homework_checks 에 저장합니다.
     ============================================================ */
  var HWC_STATUS = [
    { key: 'online', label: '온라인 제출', short: '온라인' },
    { key: 'offline', label: '오프라인 제출', short: '오프라인' },
    { key: 'missing', label: '제출 안함', short: '미제출' }
  ];
  var HWC_AMOUNTS = [
    { key: '0', label: '0', msg: '0%' },
    { key: 'under30', label: '30미만', msg: '30% 미만' },
    { key: 'under50', label: '50미만', msg: '50% 미만' },
    { key: 'under80', label: '80미만', msg: '80% 미만' },
    { key: '100', label: '100', msg: '100%' }
  ];
  var HWC_TG_FIELDS = [
    { key: 'isGraded', label: '채점' },
    { key: 'hasSolution', label: '풀이과정' }
  ];
  /* v3.11: 오답 3상태 — done(O) · not_done(X) · none(오답 없음) · null(미체크) */
  var HWC_WRONG_STATES = [
    { key: 'done', label: 'O' },
    { key: 'not_done', label: 'X' },
    { key: 'none', label: '오답 없음' }
  ];
  var HWC_TPL_DONE = '[노현주 선생님의 {수업명}] 안녕하세요, 어머님~^^\n{성뺀이름_이가} \'{숙제명}\'를 {제출방식}으로 잘 제출했습니다. ^^\n• 채점: {채점} / 오답: {오답} / 풀이과정: {풀이과정}\n• 문제량: {문제량}\n꼼꼼하게 챙겨 주셔서 감사합니다 :)';
  var HWC_TPL_MISSING = '[노현주 선생님의 {수업명}] {이름} 학생 {숙제명} 미제출 안내\n아직 숙제가 확인되지 않았어요. 확인 후 제출 부탁드립니다 :)';
  function hwcIsWrongState(v) { return v === 'done' || v === 'not_done' || v === 'none'; }
  /* 문자용 오답 표기 — done → O · not_done → X · none → 오답 없음 (미체크 null 도 X) */
  function hwcWrongText(v) {
    if (v === 'done') return 'O';
    if (v === 'none') return '오답 없음';
    return 'X';
  }
  function hwcStatusLabel(k) {
    for (var i = 0; i < HWC_STATUS.length; i++) if (HWC_STATUS[i].key === k) return HWC_STATUS[i].label;
    return '';
  }
  function hwcAmountItem(k) {
    for (var i = 0; i < HWC_AMOUNTS.length; i++) if (HWC_AMOUNTS[i].key === k) return HWC_AMOUNTS[i];
    return null;
  }
  function hwcAmountMsg(k) { var it = hwcAmountItem(k); return it ? it.msg : '미입력'; }
  function hwcIsAmount(k) { return !!hwcAmountItem(k); }
  function hwcIsField(f) {
    for (var i = 0; i < HWC_TG_FIELDS.length; i++) if (HWC_TG_FIELDS[i].key === f) return true;
    return false;
  }
  function hwcFilterOf(v) { return (v === 'online' || v === 'offline' || v === 'missing') ? v : 'all'; }
  function hwcRowsOf(d) { return (d && Array.isArray(d.homeworkChecks)) ? d.homeworkChecks : []; }
  function hwcRowOf(d, hwId, studentId) {
    return hwcRowsOf(d).filter(function (h) { return h.homeworkId === hwId && h.studentId === studentId; })[0] || null;
  }
  function hwcSubOf(d, hwId, studentId) {
    return (d.submissions || []).filter(function (s) { return s.assignmentId === hwId && s.studentId === studentId; })[0] || null;
  }
  /* 지금 체크 중인 숙제 — state.hwCheckHwId 가 없거나 다른 반 숙제면 가장 최근에 등록한 숙제로 */
  function hwcCurHomework(d) {
    if (!d) return null;
    var list = d.assignments || [];
    if (!list.length) return null;
    var found = list.filter(function (a) { return a.id === state.hwCheckHwId; })[0];
    if (!found) {
      found = list.slice().sort(function (x, y) {
        var cx = new Date(x.createdAt || 0).getTime() || 0, cy = new Date(y.createdAt || 0).getTime() || 0;
        return cy - cx;
      })[0] || list[list.length - 1];
      state.hwCheckHwId = found.id;
    }
    return found;
  }
  /* 유효 상태 — 저장된 체크 행이 있으면 그것, 없으면 사이트 제출 사진(submissions)을 온라인 제출(GitHub)로 자동 인식 */
  function hwcEff(d, a, st) {
    var row = hwcRowOf(d, a.id, st.id);
    if (row) {
      var ws = hwcIsWrongState(row.wrongStatus) ? row.wrongStatus : (row.isWrongDone ? 'done' : null);
      return { status: row.status, source: row.source || null, isGraded: !!row.isGraded, wrongStatus: ws, isWrongDone: ws === 'done',
        hasSolution: !!row.hasSolution, completionAmount: row.completionAmount || null, auto: false, row: row };
    }
    var sub = hwcSubOf(d, a.id, st.id);
    if (sub) {
      return { status: 'online', source: 'github', isGraded: sub.status === 'graded', wrongStatus: null, isWrongDone: false,
        hasSolution: false, completionAmount: null, auto: true, sub: sub };
    }
    return { status: '', source: null, isGraded: false, wrongStatus: null, isWrongDone: false, hasSolution: false, completionAmount: null, auto: false };
  }
  function hwcCounts(d, a) {
    var c = { total: 0, online: 0, offline: 0, missing: 0, unset: 0 };
    activeStudents(d).forEach(function (st) {
      c.total++;
      var e = hwcEff(d, a, st);
      if (e.status === 'online') c.online++;
      else if (e.status === 'offline') c.offline++;
      else if (e.status === 'missing') c.missing++;
      else c.unset++;
    });
    return c;
  }
  /* 로컬 상태(state.teacherData.homeworkChecks) 갱신 — 없으면 새 행을 만든다 */
  function hwcSetLocal(d, a, studentId, patch) {
    if (!Array.isArray(d.homeworkChecks)) d.homeworkChecks = [];
    var cur = hwcRowOf(d, a.id, studentId);
    var now = new Date().toISOString();
    if (!cur) {
      cur = {
        id: 'hwc-local-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        classId: d['class'].id, homeworkId: a.id, studentId: studentId,
        status: '', source: null, isGraded: false, wrongStatus: null, isWrongDone: false, hasSolution: false,
        completionAmount: null, memo: '', checkedBy: 'teacher', updatedAt: now
      };
      d.homeworkChecks.push(cur);
    }
    Object.keys(patch || {}).forEach(function (k) { cur[k] = patch[k]; });
    cur.updatedAt = now;
    return cur;
  }
  function hwcIsMissingTableErr(err) {
    var s = String(((err && (err.message || err.detail || '')) || '') + ' ' + ((err && err.detail) || ''));
    return !!(err && (err.status === 404 || /PGRST205|PGRST202|does not exist|Could not find the table|schema cache/i.test(s)));
  }
  function hwcHandleSaveErr(d, err) {
    if (hwcIsMissingTableErr(err)) {
      if (d) d.hwChecksSupported = false;
      rerenderHomeworkCheck();
      toast('숙제 체크 저장소가 아직 준비되지 않았어요 — 지금은 이 화면에만 임시 저장됩니다.');
    } else {
      toast((err && err.message) || '숙제 체크 저장에 실패했어요.');
    }
  }
  function hwcPersist(d, rows) {
    if (!d || !rows || !rows.length) return Promise.resolve();
    if (d.hwChecksSupported === false) return Promise.resolve();
    return LMS.saveHomeworkChecks(d['class'].id, rows).catch(function (err) { hwcHandleSaveErr(d, err); });
  }
  function rerenderHomeworkCheck() {
    if (state.screen !== 'teacher') return;
    var y = window.scrollY;
    renderTeacher();
    window.scrollTo(0, y);
  }
  /* 제출 상태 버튼 — 같은 상태를 다시 누르면 해제(체크 행 삭제) */
  function hwcSetStatus(studentId, status) {
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a || !hwcStatusLabel(status)) return;
    var st = (d.students || []).filter(function (s) { return s.id === studentId; })[0];
    if (!st) return;
    var row = hwcRowOf(d, a.id, studentId);
    var eff = hwcEff(d, a, st);
    if (row && row.status === status) {
      d.homeworkChecks = hwcRowsOf(d).filter(function (r) { return !(r.homeworkId === a.id && r.studentId === studentId); });
      rerenderHomeworkCheck();
      if (d.hwChecksSupported !== false) {
        LMS.deleteHomeworkCheck(d['class'].id, a.id, studentId).catch(function (err) { hwcHandleSaveErr(d, err); });
      }
      return;
    }
    var patch;
    if (row) {
      patch = { status: status, source: status === 'offline' ? 'offline' : (status === 'online' ? ((row.source === 'lms' || row.source === 'github') ? row.source : null) : null) };
    } else if (eff.auto) {
      patch = { status: status, source: status === 'online' ? 'github' : (status === 'offline' ? 'offline' : null),
        isGraded: eff.isGraded, wrongStatus: null, isWrongDone: false, hasSolution: false, completionAmount: null };
    } else {
      patch = { status: status, source: status === 'offline' ? 'offline' : null };
    }
    var next = hwcSetLocal(d, a, studentId, patch);
    rerenderHomeworkCheck();
    hwcPersist(d, [next]);
  }
  /* 숙제 완성도 ①채점 ③풀이과정 — 토글 (②오답 3상태는 hwcSetWrong) */
  function hwcToggleField(studentId, field) {
    if (!hwcIsField(field)) return;
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a) return;
    var st = (d.students || []).filter(function (s) { return s.id === studentId; })[0];
    if (!st) return;
    var eff = hwcEff(d, a, st);
    if (eff.status !== 'online' && eff.status !== 'offline') return;
    var row = hwcRowOf(d, a.id, studentId);
    var patch = {};
    if (!row) {
      patch = { status: eff.status, source: eff.source, isGraded: eff.isGraded, wrongStatus: eff.wrongStatus, hasSolution: eff.hasSolution, completionAmount: null };
    }
    patch[field] = !eff[field];
    var next = hwcSetLocal(d, a, studentId, patch);
    rerenderHomeworkCheck();
    hwcPersist(d, [next]);
  }
  /* v3.11: 숙제 완성도 ②오답 3상태 — O(done) · X(not_done) · 오답 없음(none). 같은 걸 다시 누르면 해제(null) */
  function hwcSetWrong(studentId, status) {
    if (!hwcIsWrongState(status)) return;
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a) return;
    var st = (d.students || []).filter(function (s) { return s.id === studentId; })[0];
    if (!st) return;
    var eff = hwcEff(d, a, st);
    if (eff.status !== 'online' && eff.status !== 'offline') return;
    var row = hwcRowOf(d, a.id, studentId);
    var nextVal = (eff.wrongStatus === status) ? null : status;
    var patch = {};
    if (!row) {
      patch = { status: eff.status, source: eff.source, isGraded: eff.isGraded, wrongStatus: eff.wrongStatus, hasSolution: eff.hasSolution, completionAmount: null };
    }
    patch.wrongStatus = nextVal;
    patch.isWrongDone = nextVal === 'done';
    var next = hwcSetLocal(d, a, studentId, patch);
    rerenderHomeworkCheck();
    hwcPersist(d, [next]);
  }
  /* 숙제 완성도 ④풀어온 문제량 — 5단계 (선택된 걸 다시 누르면 해제) */
  function hwcSetAmount(studentId, key) {
    if (key !== '' && key != null && !hwcIsAmount(key)) return;
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a) return;
    var st = (d.students || []).filter(function (s) { return s.id === studentId; })[0];
    if (!st) return;
    var eff = hwcEff(d, a, st);
    if (eff.status !== 'online' && eff.status !== 'offline') return;
    var row = hwcRowOf(d, a.id, studentId);
    var nextVal = (eff.completionAmount === key) ? null : key;
    var patch = {};
    if (!row) {
      patch = { status: eff.status, source: eff.source, isGraded: eff.isGraded, wrongStatus: eff.wrongStatus, hasSolution: eff.hasSolution, completionAmount: null };
    }
    patch.completionAmount = nextVal || null;
    var next = hwcSetLocal(d, a, studentId, patch);
    rerenderHomeworkCheck();
    hwcPersist(d, [next]);
  }
  /* 「GitHub 제출 불러오기」 — 사이트에 사진으로 제출된 학생을 online + source 'github' 로 반영 (채점 끝난 제출은 채점 O) */
  function hwcSyncFromSubmissions(opts) {
    opts = opts || {};
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a) return;
    var changed = [];
    activeStudents(d).forEach(function (st) {
      var sub = hwcSubOf(d, a.id, st.id);
      if (!sub) return;
      var row = hwcRowOf(d, a.id, st.id);
      var graded = sub.status === 'graded';
      var needOnline = !row || row.status !== 'online' || (graded && !row.isGraded);
      if (!needOnline) return;
      var patch;
      if (!row) patch = { status: 'online', source: 'github', isGraded: graded, wrongStatus: null, isWrongDone: false, hasSolution: false, completionAmount: null };
      else patch = { status: 'online', source: row.source === 'lms' ? 'lms' : 'github', isGraded: !!row.isGraded || graded };
      changed.push(hwcSetLocal(d, a, st.id, patch));
    });
    if (!changed.length) {
      if (!opts.silent) toast('GitHub 제출로 새로 반영할 학생이 없어요');
      return;
    }
    rerenderHomeworkCheck();
    hwcPersist(d, changed);
    if (!opts.silent) toast('GitHub 온라인 제출 ' + changed.length + '명을 반영했어요');
  }
  /* 저장 버튼 — 이 숙제의 체크 행을 한 번에 다시 저장 */
  function hwcSaveAll() {
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a) return;
    var idSet = activeIdSet(d);
    var rows = hwcRowsOf(d).filter(function (r) { return r.homeworkId === a.id && idSet[r.studentId]; });
    if (!rows.length) { toast('먼저 학생의 제출 상태를 체크해 주세요'); return; }
    if (d.hwChecksSupported === false) { toast('지금은 이 화면에만 임시로 저장돼 있어요. 새로고침하면 사라져요.'); return; }
    LMS.saveHomeworkChecks(d['class'].id, rows)
      .then(function () { toast('숙제 체크가 저장됐어요'); })
      .catch(function (err) { hwcHandleSaveErr(d, err); });
  }
  /* ---------- v3.10: 숙제 문자 (반별 말머리 · 확인 안내 / 미제출 안내) ---------- */
  /* v3.11: 한글 이름에 받침에 맞는 조사를 붙입니다 — givenNameWithParticle('김민준', '이/가') → '민준이'
     · 3글자 이상이면 첫 글자(성)를 떼고 이름만 · 두 글자(성+외자 이름)도 성을 떼어 한 글자 이름으로
     · 복성(남궁·황보·제갈·선우 …)은 두 글자를 성으로 보고 나머지를 이름으로 · 한 글자(외자)는 그대로
     · 받침이 있으면 '이' / 없으면 '가' (을/를 · 은/는 · 과/와 · (으)로 도 같은 규칙) */
  var KOREAN_COMPOUND_SURNAMES = ['남궁', '황보', '제갈', '선우', '독고', '사공', '서문', '동방', '어금', '망절'];
  function givenNameWithParticle(fullName, particle) {
    var name = String(fullName || '').trim().replace(/\s+/g, '');
    if (!name) return '';
    var given = name;
    if (name.length >= 3 && KOREAN_COMPOUND_SURNAMES.indexOf(name.slice(0, 2)) !== -1) given = name.slice(2);
    else if (name.length >= 2) given = name.slice(1);
    var last = given.charAt(given.length - 1);
    var code = last.charCodeAt(0);
    var isHangul = code >= 0xAC00 && code <= 0xD7A3;
    var hasFinal = isHangul ? ((code - 0xAC00) % 28 !== 0) : false;
    var sets = {
      '이/가': hasFinal ? '이' : '가',
      '을/를': hasFinal ? '을' : '를',
      '은/는': hasFinal ? '은' : '는',
      '과/와': hasFinal ? '과' : '와',
      '으로/로': (hasFinal && (code - 0xAC00) % 28 !== 8) ? '으로' : '로'
    };
    return given + (sets[particle || '이/가'] || sets['이/가']);
  }
  function hwcStatusText(eff) {
    if (eff.status === 'online') return '온라인 제출';
    if (eff.status === 'offline') return '오프라인 제출';
    return '제출 안함';
  }
  function hwcSmsVars(a, eff, st) {
    return {
      '숙제명': a.title,
      '성뺀이름_이가': givenNameWithParticle(st ? st.name : '', '이/가'),
      '제출': hwcStatusText(eff),
      '제출방식': eff.status === 'offline' ? '오프라인' : '온라인',
      '채점': eff.isGraded ? 'O' : 'X',
      '오답': hwcWrongText(eff.wrongStatus),
      '풀이과정': eff.hasSolution ? 'O' : 'X',
      '문제량': eff.completionAmount ? hwcAmountMsg(eff.completionAmount) : '미입력'
    };
  }
  function hwcSmsPersonal(a, cls, st, eff) {
    if (!eff.status || eff.status === 'missing') {
      return smsPrefixForClass(cls) + ' ' + st.name + ' 학생 ' + a.title + ' 미제출 안내\n아직 숙제가 확인되지 않았어요. 확인 후 제출 부탁드립니다 :)';
    }
    var how = eff.status === 'offline' ? '오프라인' : '온라인';
    var lines = [smsPrefixForClass(cls) + ' 안녕하세요, 어머님~^^'];
    lines.push(givenNameWithParticle(st.name, '이/가') + " '" + a.title + "'를 " + how + '으로 잘 제출했습니다. ^^');
    lines.push('• 채점: ' + (eff.isGraded ? 'O' : 'X') + ' / 오답: ' + hwcWrongText(eff.wrongStatus) + ' / 풀이과정: ' + (eff.hasSolution ? 'O' : 'X'));
    lines.push('• 문제량: ' + (eff.completionAmount ? hwcAmountMsg(eff.completionAmount) : '미입력'));
    lines.push('꼼꼼하게 챙겨 주셔서 감사합니다 :)');
    return lines.join('\n');
  }
  /* 여러 학생 「한 번에 문자 앱 열기」 공통 문구 (이름 없는 공통 안내) */
  function hwcSmsCommon(kind, a, cls) {
    if (kind === 'missing') return smsPrefixForClass(cls) + " 안녕하세요, '" + a.title + "' 숙제가 아직 확인되지 않았어요. 확인 후 제출 부탁드립니다 :)";
    return smsPrefixForClass(cls) + " 안녕하세요, '" + a.title + "' 숙제 제출 확인했습니다. 꼼꼼하게 챙겨 주셔서 감사합니다 :)";
  }
  function hwcOpenSmsMenu() {
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a) return;
    state.attSms = null;
    state.hwcSmsMenu = { homeworkId: a.id };
    navPush();
    renderModal();
  }
  /* kind: 'done'(온라인·오프라인 제출 확인) | 'missing'(제출 안함) | 'one'(학생 1명) */
  function hwcSmsOpen(kind, studentId) {
    var d = state.teacherData;
    var a = hwcCurHomework(d);
    if (!d || !a) return;
    var cls = d['class'] || {};
    var studs = activeStudents(d);
    var targets = [];
    if (kind === 'one') {
      var st = studs.filter(function (s) { return s.id === studentId; })[0];
      if (!st) return;
      targets.push({ st: st, eff: hwcEff(d, a, st) });
    } else {
      studs.forEach(function (s) {
        var e = hwcEff(d, a, s);
        if (kind === 'missing' ? e.status === 'missing' : (e.status === 'online' || e.status === 'offline')) targets.push({ st: s, eff: e });
      });
    }
    if (!targets.length) {
      toast(kind === 'missing' ? '제출 안함으로 체크된 학생이 없어요' : '온라인·오프라인 제출로 체크된 학생이 없어요');
      return;
    }
    var tkind = kind === 'done' ? 'done' : (kind === 'missing' ? 'missing' : ((targets[0].eff.status === 'online' || targets[0].eff.status === 'offline') ? 'done' : 'missing'));
    var phones = attSmsPhones(targets.map(function (t) { return t.st; }));
    var students = targets.map(function (t) {
      var seen = {}, ps = [];
      stParentPhones(t.st).forEach(function (n) { if (n && !seen[n]) { seen[n] = true; ps.push(n); } });
      var pmsg = hwcSmsPersonal(a, cls, t.st, t.eff);
      var labels = ps.map(function (n) { return normPhoneInput(n) || n; });
      return { id: t.st.id, name: t.st.name, phones: ps, labels: labels, msg: pmsg, href: ps.length ? smsHref(ps, pmsg) : '', vars: hwcSmsVars(a, t.eff, t.st) };
    });
    var msg = students.length === 1 ? students[0].msg : hwcSmsCommon(tkind, a, cls);
    var statusTxt = tkind === 'missing' ? '미제출' : '제출 확인';
    state.hwcSmsMenu = null;
    state.attSms = {
      kind: 'hwc-' + tkind,
      kicker: (cls.name || '') + ' · 숙제 체크 · ' + statusTxt,
      title: tkind === 'missing' ? '숙제 미제출 안내 문자' : '숙제 제출 확인 문자',
      className: cls.name || '',
      classLabel: smsClassLabel(cls),
      leadHtml: statusTxt + ' <b>' + students.length + '명</b> · 학부모님 번호 <b>' + phones.length + '건</b>(보호자 2 포함 · 중복 제거)',
      date: attCurDate(),
      autoTemplate: tkind === 'missing' ? HWC_TPL_MISSING : HWC_TPL_DONE,
      extraOf: function (list) { return (list && list[0] && list[0].vars) || {}; },
      students: students,
      phones: phones, count: phones.length, href: smsHref(phones, msg), msg: msg
    };
    renderModal();
  }
  function closeHwcSms() {
    if (!state.hwcSmsMenu && !state.attSms) return;
    state.hwcSmsMenu = null;
    state.attSms = null;
    state.autoSms = null;
    renderModal();
    navBack(1);
  }
  function renderHwcSmsMenuModal() {
    var mn = state.hwcSmsMenu;
    var d = state.teacherData || { students: [], assignments: [] };
    var cls = d['class'] || {};
    var a = (d.assignments || []).filter(function (x) { return x.id === mn.homeworkId; })[0];
    if (!a) return '';
    var c = hwcCounts(d, a);
    var doneN = c.online + c.offline;
    return '<div class="overlay att-sms-overlay"><div class="modal-card att-sms-menu-card" id="hwc-sms-menu" role="dialog" aria-modal="true" aria-labelledby="hwc-sms-menu-title">' +
      '<header class="modal-head"><div><p class="kicker">' + esc(cls.name || '') + ' · 숙제 체크</p><h2 id="hwc-sms-menu-title">숙제 문자 보내기</h2></div>' +
        '<button class="icon-btn" data-action="hwc-sms-cancel" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<p class="att-sms-lead"><b>' + esc(a.title) + '</b> — 보낼 문자를 골라 주세요. 학부모님 번호(<b>보호자 2 포함</b> · 중복 제거)로 문자 앱을 열어요.</p>' +
        '<div class="att-sms-opts">' +
          '<button type="button" class="att-sms-opt opt-arrive" id="hwc-sms-opt-done" data-action="hwc-sms-pick" data-group="done">' +
            '<span class="att-sms-opt-ico" aria-hidden="true">🟢</span>' +
            '<span class="att-sms-opt-main"><b>제출 확인 문자</b><small>온라인·오프라인 제출 <b>' + doneN + '명</b>에게 · 제출·채점·오답·풀이과정·문제량 요약</small></span>' +
            '<span class="att-sms-opt-go" aria-hidden="true">→</span>' +
          '</button>' +
          '<button type="button" class="att-sms-opt opt-check" id="hwc-sms-opt-missing" data-action="hwc-sms-pick" data-group="missing">' +
            '<span class="att-sms-opt-ico" aria-hidden="true">🟠</span>' +
            '<span class="att-sms-opt-main"><b>미제출 안내 문자</b><small>제출 안함 <b>' + c.missing + '명</b>에게 · 아직 확인되지 않았다는 안내</small></span>' +
            '<span class="att-sms-opt-go" aria-hidden="true">→</span>' +
          '</button>' +
        '</div>' +
        '<p class="att-sms-menu-note">문자 앱에서 <b>개별 발송</b>(상대방 번호 비공개)인지 꼭 확인하세요.</p>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn ghost" data-action="hwc-sms-cancel">닫기</button></div>' +
    '</div></div>';
  }
  function hwcRowHtml(d, a, st, eff, dups) {
    var sfx = dups[st.id] ? '<small class="att-dup">' + esc(dups[st.id]) + '</small>' : '';
    var badge = '';
    if (eff.status === 'online') {
      if (eff.source === 'github') badge = '<span class="hwc-badge src-github" title="사이트에 온라인으로 제출된 사진">GitHub 제출</span>';
      else if (eff.source === 'lms') badge = '<span class="hwc-badge src-lms" title="LMS에 온라인으로 제출됨">LMS 제출</span>';
    }
    var btns = HWC_STATUS.map(function (s) {
      var on = eff.status === s.key;
      return '<button type="button" class="hwc-btn st-' + s.key + (on ? ' on' : '') + '" data-action="hwc-set" data-id="' + esc(st.id) + '" data-status="' + s.key + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(st.name + ' ' + s.label + (on ? ' (선택됨 · 다시 누르면 해제)' : '')) + '">' + s.label + '</button>';
    }).join('');
    var smsBtn = '<button type="button" class="btn tiny sms hwc-sms-btn" data-action="hwc-sms-one" data-id="' + esc(st.id) + '" aria-label="' + esc(st.name + ' 학부모님께 숙제 문자 보내기') + '" title="학부모님 번호로 숙제 문자 보내기">📱 문자</button>';
    var comp = '';
    if (eff.status === 'online' || eff.status === 'offline') {
      var tgs = HWC_TG_FIELDS.map(function (f) {
        var on = !!eff[f.key];
        return '<button type="button" class="hwc-tg' + (on ? ' on' : '') + '" data-action="hwc-toggle" data-id="' + esc(st.id) + '" data-field="' + f.key + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(st.name + ' ' + f.label + (on ? ' O (다시 누르면 해제)' : ' 미완료 (누르면 O)')) + '"><span>' + f.label + '</span><i class="hwc-tg-mark">' + (on ? 'O' : '–') + '</i></button>';
      }).join('');
      var wrongBtns = HWC_WRONG_STATES.map(function (w) {
        var on = eff.wrongStatus === w.key;
        return '<button type="button" class="hwc-wrong-btn w-' + w.key + (on ? ' on' : '') + '" data-action="hwc-wrong" data-id="' + esc(st.id) + '" data-wrong="' + w.key + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(st.name + ' 오답 ' + w.label + (on ? ' (선택됨 · 다시 누르면 해제)' : '')) + '">' + w.label + '</button>';
      }).join('');
      var amts = HWC_AMOUNTS.map(function (m) {
        var on = eff.completionAmount === m.key;
        return '<button type="button" class="hwc-amt-btn' + (on ? ' on' : '') + '" data-action="hwc-amount" data-id="' + esc(st.id) + '" data-amount="' + m.key + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(st.name + ' 풀어온 문제량 ' + m.label + (on ? ' (선택됨 · 다시 누르면 해제)' : '')) + '">' + m.label + '</button>';
      }).join('');
      comp = '<div class="hwc-comp" id="hwc-comp-' + esc(st.id) + '" data-id="' + esc(st.id) + '">' +
        '<div class="hwc-comp-head"><span class="hwc-comp-title">숙제 완성도</span>' + (eff.auto ? '<span class="hwc-auto-note">제출 사진에서 자동 확인</span>' : '') + '</div>' +
        '<div class="hwc-tgs hwc-tgs-2" role="group" aria-label="' + esc(st.name + ' 숙제 완성도') + '">' + tgs + '</div>' +
        '<div class="hwc-wrong" id="hwc-wrong-' + esc(st.id) + '" role="group" aria-label="' + esc(st.name + ' 오답') + '">' +
          '<span class="hwc-wrong-label">오답</span>' +
          '<div class="hwc-wrong-btns">' + wrongBtns + '</div>' +
        '</div>' +
        '<div class="hwc-amt" role="group" aria-label="' + esc(st.name + ' 풀어온 문제량') + '">' +
          '<span class="hwc-amt-label">풀어온 문제량</span>' +
          '<div class="hwc-amt-btns">' + amts + '</div>' +
        '</div>' +
      '</div>';
    }
    return '<div class="hwc-row' + (eff.status ? ' is-set st-' + eff.status : '') + '" data-id="' + esc(st.id) + '" data-status="' + esc(eff.status) + '" data-source="' + esc(eff.source || '') + '" data-auto="' + (eff.auto ? '1' : '0') + '" data-wrong="' + esc(eff.wrongStatus || '') + '">' +
      '<div class="hwc-row-top">' +
        '<div class="hwc-who"><b>' + esc(st.name) + '</b>' + sfx + badge + '</div>' +
        smsBtn +
      '</div>' +
      '<div class="hwc-btns" role="group" aria-label="' + esc(st.name + ' 제출 상태') + '">' + btns + '</div>' +
      comp +
    '</div>';
  }
  function renderHomeworkCheck(d) {
    var cls = d['class'] || {};
    var studs = activeStudents(d);
    var a = hwcCurHomework(d);
    var dups = attDupMap(studs);
    var filter = hwcFilterOf(state.hwCheckFilter);
    var newBtn = '<button type="button" class="btn hwc-new-btn" id="hwc-new-hw" data-action="hwc-new-hw" title="이 반에 새 숙제를 등록해요">＋ 새 숙제</button>';
    if (!a) {
      return '<div class="hwc-wrap" id="hwc-panel">' +
        '<section class="hwc-card card" aria-label="숙제 체크">' +
          '<div class="hwc-head"><div class="hwc-hw-row"><span class="hwc-hw-label">숙제</span><span class="hwc-empty-title">등록된 숙제가 없어요</span>' + newBtn + '</div></div>' +
          emptyBox('이 반에 아직 숙제가 없어요. [＋ 새 숙제]로 첫 숙제를 만들면 여기서 제출·완성도를 체크할 수 있어요.') +
        '</section></div>';
    }
    var c = hwcCounts(d, a);
    var opts = (d.assignments || []).map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === a.id ? ' selected' : '') + '>' + esc(x.title) + (x.dueAt ? ' · 마감 ' + esc(dueDateShort(x.dueAt)) : '') + '</option>';
    }).join('');
    var due = dueDateShort(a.dueAt);
    var countsHtml = '<div class="hwc-counts" role="group" aria-label="숙제 제출 집계">' +
        '<div class="hwc-count c-total" data-status="total"><span>전체</span><b class="hwc-count-num" id="hwc-count-total">' + c.total + '</b></div>' +
        '<div class="hwc-count c-online" data-status="online"><span>온라인</span><b class="hwc-count-num" id="hwc-count-online">' + c.online + '</b></div>' +
        '<div class="hwc-count c-offline" data-status="offline"><span>오프라인</span><b class="hwc-count-num" id="hwc-count-offline">' + c.offline + '</b></div>' +
        '<div class="hwc-count c-missing" data-status="missing"><span>미제출</span><b class="hwc-count-num" id="hwc-count-missing">' + c.missing + '</b></div>' +
      '</div>' + (c.unset ? '<p class="hwc-unset-note" id="hwc-unset-note">아직 체크 안 함 <b>' + c.unset + '</b>명</p>' : '');
    var chips = '<div class="hwc-chips" role="tablist" aria-label="제출 상태 필터">' + [['all', '전체', c.total], ['online', '온라인', c.online], ['offline', '오프라인', c.offline], ['missing', '미제출', c.missing]].map(function (f) {
      var on = filter === f[0];
      return '<button type="button" role="tab" class="hwc-chip' + (on ? ' on' : '') + '" id="hwc-filter-' + f[0] + '" data-action="hwc-filter" data-filter="' + f[0] + '" aria-selected="' + (on ? 'true' : 'false') + '">' + f[1] + ' <small>' + f[2] + '</small></button>';
    }).join('') + '</div>';
    var tools = '<div class="hwc-tools">' +
        '<button type="button" class="btn hwc-sync-btn" id="hwc-sync" data-action="hwc-sync" title="사이트에 사진으로 제출된 학생을 온라인 제출(GitHub)로 자동 반영">🔄 GitHub 제출 불러오기</button>' +
        '<button type="button" class="btn primary hwc-save-btn" id="hwc-save" data-action="hwc-save">저장</button>' +
      '</div>';
    var head = '<div class="hwc-head">' +
        '<div class="hwc-hw-row">' +
          '<label class="hwc-hw-label" for="hwc-hw-select">숙제</label>' +
          '<select id="hwc-hw-select" class="input hwc-hw-select" aria-label="숙제 선택">' + opts + '</select>' +
          newBtn +
        '</div>' +
        '<p class="hwc-hw-meta"><b class="hwc-class-name" id="hwc-class-name">' + esc(cls.name || '') + '</b>' + (due ? ' · 마감 ' + esc(due) : '') + (a.required ? ' · [필수]' : ' · [선택]') + '</p>' +
        countsHtml +
        '<p class="hwc-summary" id="hwc-summary">전체 <b>' + c.total + '</b> · 온라인 <b>' + c.online + '</b> · 오프라인 <b>' + c.offline + '</b> · 미제출 <b>' + c.missing + '</b></p>' +
        chips + tools +
      '</div>';
    var body;
    if (!studs.length) {
      body = emptyBox('이 반에 재원 학생이 없어요. 학생을 먼저 등록해 주세요.');
    } else {
      var entries = studs.map(function (st) { return { st: st, eff: hwcEff(d, a, st) }; });
      var shown = entries.filter(function (en) { return filter === 'all' || en.eff.status === filter; });
      if (!shown.length) {
        var emptyMsg = filter === 'online' ? '온라인 제출로 체크된 학생이 없어요.'
          : filter === 'offline' ? '오프라인 제출로 체크된 학생이 없어요.'
          : filter === 'missing' ? '제출 안함으로 체크된 학생이 없어요.'
          : '이 반에 재원 학생이 없어요.';
        body = '<div class="att-empty" id="hwc-empty"><span>📭</span><p>' + emptyMsg + '</p></div>';
      } else {
        body = '<div class="hwc-list" id="hwc-list">' + shown.map(function (en) { return hwcRowHtml(d, a, en.st, en.eff, dups); }).join('') + '</div>';
      }
    }
    var dock = '<div class="att-dock hwc-dock" id="hwc-dock" role="region" aria-label="숙제 체크 하단 바"><div class="att-dock-inner">' +
        '<span class="att-total" id="hwc-total">총원 <b>' + studs.length + '</b>명 · 체크 <b id="hwc-checked-count">' + (c.online + c.offline + c.missing) + '</b>명</span>' +
        '<button type="button" class="btn att-sms-btn" id="hwc-sms-all" data-action="hwc-sms-all">숙제 문자 발송</button>' +
      '</div></div>';
    var dbNote = d.hwChecksSupported === false
      ? '<p class="hwc-db-note" id="hwc-db-note">⚠️ 숙제 체크 저장소(homework_checks)가 아직 준비되지 않아 지금은 이 화면에만 임시로 저장돼요. 새로고침하면 사라져요.</p>'
      : '';
    return '<div class="hwc-wrap" id="hwc-panel">' +
      '<section class="hwc-card card" aria-label="숙제 체크">' +
        head + dbNote + body +
      '</section>' + dock +
    '</div>';
  }
  /* ============================================================
     v3.11: 선생님 「문자 내역」 탭 — public.sms_logs 발송 기록
     — 발송 시각 · 받는 학생 · 유형 배지(출결/숙제/시험/보고서/안내/기타) · SMS/LMS 배지 ·
       비용(18원/45원) · 상태(발송완료/실패) · 본문 전문(펼치기/복사)
     — 번호는 가운데 마스킹(010-****-1234) · 이번 달 총 N건 · 약 X원 · 솔라피 콘솔 열기
     ============================================================ */
  var SML_CATS = [
    { key: 'attendance', label: '출결' },
    { key: 'homework', label: '숙제' },
    { key: 'exam', label: '시험' },
    { key: 'report', label: '보고서' },
    { key: 'notice', label: '안내' },
    { key: 'other', label: '기타' }
  ];
  function smlCatLabel(k) {
    for (var i = 0; i < SML_CATS.length; i++) if (SML_CATS[i].key === k) return SML_CATS[i].label;
    return '기타';
  }
  function smlRowsOf(d) {
    var list = (d && Array.isArray(d.smsLogs)) ? d.smsLogs.slice() : [];
    return list.sort(function (a, b) { return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(); });
  }
  function smlMaskDisplay(raw) {
    var s = String(raw || '');
    if (s.indexOf('****') !== -1) return s;
    var dg = digitsOnly(s);
    if (dg.length < 7) return s || '***';
    return dg.slice(0, 3) + '-****-' + dg.slice(-4);
  }
  function smlTimeFmt(iso) {
    var dt = new Date(iso);
    if (!iso || isNaN(dt.getTime())) return '-';
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    return (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + p2(dt.getHours()) + ':' + p2(dt.getMinutes());
  }
  function smlMonthSummary(rows) {
    var now = new Date();
    var ym = now.getFullYear() + '-' + now.getMonth();
    var count = 0, cost = 0;
    (rows || []).forEach(function (r) {
      var dt = new Date(r.createdAt || 0);
      if (!r.createdAt || isNaN(dt.getTime())) return;
      if ((dt.getFullYear() + '-' + dt.getMonth()) !== ym) return;
      count++;
      cost += Number(r.costWon) || 0;
    });
    return { count: count, cost: cost };
  }
  function smlRowHtml(l) {
    var cat = l.category || 'other';
    var typ = (l.msgType === 'LMS' || l.msgType === 'MMS') ? l.msgType : 'SMS';
    var statusCls = l.status === 'failed' ? 'failed' : (l.status === 'dry_run' ? 'dry' : 'sent');
    var statusTxt = l.status === 'failed' ? '실패' : (l.status === 'dry_run' ? '미리보기' : '발송완료');
    var cost = wonFmt(l.costWon || 0) + '원';
    return '<article class="sml-row st-' + statusCls + '" data-id="' + esc(l.id || '') + '" data-cat="' + esc(cat) + '" data-status="' + esc(l.status || 'sent') + '">' +
      '<div class="sml-row-top">' +
        '<div class="sml-who"><b>' + esc(l.studentName || '학생') + '</b><small class="sml-phone">' + esc(smlMaskDisplay(l.recipientPhone)) + '</small></div>' +
        '<time class="sml-time">' + esc(smlTimeFmt(l.createdAt)) + '</time>' +
      '</div>' +
      '<div class="sml-badges">' +
        '<span class="sml-badge cat cat-' + esc(cat) + '">' + esc(smlCatLabel(cat)) + '</span>' +
        '<span class="sml-badge type ' + (typ === 'SMS' ? 'is-sms' : 'is-lms') + '">' + esc(typ) + '</span>' +
        '<span class="sml-badge cost">' + esc(cost) + '</span>' +
        '<span class="sml-badge status ' + statusCls + '">' + statusTxt + '</span>' +
      '</div>' +
      '<details class="sml-details"><summary>본문 보기</summary><p class="sml-msg">' + esc(l.message || '') + '</p></details>' +
      '<div class="sml-actions"><button type="button" class="btn tiny ghost sml-copy" data-action="sml-copy" data-id="' + esc(l.id || '') + '">본문 복사</button></div>' +
    '</article>';
  }
  function renderSmsLogs(d) {
    var cls = d['class'] || {};
    var rows = smlRowsOf(d);
    var ms = smlMonthSummary(rows);
    var html = '';
    if (d.smsLogsSupported === false) {
      html += '<p class="sml-db-note" id="sml-db-note">⚠️ 문자 발송 내역 저장소(sms_logs)가 아직 연결되지 않았어요 — SQL 마이그레이션을 적용하면 자동으로 기록됩니다.</p>';
    }
    if (!rows.length) {
      html += '<div class="att-empty" id="sml-empty"><span>📭</span><p>아직 문자 발송 내역이 없어요. 숙제·출결·시험 문자를 ⚡ 자동 발송하면 여기에 자동으로 쌓여요.</p></div>';
    } else {
      html += '<div class="sml-list" id="sml-list">' + rows.map(smlRowHtml).join('') + '</div>';
    }
    return '<div class="sml-wrap" id="sml-panel">' +
      '<section class="sml-card card" aria-label="문자 내역">' +
        '<div class="sml-head">' +
          '<div class="sml-title-row"><h2 class="sml-title">문자 내역</h2>' +
            '<a class="sml-console-link" id="sml-console-link" href="https://console.solapi.com" target="_blank" rel="noopener noreferrer">솔라피 콘솔 열기 ↗</a></div>' +
          '<p class="sml-class-name"><b>' + esc(cls.name || '') + '</b> · 선생님 화면 자동 발송 기록</p>' +
          '<div class="sml-chips" role="group" aria-label="이번 달 문자 발송 요약">' +
            '<span class="sml-chip c-month" id="sml-month-chip">이번 달 총 <b id="sml-month-count">' + ms.count + '</b>건 · 약 <b id="sml-month-cost">' + wonFmt(ms.cost) + '</b>원</span>' +
            '<span class="sml-chip c-total">전체 <b id="sml-total-count">' + rows.length + '</b>건</span>' +
          '</div>' +
        '</div>' +
        html +
      '</section>' +
    '</div>';
  }
  function smlCopy(id) {
    var l = smlRowsOf(state.teacherData).filter(function (x) { return x.id === id; })[0];
    if (!l) return;
    copyText(l.message || '').then(function (ok) { toast(ok ? '문자 본문을 복사했어요' : '복사에 실패했어요. 다시 눌러 주세요.'); });
  }


  /* ---------- v3.6: 숙제·시험 제출/응시 상태 필터 + 단체 문자 ---------- */
  /* 숙제 패널 필터 — 'all'(전체) | 'sub'(제출) | 'not'(미제출) */
  function hwFilterOf(id) {
    var v = state.teacherHwFilter[id];
    return v === 'sub' || v === 'not' ? v : 'all';
  }
  /* 시험 패널 필터 — 'all'(전체) | 'att'(응시) | 'not'(미응시) */
  function examFilterOf(id) {
    var v = state.teacherExamFilter[id];
    return v === 'att' || v === 'not' ? v : 'all';
  }
  /* 마감일 짧게 — 12/31(목) */
  function dueDateShort(iso) {
    var dt = new Date(iso);
    if (!iso || isNaN(dt.getTime())) return '';
    return (dt.getMonth() + 1) + '/' + dt.getDate() + '(' + WEEK[dt.getDay()] + ')';
  }
  /* v3.6: 숙제·시험 단체 문자 기본 문구 — group: 'todo'(미제출·미응시 독려) | 'done'(제출·응시 완료)
     studentName 을 주면 개별 학생 이름이 들어간 문구 · 말머리는 반별 [노현주 선생님의 {수업명}]
     v3.8.1 새 기본 문구 (선생님 톤 통일 + 시험은 추가 자료 위치 안내)
     숙제 미제출: [노현주 선생님의 {수업명}] 안녕하세요, {이름} 학생의 '{숙제명}' 아직 제출 전입니다. 마감({마감일}) 전 제출 부탁드리며, 궁금한 점은 언제든 이 번호로 질문해 주세요!
     숙제 제출 완료: [노현주 선생님의 {수업명}] 안녕하세요, {이름} 학생의 '{숙제명}' 제출이 완료됐습니다. 선생님 코멘트 확인 부탁드리며, 궁금한 점은 언제든 이 번호로 질문해 주세요!
     시험 미응시: [노현주 선생님의 {수업명}] 안녕하세요, {이름} 학생의 '{시험명}' 아직 응시 전입니다. 마감({마감일}) 전 응시 부탁드리며, 추가 자료가 필요하시면 사이트 [시험] 탭에 첨부해 두었으니 편하게 받아 가시면 됩니다. 궁금한 점은 언제든 이 번호로 질문해 주세요!
     시험 응시 완료: [노현주 선생님의 {수업명}] 안녕하세요, {이름} 학생의 '{시험명}' 응시가 완료됐습니다. 오답 확인 부탁드리며, 추가 자료가 필요하시면 사이트 [시험] 탭에 첨부해 두었으니 편하게 받아 가시면 됩니다. 궁금한 점은 언제든 이 번호로 질문해 주세요! */
  var SMS_ASK_TAIL = ' 궁금한 점은 언제든 이 번호로 질문해 주세요!';
  var EXAM_EXTRA_GUIDE = ' 추가 자료가 필요하시면 사이트 [시험] 탭에 첨부해 두었으니 편하게 받아 가시면 됩니다.';
  function hwSmsMessage(a, cls, group, studentName) {
    var head = smsPrefixForClass(cls) + ' 안녕하세요,';
    var who = studentName ? ' ' + studentName + ' 학생의' : '';
    var title = " '" + a.title + "'";
    if (group === 'done') {
      return head + who + title + ' 제출이 완료됐습니다. 선생님 코멘트 확인 부탁드리며,' + SMS_ASK_TAIL;
    }
    var due = dueDateShort(a.dueAt);
    var dueTxt = due ? '마감(' + due + ') 전' : '마감 전';
    return head + who + title + ' 아직 제출 전입니다. ' + dueTxt + ' 제출 부탁드리며,' + SMS_ASK_TAIL;
  }
  function examSmsMessage(e, cls, group, studentName) {
    var head = smsPrefixForClass(cls) + ' 안녕하세요,';
    var who = studentName ? ' ' + studentName + ' 학생의' : '';
    var title = " '" + e.title + "'";
    if (group === 'done') {
      return head + who + title + ' 응시가 완료됐습니다. 오답 확인 부탁드리며,' + EXAM_EXTRA_GUIDE + SMS_ASK_TAIL;
    }
    var due = dueDateShort(e.dueAt);
    var dueTxt = due ? '마감(' + due + ') 전' : '마감 전';
    return head + who + title + ' 아직 응시 전입니다. ' + dueTxt + ' 응시 부탁드리며,' + EXAM_EXTRA_GUIDE + SMS_ASK_TAIL;
  }
  /* v3.6: 숙제별 학생·제출 현황 (재원 학생만 · v3.8.2 가나다 순) */
  function hwPanelEntries(d, a) {
    var studs = activeStudents(d), idSet = activeIdSet(d);
    var subs = d.submissions.filter(function (s) { return s.assignmentId === a.id && idSet[s.studentId]; });
    return studs.map(function (st) {
      return { st: st, sub: subs.filter(function (s) { return s.studentId === st.id; })[0] || null };
    });
  }
  function examPanelEntries(d, e) {
    var studs = activeStudents(d), idSet = activeIdSet(d);
    var atts = d.attempts.filter(function (a) { return a.examId === e.id && idSet[a.studentId]; });
    return studs.map(function (st) {
      return { st: st, att: atts.filter(function (a) { return a.studentId === st.id; })[0] || null };
    });
  }
  /* v3.6: 숙제 패널 상태 필터 칩(전체·제출·미제출) + 단체 문자 버튼 */
  function hwFilterBar(a, total, subCount, flt) {
    var notCount = total - subCount;
    var chip = function (key, label, n) {
      var on = flt === key;
      return '<button type="button" role="tab" class="hwx-chip' + (on ? ' on' : '') + '" data-action="teacher-hw-filter" data-id="' + esc(a.id) + '" data-filter="' + key + '" aria-selected="' + (on ? 'true' : 'false') + '">' + label + ' (' + n + ')</button>';
    };
    var smsLabel, smsGroup;
    if (flt === 'sub') { smsLabel = '제출 완료 문자 (' + subCount + '명)'; smsGroup = 'done'; }
    else if (flt === 'not') { smsLabel = '미제출자 문자 (' + notCount + '명)'; smsGroup = 'todo'; }
    else { smsLabel = '제출·미제출 문자'; smsGroup = 'menu'; }
    return '<div class="hwx-bar">' +
      '<div class="hwx-chips" role="tablist" aria-label="숙제 제출 상태 필터">' + chip('all', '전체', total) + chip('sub', '제출', subCount) + chip('not', '미제출', notCount) + '</div>' +
      '<button type="button" class="btn hwx-sms-btn" id="hw-sms-' + esc(a.id) + '" data-action="teacher-hw-sms" data-id="' + esc(a.id) + '" data-group="' + smsGroup + '" aria-label="' + esc(a.title + ' ' + smsLabel) + '">' + smsLabel + '</button>' +
    '</div>';
  }
  /* v3.6: 시험 패널 상태 필터 칩(전체·응시·미응시) + 단체 문자 버튼 (비공개 초안은 문자 불가 안내) */
  function examFilterBar(e, total, attCount, flt) {
    var notCount = total - attCount;
    var chip = function (key, label, n) {
      var on = flt === key;
      return '<button type="button" role="tab" class="hwx-chip' + (on ? ' on' : '') + '" data-action="teacher-exam-filter" data-id="' + esc(e.id) + '" data-filter="' + key + '" aria-selected="' + (on ? 'true' : 'false') + '">' + label + ' (' + n + ')</button>';
    };
    var smsLabel, smsGroup;
    if (flt === 'att') { smsLabel = '응시 완료 문자 (' + attCount + '명)'; smsGroup = 'done'; }
    else if (flt === 'not') { smsLabel = '미응시자 문자 (' + notCount + '명)'; smsGroup = 'todo'; }
    else { smsLabel = '응시·미응시 문자'; smsGroup = 'menu'; }
    var draft = !isExamPublished(e);
    return '<div class="hwx-bar">' +
      '<div class="hwx-chips" role="tablist" aria-label="시험 응시 상태 필터">' + chip('all', '전체', total) + chip('att', '응시', attCount) + chip('not', '미응시', notCount) + '</div>' +
      '<button type="button" class="btn hwx-sms-btn' + (draft ? ' is-draft' : '') + '" id="exam-sms-' + esc(e.id) + '" data-action="teacher-exam-sms" data-id="' + esc(e.id) + '" data-group="' + smsGroup + '"' + (draft ? ' aria-disabled="true" title="비공개 초안 시험은 공개한 뒤 문자를 보낼 수 있어요"' : '') + '>' + smsLabel + '</button>' +
    '</div>';
  }
  /* v3.6: 숙제·시험 단체 문자 — 대상(미제출/제출 완료 · 미응시/응시 완료)의 학부모 번호·문구·학생 목록으로 확인 모달(state.attSms) 열기 */
  function teacherPickSmsGroup(kind, id, group) {
    var d = state.teacherData;
    if (!d || (kind !== 'hw' && kind !== 'exam')) return;
    var isHw = kind === 'hw';
    var item = isHw ? (d.assignments || []).filter(function (a) { return a.id === id; })[0] : (d.exams || []).filter(function (e) { return e.id === id; })[0];
    if (!item) return;
    if (!isHw && !isExamPublished(item)) { toast('비공개 초안 시험은 공개한 뒤 문자를 보낼 수 있어요'); return; }
    var cls = d['class'] || {};
    var clsName = cls.name || '';
    var done = group === 'done';
    var entries = isHw ? hwPanelEntries(d, item) : examPanelEntries(d, item);
    var studs = entries.filter(function (x) {
      var isDone = isHw ? !!x.sub : !!x.att;
      return done ? isDone : !isDone;
    }).map(function (x) { return x.st; });
    if (!studs.length) {
      toast(isHw ? (done ? '제출 완료한 학생이 없어요' : '미제출 학생이 없어요') : (done ? '응시 완료한 학생이 없어요' : '미응시 학생이 없어요'));
      return;
    }
    var msgOf = function (name) { return isHw ? hwSmsMessage(item, cls, group, name) : examSmsMessage(item, cls, group, name); };
    var phones = attSmsPhones(studs);
    /* v3.8.1: 「한 번에 문자 앱 열기」 대상이 딱 1명(보호자 2번호 포함)이면 그 학생 이름이 들어간 맞춤 문구로 */
    var msg = studs.length === 1 ? msgOf(studs[0].name) : msgOf('');
    var statusTxt = isHw ? (done ? '제출 완료' : '미제출') : (done ? '응시 완료' : '미응시');
    state.teacherSmsMenu = null;
    state.attSms = {
      kind: kind + '-' + group,
      kicker: clsName + ' · ' + (isHw ? '숙제' : '시험') + ' · ' + statusTxt,
      title: (isHw ? (done ? '제출 완료' : '미제출') : (done ? '응시 완료' : '미응시')) + (done ? ' 안내 문자' : ' 독려 문자'),
      className: clsName,
      classLabel: smsClassLabel(cls),
      autoTemplate: withClassVar(msgOf('{이름}'), cls),   /* v3.8: 자동 발송 기본 문구 ({이름}·{수업명} 치환) */
      leadHtml: statusTxt + ' <b>' + studs.length + '명</b> · 학부모님 번호 <b>' + phones.length + '건</b>(보호자 2 포함 · 중복 제거)',
      date: attCurDate(),
      students: studs.map(function (st) {
        var seen = {}, ps = [];
        stParentPhones(st).forEach(function (n) { if (n && !seen[n]) { seen[n] = true; ps.push(n); } });
        var pmsg = msgOf(st.name);
        var labels = ps.map(function (n) { return normPhoneInput(n) || n; });
        return { id: st.id, name: st.name, phones: ps, labels: labels, msg: pmsg, href: ps.length ? smsHref(ps, pmsg) : '' };
      }),
      phones: phones, count: phones.length, href: smsHref(phones, msg), msg: msg
    };
    renderModal();
  }
  /* v3.6: 숙제·시험 패널의 문자 버튼 — 전체 탭이면 종류 선택 모달, 제출/미제출(응시/미응시) 탭이면 그 대상으로 바로 확인 모달 */
  function teacherOpenSms(kind, id, group) {
    var d = state.teacherData;
    if (!d) return;
    if (kind === 'exam') {
      var ex = (d.exams || []).filter(function (e) { return e.id === id; })[0];
      if (!ex) return;
      if (!isExamPublished(ex)) { toast('비공개 초안 시험은 공개한 뒤 문자를 보낼 수 있어요'); return; }
    }
    if (group === 'done' || group === 'todo') { teacherPickSmsGroup(kind, id, group); return; }
    state.attSms = null;
    state.teacherSmsMenu = { kind: kind, id: id };
    navPush();
    renderModal();
  }
  function closeTeacherSms() {
    if (!state.attSms && !state.teacherSmsMenu) return;
    state.attSms = null;
    state.teacherSmsMenu = null;
    state.autoSms = null;
    renderModal();
    navBack(1);
  }
  /* v3.6: 숙제·시험 단체 문자 종류 선택 모달 (출석부 v3.5 선택 모달과 같은 모양) */
  function renderTeacherSmsMenuModal() {
    var mn = state.teacherSmsMenu;
    var d = state.teacherData || { students: [], assignments: [], exams: [] };
    var cls = d['class'] || {};
    var isHw = mn.kind === 'hw';
    var item = isHw ? (d.assignments || []).filter(function (a) { return a.id === mn.id; })[0] : (d.exams || []).filter(function (e) { return e.id === mn.id; })[0];
    if (!item) return '';
    var entries = isHw ? hwPanelEntries(d, item) : examPanelEntries(d, item);
    var total = entries.length;
    var doneCount = entries.filter(function (x) { return isHw ? !!x.sub : !!x.att; }).length;
    var todoCount = total - doneCount;
    var noun = isHw ? '숙제' : '시험';
    var due = dueDateShort(item.dueAt);
    return '<div class="overlay att-sms-overlay"><div class="modal-card att-sms-menu-card" id="teacher-sms-menu" role="dialog" aria-modal="true" aria-labelledby="teacher-sms-menu-title">' +
      '<header class="modal-head"><div><p class="kicker">' + esc(cls.name || '') + ' · ' + noun + (due ? ' · 마감 ' + esc(due) : '') + '</p><h2 id="teacher-sms-menu-title">' + noun + ' 문자 보내기</h2></div>' +
        '<button class="icon-btn" data-action="teacher-sms-cancel" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<p class="att-sms-lead"><b>' + esc(item.title) + '</b> — 보낼 문자를 골라 주세요. 학부모님 번호(<b>보호자 2 포함</b> · 중복 제거)로 문자 앱을 열어요.</p>' +
        '<div class="att-sms-opts">' +
          '<button type="button" class="att-sms-opt opt-check" id="teacher-sms-opt-todo" data-action="teacher-sms-pick" data-kind="' + mn.kind + '" data-id="' + esc(mn.id) + '" data-group="todo">' +
            '<span class="att-sms-opt-ico" aria-hidden="true">🟠</span>' +
            '<span class="att-sms-opt-main"><b>' + (isHw ? '미제출 독려 문자' : '미응시 독려 문자') + '</b><small>' + (isHw ? '아직 제출 전' : '아직 응시 전') + ' <b>' + todoCount + '명</b>에게 · 마감 전 ' + (isHw ? '제출' : '응시') + ' 안내</small></span>' +
            '<span class="att-sms-opt-go" aria-hidden="true">→</span>' +
          '</button>' +
          '<button type="button" class="att-sms-opt opt-arrive" id="teacher-sms-opt-done" data-action="teacher-sms-pick" data-kind="' + mn.kind + '" data-id="' + esc(mn.id) + '" data-group="done">' +
            '<span class="att-sms-opt-ico" aria-hidden="true">🟢</span>' +
            '<span class="att-sms-opt-main"><b>' + (isHw ? '제출 완료 문자' : '응시 완료 문자') + '</b><small>' + (isHw ? '제출 완료' : '응시 완료') + ' <b>' + doneCount + '명</b>에게 · ' + (isHw ? '제출' : '응시') + ' 확인 안내</small></span>' +
            '<span class="att-sms-opt-go" aria-hidden="true">→</span>' +
          '</button>' +
        '</div>' +
        '<p class="att-sms-menu-note">문자 앱에서 <b>개별 발송</b>(상대방 번호 비공개)인지 꼭 확인하세요.</p>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn ghost" data-action="teacher-sms-cancel">닫기</button></div>' +
    '</div></div>';
  }

  /* ---------- v3.7: 합본 문자 (숙제 + 시험 한 통) ----------
     학생별 상태 4조합 — 숙제 O · 시험 O / 숙제 O · 시험 X / 숙제 X · 시험 O / 숙제 X · 시험 X
     · 재원 학생(is_active !== false)만 · 공개된 시험(isExamPublished)만 · 숙제는 필수([필수])만 미제출로 셈
     · 학생별 자동 맞춤 문구 + 학부모 번호(parent_phone + parent_phone_2 · 중복 제거) sms: 링크
     · 공통 문구(편집 가능) · 번호 전체 복사 · 문구 전체 복사 · 한 번에 문자 앱 열기 */
  function comboItemTxt(it) {
    var due = dueDateShort(it.dueAt);
    return "'" + it.title + "'" + (due ? ' (~' + due + ')' : '');
  }
  /* v3.8.1: 공개된 숙제도 공개된 시험도 없는 반 — 학생을 「모두 완료 / 숙제 O · 시험 O」로 분류하지 않는다 */
  function comboIsZeroItem(d) {
    return (d.assignments || []).length === 0 && (d.exams || []).filter(isExamPublished).length === 0;
  }
  function comboRowOf(d, st) {
    var subs = d.submissions || [], atts = d.attempts || [];
    var allHws = d.assignments || [];
    var reqHws = allHws.filter(function (a) { return a.required; });
    var pubExams = (d.exams || []).filter(isExamPublished);
    var zero = allHws.length === 0 && pubExams.length === 0;
    var missHw = reqHws.filter(function (a) {
      return !subs.some(function (s) { return s.assignmentId === a.id && s.studentId === st.id; });
    });
    var missEx = pubExams.filter(function (e) {
      return !atts.some(function (a) { return a.examId === e.id && a.studentId === st.id; });
    });
    var hwO = !zero && missHw.length === 0, exO = !zero && missEx.length === 0;
    return {
      st: st, missHw: missHw, missEx: missEx, hwO: hwO, exO: exO, zero: zero,
      state: zero ? 'NONE' : ((hwO ? 'O' : 'X') + (exO ? 'O' : 'X')),
      hwTotal: allHws.length, exTotal: pubExams.length
    };
  }
  function comboRows(d) {
    return activeStudents(d).map(function (st) { return comboRowOf(d, st); });
  }
  function comboFilterOf(v) { return v === 'done' || v === 'todo' ? v : 'all'; }
  function comboFilterLabel(f) { return f === 'done' ? '모두 완료' : (f === 'todo' ? '미완료' : '전체'); }
  function comboRowsFor(d, filter) {
    var rows = comboRows(d);
    if (comboIsZeroItem(d)) return filter === 'all' ? rows : [];
    if (filter === 'done') return rows.filter(function (r) { return r.hwO && r.exO; });
    if (filter === 'todo') return rows.filter(function (r) { return !(r.hwO && r.exO); });
    return rows;
  }
  /* v3.8.1: 학생별 맞춤 문구 — 숙제 O/X · 시험 O/X 4조합 (수업명은 반별 말머리 [노현주 선생님의 {수업명}])
     · 공개 시험(exTotal > 0)이 있을 때만 「추가 자료가 필요하시면 사이트 [시험] 탭에 첨부해 두었으니 …」 안내
     · 숙제만 / 시험만 있는 반은 없는 항목의 줄을 빼고 자연스럽게 이어 씁니다 */
  var COMBO_EXTRA_TXT = '추가 자료가 필요하시면 사이트 [시험] 탭에 첨부해 두었으니 편하게 받아 가시면 됩니다.';
  var COMBO_ASK_TXT = '궁금한 점은 언제든 이 번호로 질문해 주세요!';
  function comboPersonalMessage(cls, row) {
    var head = smsPrefixForClass(cls) + ' 안녕하세요, ' + row.st.name + ' 학생 ';
    var hasHw = row.hwTotal > 0, hasEx = row.exTotal > 0;
    if (row.hwO && row.exO) {
      var oo = [head + '숙제·시험 모두 완료 확인됐습니다. 감사합니다!'];
      if (hasHw) oo.push('· 숙제: 완료 (O) — 선생님 코멘트 확인 부탁드립니다.');
      if (hasEx) oo.push('· 시험: 완료 (O) — 오답 확인 부탁드립니다.');
      oo.push((hasEx ? COMBO_EXTRA_TXT + ' ' : '') + COMBO_ASK_TXT);
      return oo.join('\n');
    }
    var lines = [head + '현황 안내드립니다.'];
    if (hasHw) lines.push(row.hwO ? '· 숙제: 완료 (O) — 선생님 코멘트 확인 부탁드립니다.'
      : '· 숙제: ' + row.missHw.map(comboItemTxt).join(', ') + ' 미제출 (X)');
    if (hasEx) lines.push(row.exO ? '· 시험: 완료 (O) — 오답 확인 부탁드립니다.'
      : '· 시험: ' + row.missEx.map(comboItemTxt).join(', ') + ' 미응시 (X)');
    var tail = (!row.hwO && !row.exO) ? '마감 전 확인 부탁드리며,' : (!row.exO ? '마감 전 응시 부탁드리며,' : '마감 전 제출 부탁드리며,');
    lines.push(tail + (hasEx ? ' ' + COMBO_EXTRA_TXT : '') + ' ' + COMBO_ASK_TXT);
    return lines.join('\n');
  }
  /* 한 번에 보낼 공통 문구 — 필터별 기본값 (전체 = 진행 중 숙제·시험 안내 · 미완료 = 독려 · 모두 완료 = 감사) */
  function comboBulkMessage(d, filter) {
    var cls = d['class'] || {};
    var head = smsPrefixForClass(cls) + ' 안녕하세요, ';
    if (filter === 'todo') return head + '숙제·온라인 시험 제출 현황 확인 부탁드립니다. 미완료 항목이 있으면 마감 전 완료 부탁드립니다.';
    if (filter === 'done') return head + '숙제·온라인 시험 모두 완료 확인됐습니다. 감사합니다!';
    var hws = d.assignments || [];
    var exs = (d.exams || []).filter(isExamPublished);
    if (!hws.length && !exs.length) return head + '현재 진행 중인 숙제·시험이 없습니다. 감사합니다!';
    var lines = [head + '현재 진행 중인 숙제·시험 안내드립니다.'];
    if (hws.length) lines.push('· 숙제: ' + hws.map(comboItemTxt).join(', '));
    if (exs.length) lines.push('· 온라인 시험: ' + exs.map(comboItemTxt).join(', '));
    lines.push('마감 전 확인 부탁드립니다.');
    return lines.join('\n');
  }
  /* v3.8.1: 합본 문자 기본 문구 — 대상 학생이 딱 1명이면 그 학생의 이름·상태 맞춤 문구, 2명 이상이면 공통(이름 없는) 문구 */
  function comboDefaultMsg(d, filter) {
    if (comboIsZeroItem(d)) return comboBulkMessage(d, filter);
    var rows = comboRowsFor(d, filter);
    if (rows.length === 1) return comboPersonalMessage(d['class'] || {}, rows[0]);
    return comboBulkMessage(d, filter);
  }
  /* 문구 전체 복사 — 지금 보이는 학생들의 상태 + 맞춤 문구를 정리 */
  function comboPersonalSummary(d, filter) {
    var cls = d['class'] || {};
    var rows = comboRowsFor(d, filter);
    var out = [smsPrefixForClass(cls) + ' 숙제·시험 현황 (' + comboFilterLabel(filter) + ' · ' + rows.length + '명)'];
    rows.forEach(function (r, i) {
      out.push('');
      out.push((i + 1) + '. ' + r.st.name + ' — 숙제 ' + (r.hwTotal === 0 ? '—' : (r.hwO ? 'O' : 'X')) + ' · 시험 ' + (r.exTotal === 0 ? '—' : (r.exO ? 'O' : 'X')));
      out.push(comboPersonalMessage(cls, r));
    });
    return out.join('\n');
  }
  function comboData(d, filter) {
    filter = comboFilterOf(filter);
    var zeroItem = comboIsZeroItem(d);
    var rows = comboRowsFor(d, filter);
    var allRows = comboRows(d);
    var phones = attSmsPhones(rows.map(function (r) { return r.st; }));
    var drafts = (d.exams || []).filter(function (e) { return !isExamPublished(e); }).length;
    return {
      filter: filter, rows: rows, phones: phones, drafts: drafts, zeroItem: zeroItem,
      counts: {
        all: allRows.length,
        done: zeroItem ? 0 : allRows.filter(function (r) { return r.hwO && r.exO; }).length,
        todo: zeroItem ? 0 : allRows.filter(function (r) { return !(r.hwO && r.exO); }).length
      }
    };
  }
  function comboStudentCard(cls, r) {
    var st = r.st;
    var ps = stParentPhones(st);
    var labels = ps.map(function (n) { return normPhoneInput(n) || n; });
    var phHtml = !labels.length
      ? '<span class="combo-ph none">학부모 번호 없음</span>'
      : '<span class="combo-ph">학부모 ' + esc(labels[0]) + '</span>' +
        (labels.length > 1 ? '<span class="combo-ph-tag">보호자 2</span><span class="combo-ph">' + esc(labels[1]) + '</span>' : '');
    /* v3.8.1: 공개된 숙제·시험이 0건인 반 — 「예정 없음」 회색 배지 + 안내, 개별 📱 문자 숨김 */
    if (r.zero) {
      return '<li class="combo-stu state-NONE is-zero" data-id="' + esc(st.id) + '" data-state="NONE" data-zero="1">' +
        '<div class="combo-stu-top">' +
          '<span class="combo-stu-name">' + esc(st.name) + '</span>' +
          '<span class="combo-badges"><span class="combo-badge b-none" data-zero="1">예정 없음</span></span>' +
        '</div>' +
        '<div class="combo-stu-phones">' + phHtml + '</div>' +
        '<p class="combo-stu-zero-note" data-combo-zero-note="' + esc(st.id) + '">아직 공개된 숙제·시험이 없어요.</p>' +
      '</li>';
    }
    var pmsg = comboPersonalMessage(cls, r);
    /* v3.8.1: 숙제만 / 시험만 있는 반은 없는 쪽을 「—」 (회색)로 — O 로 잘못 보이지 않게 */
    var hwTxt = r.hwTotal === 0 ? '—' : (r.hwO ? 'O' : 'X');
    var exTxt = r.exTotal === 0 ? '—' : (r.exO ? 'O' : 'X');
    var hwCls = hwTxt === 'O' ? 'b-o' : (hwTxt === 'X' ? 'b-x' : 'b-none');
    var exCls = exTxt === 'O' ? 'b-o' : (exTxt === 'X' ? 'b-x' : 'b-none');
    var badges = '<span class="combo-badges">' +
      '<span class="combo-badge ' + hwCls + '" data-hw="' + hwTxt + '">숙제 ' + hwTxt + '</span>' +
      '<span class="combo-badge ' + exCls + '" data-ex="' + exTxt + '">시험 ' + exTxt + '</span>' +
    '</span>';
    var act = ps.length
      ? '<a class="btn tiny sms combo-stu-btn" href="' + esc(smsHref(ps, pmsg)) + '" aria-label="' + esc(st.name + ' 학부모님께 문자') + '" title="' + esc(st.name + ' · ' + labels.join(', ')) + '">📱 문자</a>'
      : '<span class="combo-stu-none">번호 없음</span>';
    return '<li class="combo-stu state-' + r.state + '" data-id="' + esc(st.id) + '" data-state="' + r.state + '" data-hw="' + hwTxt + '" data-ex="' + exTxt + '">' +
      '<div class="combo-stu-top">' +
        '<span class="combo-stu-name">' + esc(st.name) + '</span>' +
        badges +
        '<span class="combo-stu-act">' + act + '</span>' +
      '</div>' +
      '<div class="combo-stu-phones">' + phHtml + '</div>' +
      '<p class="combo-stu-msg-text" data-combo-msg="' + esc(st.id) + '">' + esc(pmsg) + '</p>' +
    '</li>';
  }
  function renderComboSmsModal() {
    var cb = state.teacherCombo;
    var d = state.teacherData;
    if (!cb || !d) return '';
    var cls = d['class'] || {};
    var data = comboData(d, cb.filter);
    var filter = data.filter, rows = data.rows, phones = data.phones;
    var zeroItem = data.zeroItem;
    var msg = cb.msg != null ? cb.msg : comboDefaultMsg(d, filter);
    var zeroPhone = phones.length === 0;
    var chip = function (key, label) {
      var on = filter === key;
      return '<button type="button" role="tab" class="combo-chip' + (on ? ' on' : '') + '" id="combo-filter-' + key + '" data-action="combo-filter" data-filter="' + key + '" aria-selected="' + (on ? 'true' : 'false') + '">' + label + ' (' + data.counts[key] + ')</button>';
    };
    var listHtml;
    if (!rows.length) {
      var emptyTxt;
      if (!activeStudents(d).length) emptyTxt = '이 반에 재원 학생이 없어요.';
      else if (zeroItem) emptyTxt = '아직 공개된 숙제·시험이 없어요.';
      else if (filter === 'todo') emptyTxt = '모든 학생이 숙제와 시험을 완료했어요! 🎉';
      else if (filter === 'done') emptyTxt = '아직 모두 완료한 학생이 없어요.';
      else emptyTxt = '이 반에 재원 학생이 없어요.';
      listHtml = '<div class="combo-empty" id="combo-empty"><span aria-hidden="true">' + (!zeroItem && filter === 'todo' ? '🎉' : '📭') + '</span><p>' + emptyTxt + '</p></div>';
    } else {
      listHtml = '<ul class="combo-list" id="combo-list" aria-label="학생별 합본 문자">' + rows.map(function (r) {
        return comboStudentCard(cls, r);
      }).join('') + '</ul>';
    }
    var bulkHtml = '';
    if (rows.length && !zeroItem) {
      bulkHtml = '<div class="combo-bulk" id="combo-bulk">' +
        '<label class="combo-bulk-label" for="combo-msg-input">한 번에 보낼 공통 문구 <small>직접 수정할 수 있어요</small></label>' +
        '<textarea class="combo-msg-input" id="combo-msg-input" rows="4" aria-label="한 번에 보낼 공통 문구">' + esc(msg) + '</textarea>' +
        '<div class="att-sms-tools combo-tools">' +
          '<button type="button" class="btn tiny ghost" id="combo-copy-phones" data-action="combo-copy-phones"' + (zeroPhone ? ' disabled' : '') + '>📋 번호 전체 복사</button>' +
          '<button type="button" class="btn tiny ghost" id="combo-copy-msg" data-action="combo-copy-msg">📄 문구 전체 복사</button>' +
          '<button type="button" class="btn tiny ghost" id="combo-copy-common" data-action="combo-copy-common">📋 공통 문구 복사</button>' +
        '</div>' +
        '<p class="combo-hint">「문구 전체 복사」는 지금 보이는 학생별 맞춤 문구를 이름·상태(숙제 O/X · 시험 O/X)와 함께 모두 복사해요.</p>' +
        (zeroPhone ? '<p class="att-sms-zero">학부모님 번호가 등록된 학생이 없어요. 학생 명단에서 번호를 확인해 주세요.</p>' : '') +
      '</div>';
    }
    var zeroBanner = zeroItem
      ? '<div class="combo-zero-banner" id="combo-zero-banner" role="status">공개된 숙제나 시험이 등록되면 합본 문자를 보낼 수 있어요.</div>'
      : '';
    return '<div class="overlay combo-sms-overlay"><div class="modal-card combo-sms-card" id="combo-sms-modal" role="dialog" aria-modal="true" aria-labelledby="combo-sms-title">' +
      '<header class="modal-head"><div><p class="kicker">' + esc(cls.name || '') + ' · 합본 문자</p><h2 id="combo-sms-title">합본 문자 (숙제 + 시험)</h2></div>' +
        '<button class="icon-btn" data-action="combo-cancel" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<div class="combo-chips" role="tablist" aria-label="학생 상태 필터">' + chip('all', '전체') + chip('done', '모두 완료') + chip('todo', '미완료') + '</div>' +
        '<p class="att-sms-lead" id="combo-lead">' + comboFilterLabel(filter) + ' <b>' + rows.length + '명</b> · 학부모님 번호 <b>' + phones.length + '건</b>(보호자 2 포함 · 중복 제거)</p>' +
        zeroBanner +
        comboAutoBoxHtml(rows.length, phones.length, zeroItem) +
        listHtml +
        (data.drafts ? '<p class="combo-draft-note" id="combo-draft-note">🔒 비공개 초안 시험 <b>' + data.drafts + '건</b>은 자동 제외됨</p>' : '') +
        bulkHtml +
        '<p class="roster-dock-warn">⚠️ 전송 전 문자 앱에서 \'개별 발송\'(상대방 번호 비공개)인지 꼭 확인하세요!</p>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn ghost" data-action="combo-cancel">닫기</button>' +
        ((zeroItem || zeroPhone || !rows.length)
          ? '<button type="button" class="btn primary" id="combo-sms-open" disabled>한 번에 문자 앱 열기 (학생 ' + rows.length + '명 · 번호 ' + phones.length + '개)</button>'
          : '<a class="btn primary" id="combo-sms-open" href="' + esc(smsHref(phones, msg)) + '" data-action="combo-sms-open" data-count="' + phones.length + '" data-students="' + rows.length + '">한 번에 문자 앱 열기 (학생 ' + rows.length + '명 · 번호 ' + phones.length + '개)</a>') +
      '</div>' +
    '</div></div>';
  }
  /* v3.7: 수업 현황 탭 상단 「합본 문자 (숙제·시험)」 진입 버튼 — 미완료(숙제 X 또는 시험 X) 학생 수 배지 */
  function comboSmsEntry(d, stats) {
    var n = stats && stats.missing ? stats.missing.length : 0;
    return '<div class="combo-entry-row">' +
      '<button type="button" class="combo-entry-btn" id="combo-sms-entry" data-action="combo-open">' +
        '<span class="combo-entry-ico" aria-hidden="true">💌</span>' +
        '<span class="combo-entry-main"><b>합본 문자 (숙제·시험)</b><small>학생별 숙제·시험 현황을 한 통으로 · 맞춤 문구 자동</small></span>' +
        '<span class="combo-entry-badge' + (n ? ' has' : ' is-clear') + '" id="combo-entry-badge">미완료 ' + n + '명</span>' +
      '</button>' +
    '</div>';
  }
  function openComboSms() {
    var d = state.teacherData;
    if (!d) return;
    state.teacherCombo = { filter: 'all', msg: comboDefaultMsg(d, 'all') };
    navPush();
    renderModal();
  }
  function closeComboSms() {
    if (!state.teacherCombo) return;
    state.teacherCombo = null;
    state.autoSms = null;
    renderModal();
    navBack(1);
  }

  /* ============================================================
     v3.8: 솔라피 자동 발송 (서울 서버 · dryRun 미리보기 0원 → 확인 후 실제 발송)
     ------------------------------------------------------------
     · 공개 설정 js/config.js 의 SOLAPI_API_BASE 만 사용 (API 키·시크릿 0건)
     · Authorization: Bearer <선생님 Supabase 세션 access_token>
     · 요청 JSON 은 template · recipients · dryRun 3개 키만 (추가 키는 서버가 400)
     · 번호는 숫자만 · 중복 번호는 1건으로 합침(여러 학생이면 이름을 '·'로 합침) · 최대 150명
     · EUC-KR로 보낼 수 없는 문자(이모지·•·—·✓)만 자동 발송 payload 에서 정리(toSolapiSafeText)
       — 화면·복사·sms: 링크의 예쁜 문구는 그대로 (· U+00B7 은 EUC-KR 에 있어 그대로 둠)
     · 합본 문자(v3.7)는 학생별 4조합(숙제 O/X · 시험 O/X) 맞춤 문구를 상태별 묶음으로 보냄
       — 서버가 vars 값의 줄바꿈을 거절(invalid_var_value)하므로 줄바꿈은 template 에 두고
         {이름}·{수업명}·{숙제내역}·{시험내역} 을 한 줄 문자열로 치환해요
     ============================================================ */
  var APP_CFG = window.HYEONJU_LMS_APP_CONFIG || {};
  var SOLAPI_API_BASE = String(APP_CFG.SOLAPI_API_BASE || '').trim().replace(/\/+$/, '');
  var SOLAPI_COST_SMS = 18, SOLAPI_COST_LMS = 45, SOLAPI_MAX_RECIPIENTS = 150;
  /* EUC-KR 에서 그대로 쓸 수 있는 기호(· U+00B7 → a1a4 확인됨) — 그 밖의 특수문자·이모지는 떼어 냄 */
  var SOLAPI_SAFE_EXTRA = '·…‘’“”→←※「」『』《》〈〉○●◎△▲▽▼□■◇◆★☆℃×÷²°①②③④⑤⑥';
  function solapiSafeChar(ch) {
    if (ch === '\n' || ch === '\t') return ch;
    var c = ch.charCodeAt(0);
    if (c >= 0x20 && c <= 0x7E) return ch;                 /* ASCII */
    if (c >= 0xAC00 && c <= 0xD7A3) return ch;              /* 한글 음절 */
    if (c >= 0x3131 && c <= 0x318E) return ch;              /* ㄱㄴㄷ 자모 */
    if (c >= 0x4E00 && c <= 0x9FFF) return ch;              /* 한자 */
    if (SOLAPI_SAFE_EXTRA.indexOf(ch) !== -1) return ch;
    return null;
  }
  function toSolapiSafeText(str) {
    var s = String(str == null ? '' : str);
    s = s.replace(/\r\n?/g, '\n').replace(/\u00A0/g, ' ');
    s = s.replace(/[\u2022\u2023\u2043\u2219]/g, '-');           /* • ‣ ⁃ ∙ → - */
    s = s.replace(/[\u2013\u2014\u2015\u2212\u2500]/g, '-');   /* – — ― − ─ → - */
    s = s.replace(/[\u2713\u2714\u2611\u2705\u2612]/g, 'O');    /* ✓ ✔ ☑ ✅ → O */
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i);
      if (code >= 0xD800 && code <= 0xDBFF) {   /* 서로게이트 쌍(이모지 등) 통째로 제거 */
        if (i + 1 < s.length) {
          var lo = s.charCodeAt(i + 1);
          if (lo >= 0xDC00 && lo <= 0xDFFF) i++;
        }
        continue;
      }
      if (code >= 0xDC00 && code <= 0xDFFF) continue;
      if (code === 0xFE0F || code === 0xFE0E || code === 0x200D || code === 0x20E3) continue;  /* 변형 선택자·ZWJ·키캡 */
      var ok = solapiSafeChar(s.charAt(i));
      if (ok === null) continue;
      out += ok;
    }
    return out.replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
  }
  /* EUC-KR 바이트 수 — ASCII 1B, 그 밖(한글·기호) 2B (toSolapiSafeText 뒤 문자열 기준) */
  function solapiByteLen(text) {
    var s = String(text || ''), n = 0;
    for (var i = 0; i < s.length; i++) n += (s.charCodeAt(i) < 0x80) ? 1 : 2;
    return n;
  }
  /* 서버(render_template)와 같은 1패스 {키} 치환 — 모르는 {키}는 그대로 둠 */
  function solapiRenderTemplate(tpl, vars) {
    var v = vars || {};
    return String(tpl || '').replace(/\{([^{}\r\n]{1,30})\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(v, k) ? String(v[k]) : m;
    });
  }
  /* 서버 mask_phone 과 같은 모양: 010-****-1234 */
  function solapiMaskPhone(raw) {
    var d = digitsOnly(raw);
    if (d.length < 7) return '***';
    return d.slice(0, 3) + '-****-' + d.slice(-4);
  }
  function wonFmt(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  /* vars 값은 한 줄·200자 이하만 (서버가 줄바꿈·탭·200자 초과를 invalid_var_value 로 거절) */
  function solapiVarValue(text) {
    var v = toSolapiSafeText(text).replace(/\s*\n\s*/g, ' ');
    if (v.length > 200) v = v.slice(0, 199) + '…';
    return v;
  }
  /* 기본 문구의 [노현주 선생님의 X] 말머리를 [노현주 선생님의 {수업명}] 변수로 바꿔 자동 발송 기본 문구로 */
  function withClassVar(text, cls) {
    var pre = smsPrefixForClass(cls);
    var i = String(text || '').indexOf(pre);
    if (i === -1) return text;
    return text.slice(0, i) + '[노현주 선생님의 {수업명}]' + text.slice(i + pre.length);
  }

  /* ---------- 오류 → 한국어 안내 ---------- */
  function autoSmsErrInfo(code, status, title, message, extra) {
    var o = { code: code, status: status || 0, title: title, message: message };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function solapiMapError(status, data, retryAfter) {
    var code = (data && data.error) || ('http_' + status);
    var srvMsg = data && data.message ? String(data.message) : '';
    if (status === 401) return autoSmsErrInfo('unauthorized', 401, '선생님 로그인이 필요해요', '로그인 정보가 만료됐거나 올바르지 않아요. 다시 로그인한 뒤 자동 발송을 눌러 주세요.', { relogin: true });
    if (status === 403) return autoSmsErrInfo(code, 403, '자동 발송 권한을 확인해 주세요', code === 'origin_not_allowed' ? '허용되지 않은 출처예요. https://hyeonju1014.github.io/class/ 에서 사용해 주세요.' : (srvMsg || '선생님 계정으로만 문자를 보낼 수 있어요.'));
    if (status === 429) {
      var sec = parseInt(retryAfter, 10);
      /* 브라우저 CORS 는 서버가 Access-Control-Expose-Headers: Retry-After 를 줄 때만 이 헤더를 읽을 수 있어요.
         읽을 수 있으면 초 단위로, 아니면 “약 1분 뒤”로 친절하게 안내합니다. */
      var waitTxt = (sec > 0) ? ('요청이 너무 많아요. ' + sec + '초 뒤에 다시 시도해 주세요.') : '요청이 너무 많아요. 잠시 후(약 1분 뒤) 다시 시도해 주세요.';
      return autoSmsErrInfo('rate_limited', 429, '잠시 후 다시 시도해 주세요', waitTxt, { retry: true, retryAfter: sec > 0 ? sec : 60 });
    }
    if (status === 400) {
      if (code === 'duplicate_phone') return autoSmsErrInfo(code, 400, '같은 번호가 두 번 들어 있어요', '같은 번호는 한 번만 보낼 수 있어요. 중복 번호를 정리한 뒤 다시 시도해 주세요.');
      if (code === 'unsupported_character') return autoSmsErrInfo(code, 400, '보낼 수 없는 문자가 있어요', 'EUC-KR 문자로 보낼 수 없는 문자(이모지·특수기호 등)가 있어요. 문구에서 빼고 다시 시도해 주세요.');
      if (code === 'message_too_long') return autoSmsErrInfo(code, 400, '문자 내용이 너무 길어요', srvMsg || '2,000바이트를 넘는 문자는 보낼 수 없어요. 내용을 줄여 주세요.');
      if (code === 'too_many_recipients') return autoSmsErrInfo(code, 400, '한 번에 너무 많은 인원이에요', '한 번에 최대 150명까지 보낼 수 있어요. 대상을 나눠 보내 주세요.');
      if (code === 'invalid_phone') return autoSmsErrInfo(code, 400, '휴대폰 번호를 확인해 주세요', '휴대폰 번호 형식이 올바르지 않아요. (01로 시작하는 숫자 10~11자리)');
      return autoSmsErrInfo(code, 400, '요청을 확인해 주세요', srvMsg || '문자 내용과 번호를 확인한 뒤 다시 시도해 주세요.');
    }
    if (status === 502) return autoSmsErrInfo('solapi_error', 502, '솔라피 발송 서버가 응답하지 않았어요', srvMsg ? ('발송하지 못했어요: ' + srvMsg) : '잠시 후 다시 시도해 주세요. 계속 안 되면 폰 문자 앱 열기를 이용해 주세요.');
    if (status === 503) return autoSmsErrInfo('auth_unavailable', 503, '로그인 확인 서버에 연결하지 못했어요', '잠시 후 다시 시도해 주세요.', { retry: true });
    return autoSmsErrInfo(code, status || 0, '자동 발송에 실패했어요', srvMsg || ('요청을 처리하지 못했어요' + (status ? ' (' + status + ')' : '')));
  }
  function solapiNetError() {
    return autoSmsErrInfo('network', 0, '자동 발송 서버에 연결하지 못했어요', '자동 발송 서버 연결 확인 필요 — 아래 폰 문자 앱 열기를 이용해 주세요.', { retry: true });
  }

  /* ---------- 서버 호출 (payload 는 template · recipients · dryRun 3개 키만) ---------- */
  function solapiRequest(token, payload) {
    return fetch(SOLAPI_API_BASE + '/api/send-sms', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      var ra = null;
      try { ra = res.headers ? res.headers.get('Retry-After') : null; } catch (e) {}
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if (!res.ok) throw { auto: solapiMapError(res.status, data, ra) };
        if (!data || typeof data !== 'object') throw { auto: autoSmsErrInfo('bad_response', res.status, '자동 발송 서버 응답을 읽지 못했어요', '잠시 후 다시 시도해 주세요.', { retry: true }) };
        return data;
      });
    }, function () {
      throw { auto: solapiNetError() };
    });
  }

  /* ---------- 합본 문자 4조합 맞춤 문구 → 상태별 template ---------- */
  function comboAutoTemplateFor(stateKey, hwTotal, exTotal) {
    var head = '[노현주 선생님의 {수업명}] 안녕하세요, {이름} 학생 ';
    var hasHw = hwTotal > 0, hasEx = exTotal > 0;
    if (stateKey === 'OO') {
      var oo = [head + '숙제·시험 모두 완료 확인됐습니다. 감사합니다!'];
      if (hasHw) oo.push('· 숙제: 완료 (O) — 선생님 코멘트 확인 부탁드립니다.');
      if (hasEx) oo.push('· 시험: 완료 (O) — 오답 확인 부탁드립니다.');
      oo.push((hasEx ? COMBO_EXTRA_TXT + ' ' : '') + COMBO_ASK_TXT);
      return oo.join('\n');
    }
    var lines = [head + '현황 안내드립니다.'];
    if (stateKey === 'OX') {
      if (hasHw) lines.push('· 숙제: 완료 (O) — 선생님 코멘트 확인 부탁드립니다.');
      lines.push('· 시험: {시험내역} 미응시 (X)');
      lines.push('마감 전 응시 부탁드리며, ' + (hasEx ? COMBO_EXTRA_TXT + ' ' : '') + COMBO_ASK_TXT);
      return lines.join('\n');
    }
    if (stateKey === 'XO') {
      lines.push('· 숙제: {숙제내역} 미제출 (X)');
      if (hasEx) lines.push('· 시험: 완료 (O) — 오답 확인 부탁드립니다.');
      lines.push('마감 전 제출 부탁드리며, ' + (hasEx ? COMBO_EXTRA_TXT + ' ' : '') + COMBO_ASK_TXT);
      return lines.join('\n');
    }
    lines.push('· 숙제: {숙제내역} 미제출 (X)');
    lines.push('· 시험: {시험내역} 미응시 (X)');
    lines.push('마감 전 확인 부탁드리며, ' + (hasEx ? COMBO_EXTRA_TXT + ' ' : '') + COMBO_ASK_TXT);
    return lines.join('\n');
  }
  /* 학생 목록 → 번호 중복 제거한 recipients (같은 번호가 여러 학생이면 이름을 '이채운·이채은' 처럼 합침) */
  function solapiGroupFromStudents(template, students, classLabel, extraOf) {
    var byPhone = {}, order = [];
    (students || []).forEach(function (st) {
      (st.phones || []).forEach(function (raw) {
        var ph = digitsOnly(raw);
        if (!/^01\d{8,9}$/.test(ph)) return;
        if (!byPhone[ph]) { byPhone[ph] = { phone: ph, names: [], list: [] }; order.push(ph); }
        if (byPhone[ph].names.indexOf(st.name) === -1) byPhone[ph].names.push(st.name);
        byPhone[ph].list.push(st);
      });
    });
    var tpl = toSolapiSafeText(template);
    var notes = [], recipients = [];
    order.forEach(function (ph) {
      var e = byPhone[ph];
      if (e.names.length > 1) notes.push({ phoneMasked: solapiMaskPhone(ph), names: e.names.slice() });
      var vars = { '이름': solapiVarValue(e.names.join('·')), '수업명': solapiVarValue(classLabel || '') };
      if (extraOf) {
        var extra = extraOf(e.list) || {};
        Object.keys(extra).forEach(function (k) {
          if (tpl.indexOf('{' + k + '}') !== -1) vars[k] = solapiVarValue(extra[k]);
        });
      }
      recipients.push({ phone: ph, vars: vars, studentIds: e.list.map(function (s) { return s.id; }), studentNames: e.names.slice() });
    });
    return { template: tpl, rawTemplate: String(template || ''), recipients: recipients, notes: notes };
  }
  /* v3.11: 서버로 보내는 recipients — phone · vars 두 키만 (studentIds 같은 앱 내부 정보는 빼고 보냄) */
  function solapiSendRecipients(g) {
    return (g.recipients || []).map(function (r) { return { phone: r.phone, vars: r.vars }; });
  }
  /* v3.11: 문자 내역 유형 — 출결(attendance) · 숙제(homework) · 시험(exam) · 합본(notice) · 기타 */
  function autoSmsCategoryOf(source) {
    if (source === 'combo') return 'notice';
    var sm = state.attSms;
    var k = (sm && sm.kind) ? String(sm.kind) : '';
    if (k === 'arrive' || k === 'check' || k.indexOf('att-') === 0) return 'attendance';
    if (k.indexOf('hwc-') === 0 || k.indexOf('hw-') === 0) return 'homework';
    if (k.indexOf('exam-') === 0) return 'exam';
    return 'other';
  }
  /* v3.11: 문자 발송 내역 저장 — 화면 상태에 바로 반영 + sms_logs INSERT (실패해도 문자 발송·모달은 그대로) */
  function logSmsRowsSafe(rows) {
    try {
      if (!rows || !rows.length) return;
      var d = state.teacherData;
      if (d) {
        if (!Array.isArray(d.smsLogs)) d.smsLogs = [];
        var locals = rows.map(function (r, i) {
          return {
            id: 'sms-local-' + Date.now().toString(36) + '-' + i,
            classId: r.classId, studentId: r.studentId, studentName: r.studentName,
            recipientPhone: r.recipientPhone, category: r.category, msgType: r.msgType,
            costWon: r.costWon, message: r.message, status: r.status,
            providerMsgId: r.providerMsgId, sentBy: r.sentBy, createdAt: r.createdAt
          };
        });
        d.smsLogs = locals.concat(d.smsLogs);
      }
      if (LMS && typeof LMS.saveSmsLogs === 'function') {
        Promise.resolve().then(function () { return LMS.saveSmsLogs(rows[0].classId, rows); })
          .catch(function () { /* sms_logs 저장 실패해도 문자 발송·결과 모달엔 영향 없음 */ });
      }
    } catch (e) { /* 절대 문자 발송을 깨지 않음 */ }
  }
  function autoSmsContextFromSource(source) {
    if (source === 'combo') {
      var d = state.teacherData;
      if (!d || !state.teacherCombo) return null;
      var cls = d['class'] || {};
      var filter = comboFilterOf(state.teacherCombo.filter);
      var rows = comboRowsFor(d, filter);
      var classLabel = smsClassLabel(cls);
      var groups = [], seen = {}, studentCount = 0;
      ['OO', 'OX', 'XO', 'XX'].forEach(function (stKey) {
        var list = rows.filter(function (r) { return r.state === stKey; });
        if (!list.length) return;
        var hwTotal = list[0].hwTotal, exTotal = list[0].exTotal;
        var tpl = comboAutoTemplateFor(stKey, hwTotal, exTotal);
        var students = list.map(function (r) { return { id: r.st.id, name: r.st.name, phones: stParentPhones(r.st), row: r }; });
        var g = solapiGroupFromStudents(tpl, students, classLabel, function (stList) {
          var hwItems = [], exItems = [];
          stList.forEach(function (s) {
            (s.row.missHw || []).forEach(function (a) { var t = comboItemTxt(a); if (hwItems.indexOf(t) === -1) hwItems.push(t); });
            (s.row.missEx || []).forEach(function (x) { var t = comboItemTxt(x); if (exItems.indexOf(t) === -1) exItems.push(t); });
          });
          return { '숙제내역': hwItems.join(', '), '시험내역': exItems.join(', ') };
        });
        if (!g.recipients.length) return;
        students.forEach(function (s) {
          if ((s.phones || []).length && !seen[s.id]) { seen[s.id] = true; studentCount++; }
        });
        groups.push({ key: stKey, label: stKey.split('').join(' · '), template: g.template, rawTemplate: g.rawTemplate, recipients: g.recipients, notes: g.notes });
      });
      return {
        source: 'combo', title: '합본 문자 (숙제 + 시험)',
        kicker: (cls.name || '') + ' · ' + comboFilterLabel(filter) + ' ' + rows.length + '명',
        groups: groups, studentCount: studentCount
      };
    }
    var sm = state.attSms;
    if (!sm) return null;
    var tpl2 = sm.autoTemplate != null ? sm.autoTemplate : sm.msg;
    var classLabel2 = sm.classLabel || smsClassLabel({ name: sm.className || '' });
    var studs2 = (sm.students || []).map(function (s) { return { id: s.id, name: s.name, phones: (s.phones || []).map(digitsOnly).filter(Boolean), vars: s.vars || null }; });   /* v3.10: 학생별 치환 변수(숙제명·제출·채점… ) */
    var g2 = solapiGroupFromStudents(tpl2, studs2, classLabel2, (typeof sm.extraOf === 'function') ? sm.extraOf : null);   /* v3.10: extraOf — 숙제 체크 문자 학생별 변수 */
    var withPhone = 0;
    studs2.forEach(function (s) { if (s.phones.length) withPhone++; });
    return {
      source: source, title: sm.title, kicker: sm.kicker || sm.className || '',
      groups: g2.recipients.length ? [g2] : [], studentCount: withPhone
    };
  }
  /* 데모 모드: 서버 dryRun 응답과 같은 모양으로 브라우저에서 미리보기 계산 */
  function autoSmsSimulate(groups) {
    var previews = [], smsCount = 0, lmsCount = 0;
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      for (var ri = 0; ri < g.recipients.length; ri++) {
        var rec = g.recipients[ri];
        var text = solapiRenderTemplate(g.template, rec.vars);
        var bytes = solapiByteLen(text);
        if (bytes > 2000) throw { auto: solapiMapError(400, { error: 'message_too_long', message: '문자 내용이 2,000바이트를 넘었어요 (' + bytes + '바이트).' }, null) };
        var type = bytes <= 90 ? 'SMS' : 'LMS';
        if (type === 'SMS') smsCount++; else lmsCount++;
        previews.push({ phoneMasked: solapiMaskPhone(rec.phone), type: type, bytes: bytes, text: text });
      }
    }
    return { count: previews.length, smsCount: smsCount, lmsCount: lmsCount, estimatedCostWon: smsCount * SOLAPI_COST_SMS + lmsCount * SOLAPI_COST_LMS, previews: previews };
  }

  async function startAutoSms(source) {
    if (source === 'combo' && state.teacherData && comboIsZeroItem(state.teacherData)) {
      toast('공개된 숙제나 시험이 등록되면 합본 문자를 보낼 수 있어요');
      return;
    }
    if (source !== 'combo') {
      var taEl = document.getElementById('att-auto-template');
      if (taEl && state.attSms) state.attSms.autoTemplate = taEl.value;
    }
    var ctx = autoSmsContextFromSource(source);
    if (!ctx || !ctx.groups.length) { toast('학부모님 번호가 등록된 학생이 없어요'); return; }
    var totalRecipients = ctx.groups.reduce(function (n, g) { return n + g.recipients.length; }, 0);
    if (!totalRecipients) { toast('학부모님 번호가 등록된 학생이 없어요'); return; }
    if (totalRecipients > SOLAPI_MAX_RECIPIENTS) { toast('한 번에 최대 150명까지 보낼 수 있어요. 대상을 나눠 보내 주세요.'); return; }
    var emptyTpl = ctx.groups.some(function (g) { return !String(g.rawTemplate || '').trim() || !String(g.template || '').trim(); });
    if (emptyTpl) { toast('자동 발송 문구를 입력해 주세요'); return; }
    var notes = [];
    ctx.groups.forEach(function (g) { (g.notes || []).forEach(function (n) { notes.push(n); }); });
    state.autoSms = {
      source: source, title: ctx.title, kicker: ctx.kicker,
      classId: (state.teacherData && state.teacherData['class']) ? state.teacherData['class'].id : null,   /* v3.11: sms_logs 기록용 */
      category: autoSmsCategoryOf(source),   /* v3.11: 출결 · 숙제 · 시험 · 안내 */
      phase: 'loading', demo: LMS.mode === 'demo', sending: false,
      groups: ctx.groups.map(function (g) { return { key: g.key || '', label: g.label || '', template: g.template, recipients: g.recipients }; }),
      recipientCount: totalRecipients, studentCount: ctx.studentCount || 0,
      notes: notes, dry: null, previews: [], result: null, error: null
    };
    renderModal();
    if (state.autoSms.demo) {
      await new Promise(function (resolve) { setTimeout(resolve, 60); });
      if (!state.autoSms || state.autoSms.phase !== 'loading') return;
      try {
        var sim = autoSmsSimulate(state.autoSms.groups);
        state.autoSms.dry = sim; state.autoSms.previews = sim.previews; state.autoSms.phase = 'preview';
      } catch (err) {
        state.autoSms.phase = 'error';
        state.autoSms.error = (err && err.auto) ? err.auto : autoSmsErrInfo('demo_error', 0, '미리보기를 만들지 못했어요', '문구를 확인한 뒤 다시 시도해 주세요.');
      }
      renderModal();
      return;
    }
    if (!SOLAPI_API_BASE) {
      state.autoSms.phase = 'error';
      state.autoSms.error = autoSmsErrInfo('no_api_base', 0, '자동 발송 서버 주소가 없어요', 'js/config.js 의 SOLAPI_API_BASE 설정을 확인해 주세요.');
      renderModal();
      return;
    }
    await autoSmsRunDry();
  }

  async function autoSmsRunDry() {
    var a = state.autoSms;
    if (!a) return;
    a.phase = 'loading'; a.error = null; renderModal();
    try {
      var token = await LMS.teacherToken();
      if (!token) throw { auto: solapiMapError(401, null, null) };
      var sum = { count: 0, smsCount: 0, lmsCount: 0, estimatedCostWon: 0, previews: [] };
      for (var i = 0; i < a.groups.length; i++) {
        var g = a.groups[i];
        var res = await solapiRequest(token, { template: g.template, recipients: solapiSendRecipients(g), dryRun: true });
        sum.count += Number(res.count) || 0;
        sum.smsCount += Number(res.smsCount) || 0;
        sum.lmsCount += Number(res.lmsCount) || 0;
        sum.estimatedCostWon += Number(res.estimatedCostWon) || 0;
        (res.previews || []).forEach(function (pv) {
          sum.previews.push({ phoneMasked: pv.phoneMasked || '', type: pv.type || 'SMS', bytes: Number(pv.bytes) || 0, text: pv.text || '' });
        });
        if (state.autoSms !== a) return;
      }
      a.dry = sum; a.previews = sum.previews; a.phase = 'preview'; a.error = null;
      renderModal();
    } catch (err) {
      if (state.autoSms !== a) return;
      a.phase = 'error';
      a.error = (err && err.auto) ? err.auto : solapiMapError(0, { message: (err && err.message) || '' }, null);
      renderModal();
    }
  }

  async function autoSmsConfirm() {
    var a = state.autoSms;
    if (!a || a.phase !== 'preview' || a.demo || a.sending) return;
    a.sending = true; a.phase = 'sending'; a.error = null; renderModal();
    var token = '';
    try {
      token = await LMS.teacherToken();
      if (!token) throw { auto: solapiMapError(401, null, null) };
    } catch (e1) {
      if (state.autoSms !== a) return;
      a.sending = false; a.phase = 'error'; a.error = (e1 && e1.auto) ? e1.auto : solapiMapError(401, null, null);
      renderModal(); return;
    }
    var agg = { sentCount: 0, failCount: 0, estimatedCostWon: 0, groupIds: [], results: [] };
    var sentGroups = 0, firstError = null;
    var logRows = [];   /* v3.11: sms_logs 에 남길 발송 내역 (받는 번호 1건 = 1행 · dryRun 제외) */
    for (var i = 0; i < a.groups.length; i++) {
      var g = a.groups[i];
      try {
        var res = await solapiRequest(token, { template: g.template, recipients: solapiSendRecipients(g), dryRun: false });
        agg.sentCount += Number(res.sentCount) || 0;
        agg.failCount += Number(res.failCount) || 0;
        agg.estimatedCostWon += Number(res.estimatedCostWon) || 0;
        if (res.groupId) agg.groupIds.push(String(res.groupId));
        (res.results || []).forEach(function (r, idx) {
          agg.results.push(r);
          /* v3.11: 문자 발송 내역 — 실제 발송 결과(성공/실패)만 기록 */
          var rec = g.recipients[idx] || {};
          var isSent = r.status === 'sent';
          var typ = (r.type === 'LMS' || r.type === 'MMS') ? r.type : 'SMS';
          logRows.push({
            classId: a.classId || null,
            studentId: (rec.studentIds && rec.studentIds.length === 1) ? rec.studentIds[0] : null,
            studentName: (rec.vars && rec.vars['이름']) || rec.studentName || '',
            recipientPhone: solapiMaskPhone(rec.phone || ''),
            category: a.category || 'other',
            msgType: typ,
            costWon: isSent ? (typ === 'SMS' ? SOLAPI_COST_SMS : SOLAPI_COST_LMS) : 0,
            message: solapiRenderTemplate(g.template, rec.vars || {}),
            status: isSent ? 'sent' : 'failed',
            providerMsgId: res.groupId ? String(res.groupId) : '',
            sentBy: 'teacher',
            createdAt: new Date().toISOString()
          });
        });
        sentGroups++;
      } catch (err) {
        firstError = { auto: (err && err.auto) ? err.auto : solapiMapError(0, { message: (err && err.message) || '' }, null) };
        /* v3.11: 묶음 단위 실패도 내역에 남김 — 이 묶음은 발송되지 않았어요 */
        if (g.recipients && g.recipients.length) {
          logRows.push({
            classId: a.classId || null, studentId: null,
            studentName: '일괄 발송 실패 (' + g.recipients.length + '건)',
            recipientPhone: '', category: a.category || 'other',
            msgType: 'LMS', costWon: 0,
            message: (firstError.auto && (firstError.auto.message || firstError.auto.title)) || '발송에 실패했어요.',
            status: 'failed', providerMsgId: '', sentBy: 'teacher', createdAt: new Date().toISOString()
          });
        }
        break;
      }
      if (state.autoSms !== a) return;
    }
    if (state.autoSms !== a) return;
    a.sending = false;
    if (firstError && sentGroups === 0) {
      a.phase = 'error';
      if (firstError.auto && firstError.auto.code === 'network') {
        a.error = autoSmsErrInfo('network', 0, '발송 결과를 확인하지 못했어요', '자동 발송 서버 연결 확인 필요 — 솔라피·문자 발송 기록을 확인한 뒤 다시 시도해 주세요.', { retry: false });
      } else {
        a.error = firstError.auto;
      }
      logSmsRowsSafe(logRows);
      renderModal(); return;
    }
    if (firstError) {
      agg.partialError = firstError.auto;
    }
    agg.groupCount = a.groups.length;
    agg.sentGroups = sentGroups;
    a.result = agg;
    a.phase = 'result';
    logSmsRowsSafe(logRows);   /* v3.11: 실제 발송된 문자만 내역에 기록 */
    renderModal();
  }

  function autoSmsDone() {
    var rs = state.autoSms && state.autoSms.result;
    state.autoSms = null;
    var closedSource = false;
    if (state.teacherCombo) { state.teacherCombo = null; closedSource = true; }
    if (state.attSms || state.attSmsMenu) { state.attSms = null; state.attSmsMenu = null; closedSource = true; }
    if (state.hwcSmsMenu) { state.hwcSmsMenu = null; closedSource = true; }   /* v3.10 */
    if (state.teacherSmsMenu) { state.teacherSmsMenu = null; closedSource = true; }
    renderModal();
    if (closedSource) navBack(1);
    if (rs) toast('자동 발송 완료 — 성공 ' + (rs.sentCount || 0) + '건' + ((rs.failCount || 0) ? (' · 실패 ' + rs.failCount + '건') : ''));
  }

  function autoSmsRelogin() {
    state.autoSms = null; state.attSms = null; state.attSmsMenu = null; state.teacherSmsMenu = null; state.teacherCombo = null; state.hwcSmsMenu = null;
    renderModal();
    LMS.teacherLogout();
    navBack(navDepth);
    state.screen = 'teacher-login';
    state.teacherData = null; state.teacherClassId = null; state.selectedStudentIds.clear();
    state.grade = null; state.modal = null; state.newItem = null; state.examEdit = null; state.confirm = null; state.lightbox = null; state.report = null;
    state.teacherTab = 'manage'; state.attDate = null; state.attView = 'day'; state.attReason = null;
    state.tError = '로그인이 만료됐어요. 다시 로그인한 뒤 자동 발송을 눌러 주세요.';
    renderTeacherLogin();
    window.scrollTo(0, 0);
  }

  /* ---------- v3.8: 자동 발송 문구 입력칸 (변수 칩 + ⚡ 자동 발송 버튼) ---------- */
  function autoSmsBoxHtml(sm) {
    var hasPhone = !!(sm && sm.students && sm.students.some(function (s) { return (s.phones || []).length; }));
    var tpl = sm && sm.autoTemplate != null ? sm.autoTemplate : (sm ? sm.msg : '');
    return '<div class="auto-sms-box" id="att-auto-box">' +
      '<label class="auto-sms-label" for="att-auto-template">⚡ 자동 발송 문구 <small>직접 수정 · 변수는 커서 자리에 들어가요</small></label>' +
      '<div class="auto-var-chips" role="group" aria-label="치환 변수 넣기">' +
        '<button type="button" class="sms-var-chip" id="att-chip-name" data-action="auto-var-chip" data-var="{이름}" data-for="att-auto-template" title="학생 이름이 1:1로 치환돼요">{이름}</button>' +
        '<button type="button" class="sms-var-chip" id="att-chip-class" data-action="auto-var-chip" data-var="{수업명}" data-for="att-auto-template" title="수업명이 1:1로 치환돼요">{수업명}</button>' +
      '</div>' +
      '<textarea class="combo-msg-input auto-sms-input" id="att-auto-template" rows="4" aria-label="자동 발송 문구">' + esc(tpl) + '</textarea>' +
      '<p class="auto-sms-hint" id="att-auto-hint">자동 발송 시 학생마다 실제 이름으로 1:1 치환돼요!</p>' +
      '<button type="button" class="btn primary auto-sms-go" id="att-auto-send" data-action="auto-sms-start" data-source="att"' + (hasPhone ? '' : ' disabled title="학부모님 번호가 등록된 학생이 없어요"') + '>⚡ 자동 발송 (솔라피)</button>' +
    '</div>';
  }
  function comboAutoBoxHtml(rowCount, phoneCount, zeroItem) {
    var off = zeroItem || !rowCount || !phoneCount;
    var offTitle = zeroItem ? '공개된 숙제나 시험이 등록되면 보낼 수 있어요' : '발송할 학부모님 번호가 없어요';
    return '<div class="auto-sms-box combo-auto-box' + (zeroItem ? ' is-zero' : '') + '" id="combo-auto-box">' +
      '<p class="auto-sms-hint" id="combo-auto-hint">⚡ 자동 발송은 학생마다 자기 상태(숙제 O/X · 시험 O/X)에 맞는 맞춤 문구로 나가요 — {이름} · {수업명}이 1:1 치환돼요!</p>' +
      '<button type="button" class="btn primary auto-sms-go" id="combo-auto-send" data-action="auto-sms-start" data-source="combo"' + (off ? ' disabled title="' + esc(offTitle) + '"' : '') + '>⚡ 자동 발송 (솔라피)</button>' +
    '</div>';
  }

  /* ---------- v3.8: 자동 발송 확인 · 결과 모달 ---------- */
  function renderAutoSmsModal() {
    var a = state.autoSms;
    if (!a) return '';
    var title = a.phase === 'result' ? '자동 발송 결과' : (a.phase === 'error' ? '자동 발송을 할 수 없어요' : '자동 발송 확인');
    var head = '<header class="modal-head"><div><p class="kicker" id="auto-sms-kicker">⚡ 자동 발송 · ' + esc(a.title || '') + (a.kicker ? ' · ' + esc(a.kicker) : '') + '</p><h2 id="auto-sms-title">' + title + '</h2></div>' +
      '<button class="icon-btn" data-action="auto-sms-cancel" aria-label="닫기">' + ICON.x + '</button></header>';
    var body = '', foot = '';
    if (a.phase === 'loading') {
      body = '<div class="auto-sms-loading" id="auto-sms-loading"><span class="auto-sms-spin" aria-hidden="true"></span><p>미리보기를 불러오는 중…</p><small>dryRun 미리보기 · 0원 차감 · 실제 발송 안 됨</small></div>';
      foot = '<button type="button" class="btn ghost" data-action="auto-sms-cancel" id="auto-sms-cancel-btn">취소</button>';
    } else if (a.phase === 'error') {
      var er = a.error || {};
      body = '<div class="auto-sms-error" id="auto-sms-error"><span class="auto-sms-err-ico" aria-hidden="true">⚠️</span>' +
        '<h3 id="auto-sms-err-title">' + esc(er.title || '자동 발송에 실패했어요') + '</h3>' +
        '<p id="auto-sms-err-msg">' + esc(er.message || '') + '</p>' +
        (er.code ? '<p class="auto-sms-err-code" id="auto-sms-err-code">오류: ' + esc(er.code) + (er.status ? ' · HTTP ' + er.status : '') + '</p>' : '') +
        '<p class="auto-sms-err-fallback">아래 「한 번에 문자 앱 열기」나 📱 폰 문자는 그대로 쓸 수 있어요.</p></div>';
      foot = '<button type="button" class="btn ghost" data-action="auto-sms-cancel" id="auto-sms-cancel-btn">닫기</button>' +
        (er.relogin ? '<button type="button" class="btn primary" data-action="auto-sms-relogin" id="auto-sms-relogin">다시 로그인</button>' : '') +
        (er.retry ? '<button type="button" class="btn primary" data-action="auto-sms-retry" id="auto-sms-retry">다시 시도</button>' : '');
    } else if (a.phase === 'preview' || a.phase === 'sending') {
      var dry = a.dry || {};
      var pvs = a.previews || [];
      var shown = pvs.slice(0, 3);
      var breakdown = 'SMS ' + (dry.smsCount || 0) + '건 (18원) · LMS ' + (dry.lmsCount || 0) + '건 (45원)';
      body = '<p class="auto-sms-lead" id="auto-sms-lead">학생 <b>' + a.studentCount + '명</b> · 발송 번호 <b>' + a.recipientCount + '건</b> (보호자 2 포함 · 중복 제거)</p>' +
        ((a.notes && a.notes.length) ? '<p class="auto-sms-merge" id="auto-sms-merge">같은 번호로 여러 학생 연결 <b>' + a.notes.length + '건</b>은 이름을 합쳐 1건만 보내요 — ' + a.notes.slice(0, 2).map(function (n) { return esc(n.names.join('·')) + ' (' + esc(n.phoneMasked) + ')'; }).join(' / ') + '</p>' : '') +
        '<div class="auto-sms-breakdown" id="auto-sms-breakdown">' + breakdown + '</div>' +
        '<p class="auto-sms-cost-line">예상 차감 약 <b id="auto-sms-cost">' + wonFmt(dry.estimatedCostWon) + '원</b></p>' +
        (a.demo ? '<p class="auto-sms-demo" id="auto-sms-demo-badge">데모 모드 — 실제 발송 안 됨</p>' : '') +
        '<div class="auto-sms-previews" id="auto-sms-previews" aria-label="문자 미리보기">' +
          shown.map(function (pv) {
            return '<div class="auto-sms-prev"><div class="auto-sms-prev-head"><b>' + esc(pv.phoneMasked || '') + '</b>' +
              '<span class="auto-sms-type ' + (pv.type === 'SMS' ? 'is-sms' : 'is-lms') + '">[' + esc(pv.type || 'SMS') + ' ' + (Number(pv.bytes) || 0) + 'B]</span></div>' +
              '<p class="auto-sms-prev-text">' + esc(pv.text || '') + '</p></div>';
          }).join('') +
          (pvs.length > shown.length ? '<p class="auto-sms-more" id="auto-sms-more">외 ' + (pvs.length - shown.length) + '건 미리보기</p>' : '') +
        '</div>' +
        '<p class="auto-sms-warn" id="auto-sms-warn">⚠️ 실제 학부모님 휴대폰으로 즉시 발송되며 취소할 수 없어요.</p>';
      var sendLabel = a.demo ? '데모 모드 — 실제 발송 안 됨' : ('⚡ ' + wonFmt(dry.estimatedCostWon) + '원 · ' + (dry.count || 0) + '건 실제 발송');
      foot = '<button type="button" class="btn ghost" data-action="auto-sms-cancel" id="auto-sms-cancel-btn">취소</button>' +
        '<button type="button" class="btn primary auto-sms-send" id="auto-sms-send" data-action="auto-sms-confirm"' + ((a.demo || a.sending) ? ' disabled' : '') + (a.demo ? ' title="데모 모드에서는 실제로 보낼 수 없어요"' : '') + '>' + (a.sending ? '발송 중…' : esc(sendLabel)) + '</button>';
    } else if (a.phase === 'result') {
      var rs = a.result || {};
      var fails = (rs.results || []).filter(function (r) { return r.status !== 'sent'; });
      body = '<div class="auto-sms-result" id="auto-sms-result"><span class="auto-sms-res-ico" aria-hidden="true">✅</span>' +
        '<h3 id="auto-sms-result-title">발송 성공 ' + (rs.sentCount || 0) + '건</h3>' +
        '<p class="auto-sms-result-sub" id="auto-sms-result-sub">실패 <b>' + (rs.failCount || 0) + '건</b> · 예상 비용 <b id="auto-sms-result-cost">' + wonFmt(rs.estimatedCostWon) + '원</b></p>' +
        '<dl class="auto-sms-meta"><div><dt>그룹 ID</dt><dd id="auto-sms-group-id">' + esc((rs.groupIds && rs.groupIds.length) ? rs.groupIds.join(', ') : '-') + '</dd></div></dl>' +
        (rs.partialError ? '<p class="auto-sms-partial" id="auto-sms-partial">⚠️ 일부 묶음(' + Math.max(0, (rs.groupCount || 1) - (rs.sentGroups || 0)) + '개)은 발송하지 못했어요: ' + esc(rs.partialError.message || rs.partialError.title || '') + '</p>' : '') +
        (fails.length ? '<div class="auto-sms-failed" id="auto-sms-failed"><b>실패한 번호 ' + fails.length + '건</b><ul id="auto-sms-failed-list">' + fails.map(function (r) { return '<li>' + esc(r.phoneMasked || '') + ' · ' + esc(r.type || '') + (r.error ? ' · ' + esc(r.error) : '') + '</li>'; }).join('') + '</ul></div>' : '') +
        '</div>';
      foot = '<button type="button" class="btn primary" data-action="auto-sms-done" id="auto-sms-done">확인</button>';
    }
    return '<div class="overlay auto-sms-overlay" id="auto-sms-confirm-overlay"><div class="modal-card auto-sms-card" id="auto-sms-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="auto-sms-title">' +
      head + '<div class="modal-body">' + body + '</div><div class="modal-foot">' + foot + '</div></div></div>';
  }

  function renderTeacher() {
    if (!state.teacherData) {
      app.innerHTML =
        '<header class="app-header teacher"><div class="header-inner wide">' +
          '<div class="brand"><span class="brand-mark">' + logoMark() + '</span><span class="brand-text"><b>노현주 선생님 자료실</b><small>과제 &amp; 시험 · 선생님 관리자</small></span></div>' +
          '<div class="who">' + modePillHtml() + '<button class="btn ghost small" data-action="teacher-logout">나가기</button></div>' +
        '</div></header>' +
        '<main class="teacher-main"><div class="panel card">' +
          emptyBox(LMS.mode === 'supabase'
            ? '등록된 반이 없어요. supabase/README.md 의 “반 4개 등록” SQL을 실행한 뒤 새로고침해 주세요.'
            : '반이 없어요.') +
          '<button class="btn ghost small" data-action="teacher-logout">나가기</button>' +
        '</div></main>';
      return;
    }
    var d = state.teacherData, stats = computeStats(d);
    var attOn = state.teacherTab === 'attendance'; /* v3.4: 선생님 반 상세 탭 — 수업 현황 | 출석부 */
    var hwOn = state.teacherTab === 'homework';   /* v3.10: 숙제 체크 탭 */
    var logsOn = state.teacherTab === 'smslogs';  /* v3.11: 문자 내역 탭 */
    var focusTab = attOn || hwOn || logsOn;       /* 출석부·숙제 체크·문자 내역은 수업 현황 대신 전체 화면 패널 */
    app.innerHTML =
      '<header class="app-header teacher">' +
        '<div class="header-inner wide">' +
          '<div class="brand"><span class="brand-mark">' + logoMark() + '</span><span class="brand-text"><b>노현주 선생님 자료실</b><small>과제 &amp; 시험 · 선생님 관리자</small></span></div>' +
          '<div class="who">' + modePillHtml() + '<span class="who-name">선생님</span><button class="btn ghost small" data-action="teacher-logout">나가기</button></div>' +
        '</div>' +
      '</header>' +
      '<main class="teacher-main' + (focusTab ? ' att-mode' : '') + '">' +
        (focusTab ? '' : renderUnitControl(d)) +
        '<div class="academy-tabs" role="tablist" aria-label="학원 선택">' + ['A', 'B'].map(function (ac) {
          var list = teacherClassesInAcademy(ac);
          var on = state.teacherAcademy === ac;
          return '<button type="button" class="academy-tab academy-' + ac + ' ' + (on ? 'on' : '') + '" data-action="teacher-academy" data-academy="' + ac + '" aria-pressed="' + (on ? 'true' : 'false') + '"><b>학원 ' + ac + '</b> <span>· ' + list.length + '개 반</span></button>';
        }).join('') + '</div>' +
        '<div class="teacher-top">' +
          '<div class="class-tabs" role="tablist">' + teacherClassesInAcademy(state.teacherAcademy).map(function (c) {
            return '<button class="class-tab book-' + c.textbook + ' ' + (c.id === state.teacherClassId ? 'on' : '') + '" data-action="teacher-class" data-id="' + c.id + '"><i></i><span>' + esc(c.name) + '</span></button>';
          }).join('') + '</div>' +
          (focusTab ? '' : '<div class="teacher-actions">' +
            '<button class="btn primary" data-action="open-new">＋ 숙제·시험·강의 등록</button>' +
            '<button class="btn ghost" data-action="export-csv">⬇ CSV 내보내기</button>' +
          '</div>') +
        '</div>' +
        /* v3.4: 반 상세 탭 — 수업 현황 | 출석부 · v3.10: 숙제 체크 */
        '<div class="teacher-view-tabs" role="tablist" aria-label="반 상세 탭">' +
          '<button type="button" role="tab" class="tv-tab ' + (focusTab ? '' : 'on') + '" data-action="teacher-tab" data-tab="manage" aria-selected="' + (focusTab ? 'false' : 'true') + '">수업 현황</button>' +
          '<button type="button" role="tab" class="tv-tab ' + (attOn ? 'on' : '') + '" data-action="teacher-tab" data-tab="attendance" aria-selected="' + (attOn ? 'true' : 'false') + '">출석부</button>' +
          '<button type="button" role="tab" class="tv-tab ' + (hwOn ? 'on' : '') + '" data-action="teacher-tab" data-tab="homework" aria-selected="' + (hwOn ? 'true' : 'false') + '">숙제 체크</button>' +
          '<button type="button" role="tab" class="tv-tab ' + (logsOn ? 'on' : '') + '" data-action="teacher-tab" data-tab="smslogs" aria-selected="' + (logsOn ? 'true' : 'false') + '">문자 내역</button>' +
        '</div>' +
        (attOn ? renderAttendance(d) : (hwOn ? renderHomeworkCheck(d) : (logsOn ? renderSmsLogs(d) : (
        comboSmsEntry(d, stats) +
        smsTargetRow(d) +
        '<div class="sms-banner-row">' +
          '<p class="sms-notice"><span class="sms-ico">📱</span><span class="sms-text">폰 문자 버튼은 <b>소수 개별(5~10명) 발송용</b>이에요 · 단체 반복 발송은 스팸 차단 주의</span></p>' +
          '<div class="sms-self-test">' +
            '<input class="input sm self-sms-phone" id="self-sms-phone" type="tel" inputmode="tel" autocomplete="off" value="' + SELF_TEST_DEFAULT_PHONE + '" placeholder="010-0000-0000" aria-label="테스트 문자 받을 전화번호">' +
            '<button type="button" class="btn tiny sms" id="self-sms-test" data-action="self-sms-test" title="입력한 번호로 테스트 문자 링크 열기">📱 내 폰 문자 테스트</button>' +
            '<small>번호를 넣고 1회 테스트 · 실제 전송 전 문자 앱에서 내용 확인</small>' +
          '</div>' +
        '</div>' +
        '<div class="summary-grid">' + summaryCards(stats, d) + '</div>' +
        '<div class="teacher-grid">' +
          '<div class="teacher-main-col">' + renderHwPanels(d) + renderExamPanels(d) + renderLecturesPanel(d) + '</div>' +
          '<aside class="teacher-aside">' + renderFocusPanel(stats, d) + renderMissingPanel(stats, d) + renderRosterPanel(d) + '</aside>' +
        '</div>'
        )))) +
      '</main>' +
      '<footer class="site-foot">노현주 선생님 · 물리·화학</footer>';
    if (!focusTab) syncRosterCheckAll();
  }

  /* v2: 반 탭 상단 「현재 진도 단원: [N단원 ▾] [−] [+]」 컨트롤 */
  function renderUnitControl(d) {
    var cls = d['class'];
    var total = totalUnits(cls);
    var cur = Math.max(1, Math.min(total, Number(cls.unlockedUnit) || 1));
    var opts = '';
    for (var u = 1; u <= total; u++) opts += '<option value="' + u + '"' + (u === cur ? ' selected' : '') + '>' + u + '단원</option>';
    var rangeTxt = cur === 1 ? '1단원' : ('1~' + cur + '단원');
    return '<section class="card unit-ctl book-' + cls.textbook + '" id="unit-ctl" aria-label="현재 진도 단원">' +
      '<div class="uc-main">' +
        '<span class="uc-label">현재 진도 단원</span>' +
        '<div class="uc-controls">' +
          '<span class="uc-select-wrap"><select id="tu-select" class="input uc-select" aria-label="현재 진도 단원">' + opts + '</select></span>' +
          '<button type="button" class="uc-btn" data-action="unit-step" data-delta="-1" aria-label="한 단원 내리기" title="한 단원 내리기"' + (cur <= 1 ? ' disabled' : '') + '>−</button>' +
          '<button type="button" class="uc-btn" data-action="unit-step" data-delta="1" aria-label="한 단원 올리기" title="한 단원 올리기"' + (cur >= total ? ' disabled' : '') + '>+</button>' +
        '</div>' +
      '</div>' +
      '<p class="uc-note"><b>' + esc(cls.name) + '</b> 학생 화면에 <b>' + rangeTxt + '</b> 복습카드가 열려 있어요 (전체 ' + total + '단원 · ' + (cur < total ? '다음 ' + (cur + 1) + '단원은 🔒 아직 (진도 전)' : '모든 단원 열림') + ')</p>' +
    '</section>';
  }

  function summaryCards(stats, d) {
    return '' +
      '<div class="sum-card c-mint"><span class="sum-ico">' + ICON.people + '</span><div class="sum-main"><b>' + stats.nS + '<small>명</small></b><span>재원 학생</span></div><em>' + esc(d['class'].schedule || '우리 반') + '</em></div>' +
      '<div class="sum-card c-sky"><span class="sum-ico">' + ICON.camera + '</span><div class="sum-main"><b>' + stats.hwRate + '<small>%</small></b><span>숙제 제출률</span></div><em>' + stats.hwSubs + ' / ' + stats.hwTotal + '건 · 채점 ' + stats.graded + '</em></div>' +
      '<div class="sum-card c-gold"><span class="sum-ico">' + ICON.clip + '</span><div class="sum-main"><b>' + stats.examRate + '<small>%</small></b><span>시험 응시율</span></div><em>' + stats.examStudents + ' / ' + stats.nS + '명 · 시험 ' + stats.examPublished + '개' + (stats.examDrafts ? ' · 초안 ' + stats.examDrafts + '개' : '') + '</em></div>' +
      '<div class="sum-card c-lav"><span class="sum-ico">' + ICON.target + '</span><div class="sum-main"><b>' + (stats.avgAcc === null ? '–' : stats.avgAcc + '<small>%</small>') + '</b><span>평균 정답률</span></div><em>' + stats.attempts.length + '건 응시 기준</em></div>' +
      '<div class="sum-card c-rose ' + (stats.focus.length ? 'alert' : '') + '"><span class="sum-ico">' + ICON.alert + '</span><div class="sum-main"><b>' + stats.focus.length + '<small>명</small></b><span>집중 보완</span></div><em>정답률 30% 이하 자동 표시</em></div>';
  }

  function renderHwPanels(d) {
    if (!d.assignments.length) {
      return '<section class="panel card"><div class="panel-head"><div class="panel-title"><h3>숙제 제출 현황</h3></div></div>' + emptyBox('등록된 숙제가 없어요. [+ 숙제·시험·강의 등록]으로 첫 숙제를 만들어 보세요.') + '</section>';
    }
    var studs = activeStudents(d), idSet = activeIdSet(d);
    return d.assignments.map(function (a) {
      var subs = d.submissions.filter(function (s) { return s.assignmentId === a.id && idSet[s.studentId]; });
      var gradedCount = subs.filter(function (s) { return s.status === 'graded'; }).length;
      var due = dueLabel(a.dueAt);
      /* v3.6: 상태 필터 칩 — 전체 | 제출 | 미제출 */
      var entries = hwPanelEntries(d, a);
      var subCount = entries.filter(function (x) { return !!x.sub; }).length;
      var flt = hwFilterOf(a.id);
      var shownEntries = entries.filter(function (x) { return flt === 'all' || (flt === 'sub' ? !!x.sub : !x.sub); });
      var rows = shownEntries.map(function (en) {
        var st = en.st, sub = en.sub;
        var nameCell = '<td class="td-name"><span class="mini-avatar">' + esc(st.name.slice(0, 1)) + '</span>' + esc(st.name) + '</td>';
        var smsCell = '<td class="td-sms">' + smsActions(st, buildSmsMessage(d, st)) + '</td>';
        if (!sub) {
          return '<tr class="row-none">' + nameCell + '<td><span class="badge todo">미제출</span></td><td class="muted">–</td><td class="muted">–</td><td class="muted">–</td><td><span class="muted">–</span></td>' + smsCell + '</tr>';
        }
        if (sub.status === 'graded') {
          var total = LMS.totalScore(sub);
          var marks = (sub.marks || []).map(function (m) { return markSpan(m, 'sm'); }).join('');
          return '<tr>' + nameCell + '<td><span class="badge done">채점 완료</span></td><td>' + sub.files.length + '장</td><td><span class="marks-cell">' + marks + '</span></td>' +
            '<td><b>' + total + '</b><small class="bd-mini">' + sub.scoreSubmit + '·' + sub.scoreCompletion + '·' + sub.scoreAccuracy + '</small></td>' +
            '<td><button class="btn tiny" data-action="open-grade" data-id="' + sub.id + '">보기·채점</button></td>' + smsCell + '</tr>';
        }
        return '<tr>' + nameCell + '<td><span class="badge submitted">제출 완료</span></td><td>' + sub.files.length + '장</td><td><span class="muted">채점 전</span></td><td class="muted">–</td>' +
          '<td><button class="btn tiny primary" data-action="open-grade" data-id="' + sub.id + '">채점하기</button></td>' + smsCell + '</tr>';
      }).join('');
      if (!shownEntries.length) {
        rows = '<tr class="row-none hwx-empty-row"><td class="hwx-empty-cell" colspan="7">' + (flt === 'sub' ? '아직 제출한 학생이 없어요.' : '모두 제출했어요! 🎉') + '</td></tr>';
      }
      return '<section class="panel card hw-panel" data-hw-id="' + esc(a.id) + '">' +
        '<div class="panel-head">' +
          '<div class="panel-title">' +
            '<div class="tag-row"><span class="tag ' + (a.required ? 'req' : 'opt') + '">' + (a.required ? '[필수]' : '[선택]') + '</span><span class="tag kind-hw">숙제</span></div>' +
            '<h3>' + esc(a.title) + '</h3>' +
            '<p class="muted">마감 ' + fmtDate(a.dueAt) + ' <span class="due-chip ' + due.cls + '">' + due.text + '</span></p>' +
          '</div>' +
          '<div class="panel-stats"><span><b>' + subCount + '</b>/' + studs.length + ' 제출</span><span><b>' + gradedCount + '</b> 채점</span></div>' +
        '</div>' +
        hwFilterBar(a, studs.length, subCount, flt) +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>학생</th><th>제출</th><th>사진</th><th>O / /</th><th>점수</th><th>채점</th><th>문자</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</section>';
    }).join('');
  }

  function renderExamPanels(d) {
    if (!d.exams.length) {
      return '<section class="panel card"><div class="panel-head"><div class="panel-title"><h3>시험 응시 현황</h3></div></div>' + emptyBox('등록된 온라인 시험이 없어요. [+ 숙제·시험·강의 등록]에서 시험을 만들어 보세요.') + '</section>';
    }
    var studs = activeStudents(d), idSet = activeIdSet(d);
    return d.exams.map(function (e) {
      var qs = d.questions.filter(function (q) { return q.examId === e.id; });
      var atts = d.attempts.filter(function (a) { return a.examId === e.id && idSet[a.studentId]; });
      var avg = atts.length ? Math.round(atts.reduce(function (s, a) { return s + a.accuracy; }, 0) / atts.length) : null;
      /* v3.6: 상태 필터 칩 — 전체 | 응시 | 미응시 */
      var entries = examPanelEntries(d, e);
      var attCount = entries.filter(function (x) { return !!x.att; }).length;
      var eflt = examFilterOf(e.id);
      var shownEntries = entries.filter(function (x) { return eflt === 'all' || (eflt === 'att' ? !!x.att : !x.att); });
      var rows = shownEntries.map(function (en) {
        var st = en.st, att = en.att;
        var nameCell = '<td class="td-name"><span class="mini-avatar">' + esc(st.name.slice(0, 1)) + '</span>' + esc(st.name) + '</td>';
        if (!att) return '<tr class="row-none">' + nameCell + '<td><span class="badge todo">미응시</span></td><td class="muted">–</td><td class="muted">–</td><td class="muted">–</td><td class="muted">–</td><td class="td-sms">' + smsActions(st, buildSmsMessage(d, st)) + '</td></tr>';
        var low = att.accuracy <= 30;
        var wrongNos = (att.detail || []).map(function (x, i) { return x.correct ? null : (i + 1); }).filter(function (x) { return x; });
        return '<tr class="' + (low ? 'row-focus' : '') + '">' + nameCell +
          '<td><span class="badge done">응시 완료</span></td>' +
          '<td>' + att.correctCount + ' / ' + att.totalCount + '</td>' +
          '<td><div class="acc-cell"><span class="acc-bar"><i style="width:' + att.accuracy + '%"></i></span><b>' + att.accuracy + '%</b></div></td>' +
          '<td>' + Math.round(att.accuracy / 10) + '<small class="bd-mini">/10</small></td>' +
          '<td>' + (low ? '<span class="badge focus">집중 보완</span>' + (wrongNos.length ? ' <small class="muted">' + wrongNos.join(', ') + '번</small>' : '') : (wrongNos.length ? '<small class="muted">' + wrongNos.length + '개 오답</small>' : '<small class="muted">만점!</small>')) + '</td>' +
          '<td class="td-sms">' + smsActions(st, buildSmsMessage(d, st, low ? { focusAttempt: att } : {})) + '</td></tr>';
      }).join('');
      if (!shownEntries.length) {
        rows = '<tr class="row-none hwx-empty-row"><td class="hwx-empty-cell" colspan="7">' + (eflt === 'att' ? '아직 응시한 학생이 없어요.' : '모두 응시했어요! 🎉') + '</td></tr>';
      }
      var due = dueLabel(e.dueAt);
      var pub = isExamPublished(e);   /* v3.1: 공개 중 ↔ 비공개 초안 */
      return '<section class="panel card exam-panel ' + (pub ? 'is-pub' : 'is-draft') + '" data-exam-id="' + esc(e.id) + '">' +
        '<div class="panel-head">' +
          '<div class="panel-title">' +
            '<div class="tag-row"><span class="tag kind-ex">온라인 시험</span>' +
              (pub
                ? '<span class="badge exam-status published" data-exam-status="published">공개 중</span>'
                : '<span class="badge exam-status draft" data-exam-status="draft">비공개 초안</span>') +
              (e.paperUrl ? '<span class="tag paper">📎 시험지</span>' : '') + '<span class="tag neutral">' + qs.length + '문항 · ' + e.durationMin + '분</span></div>' +
            '<h3>' + esc(e.title) + '</h3>' +
            '<p class="muted">마감 ' + fmtDate(e.dueAt) + ' <span class="due-chip ' + due.cls + '">' + due.text + '</span>' + (pub ? '' : ' · <b class="draft-only">학생 화면에 아직 안 보여요</b>') + '</p>' +
          '</div>' +
          '<div class="panel-stats exam-panel-stats"><span><b>' + attCount + '</b>/' + studs.length + ' 응시</span><span>평균 <b>' + (avg === null ? '–' : avg + '%') + '</b></span>' +
            '<span class="exam-pub-actions">' +
              '<button type="button" class="btn tiny ghost" data-action="open-exam-edit" data-id="' + esc(e.id) + '" title="시험 문항 미리보기 · 수정">문항 보기·수정</button>' +
              (pub
                ? '<button type="button" class="btn tiny ghost exam-pub-toggle" data-action="toggle-exam-publish" data-id="' + esc(e.id) + '" data-next="0" title="학생 화면에서 숨겨요">비공개로 전환</button>'
                : '<button type="button" class="btn tiny primary exam-pub-toggle" data-action="toggle-exam-publish" data-id="' + esc(e.id) + '" data-next="1" title="지금 학생 화면에 공개해요">공개하기</button>') +
            '</span>' +
          '</div>' +
        '</div>' +
        (pub ? '' : '<p class="exam-draft-note">🔒 <b>비공개 초안</b>이에요 — 학생 화면에 보이지 않고 응시할 수 없어요. 문항을 다듬은 뒤 <b>공개하기</b>를 누르면 학생에게 바로 열려요.</p>') +
        renderExamExtraTeacher(e) +
        examFilterBar(e, studs.length, attCount, eflt) +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>학생</th><th>응시</th><th>정답</th><th>정답률</th><th>환산(10점)</th><th>비고</th><th>문자</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</section>';
    }).join('');
  }

  /* v2.6: 선생님 화면 — 강의별 시청 현황 (시청 완료 N / M명 · 시청 중 · 풀타임/건너뜀 · 배속) */
  function teacherLessonStats(d, lessonId) {
    var studs = activeStudents(d);
    var rows = (d.lessonProgress || []).filter(function (p) { return p.lessonId === lessonId; });
    var byStudent = {};
    rows.forEach(function (p) { byStudent[p.studentId] = p; });
    var completed = [], watching = [], none = [], full = 0, skipped = 0, manual = 0, rewatch = 0;
    studs.forEach(function (st) {
      var p = byStudent[st.id] || null;
      var count = p ? (Number(p.completedCount) || 0) : 0;
      var pos = p ? (Number(p.lastPositionSec) || 0) : 0;
      var dur = p ? (Number(p.durationSec) || 0) : 0;
      var isComp = count >= 1 || !!(p && p.status === 'completed');
      if (isComp) {
        completed.push({ st: st, p: p });
        if (!(dur > 0)) manual++;
        else {
          var pct = Math.min(100, Math.round((Number(p.uniqueWatchedSec) || 0) / dur * 100));
          if (p.isFullWatch || pct >= FULL_WATCH_PCT) full++; else skipped++;
          if (isRewatching(p)) rewatch++;
        }
      } else if (p && (pos > 0 || p.status === 'watching')) {
        watching.push({ st: st, p: p });
      } else if (p) {
        none.push({ st: st, p: p });
      } else {
        none.push({ st: st, p: null });
      }
    });
    return { total: studs.length, completed: completed, watching: watching, none: none, full: full, skipped: skipped, manual: manual, rewatch: rewatch };
  }
  function teacherStudentProgressRow(entry, kind) {
    var st = entry.st, p = entry.p;
    var pills = '';
    var f = formatWatchCount(p);
    if (f) pills += '<span class="t-lp-pill ' + f.cls + '">' + esc(f.text) + '</span>';
    if (kind === 'completed' && p) {
      var info = teacherWatchInfo(p);
      if (info) pills += '<span class="t-lp-pill ' + info.cls + '">' + esc(info.text) + '</span>';
      var rtxt = teacherRateText(p);
      if (rtxt) pills += '<span class="t-lp-pill tp-rate">' + esc(rtxt) + '</span>';
    } else if (kind === 'watching' && p) {
      var rtxt2 = teacherRateText(p);
      if (rtxt2) pills += '<span class="t-lp-pill tp-rate">' + esc(rtxt2) + '</span>';
    }
    if (!f) pills += '<span class="t-lp-pill tp-none">미시청</span>';
    return '<li class="t-lp-stu" data-student-id="' + esc(st.id) + '">' +
      '<span class="mini-avatar">' + esc(st.name.slice(0, 1)) + '</span>' +
      '<span class="t-lp-name">' + esc(st.name) + '</span>' +
      '<span class="t-lp-pills">' + pills + '</span>' +
    '</li>';
  }
  function teacherLessonProgressBlock(l, d) {
    var s = teacherLessonStats(d, l.id);
    var sum = '<div class="t-lp-sum" data-lp-lesson="' + l.id + '">' +
      '<span class="t-lp-chip tp-done" data-lp-sum-done>시청 완료 <b>' + s.completed.length + '</b> / ' + s.total + '명</span>' +
      '<span class="t-lp-chip tp-watch" data-lp-sum-watch>시청 중 <b>' + s.watching.length + '</b>명</span>' +
      (s.full ? '<span class="t-lp-chip tp-full" data-lp-sum-full>풀타임 ✓ <b>' + s.full + '</b>명</span>' : '') +
      (s.skipped ? '<span class="t-lp-chip tp-skip" data-lp-sum-skip>⚠️ 건너뜀 <b>' + s.skipped + '</b>명</span>' : '') +
      (s.manual ? '<span class="t-lp-chip tp-manual" data-lp-sum-manual>수동 완료 <b>' + s.manual + '</b>명</span>' : '') +
    '</div>';
    var group = function (title, list, kind, emptyTxt) {
      return '<div class="t-lp-group">' +
        '<p class="t-lp-group-head"><span class="t-lp-group-name ' + (kind === 'completed' ? 'tp-done' : (kind === 'watching' ? 'tp-watch' : 'tp-none')) + '">' + title + '</span><b>' + list.length + '</b>명</p>' +
        (list.length
          ? '<ul class="t-lp-list">' + list.map(function (e) { return teacherStudentProgressRow(e, kind); }).join('') + '</ul>'
          : '<p class="t-lp-empty">' + emptyTxt + '</p>') +
      '</div>';
    };
    var details = '<details class="t-lp-details">' +
      '<summary class="t-lp-more">학생별 시청 현황 보기 <span class="t-lp-more-count">' + s.completed.length + ' / ' + s.total + '명</span></summary>' +
      '<div class="t-lp-groups">' +
        group('시청 완료', s.completed, 'completed', '아직 완료한 학생이 없어요.') +
        group('시청 중', s.watching, 'watching', '지금 보고 있는 학생이 없어요.') +
        group('미시청', s.none, 'none', '모두 시작했어요!') +
      '</div>' +
    '</details>';
    return sum + details;
  }

  /* v3.9: 선생님 — 강의·자료 탭의 강좌 추가자료(kind='extra') · 시험대비 자료함(kind='prep') 관리 */
  function renderClassMatTeacher(kind) {
    var d = state.teacherData || {};
    var list = (d.classMaterials || []).filter(function (m) { return (m.kind || 'extra') === kind; });
    var busy = state.classMatBusy && state.classMatBusy.kind === kind;
    var isPrep = kind === 'prep';
    var title = isPrep ? '🗂 시험대비 자료함' : '📚 강좌 추가자료';
    var sub = isPrep ? '성취도평가 매칭 PDF · 학생 강의/자료 탭 접이식 섹션에 보여요' : '카드형 핵심 요약 & 연습 PDF · 학생 강의/자료 탭에 보여요';
    var items = list.map(function (m) {
      return '<li class="exam-extra-item" data-id="' + esc(m.id) + '" data-path="' + esc(m.path) + '">' +
        '<span class="exam-extra-ico" aria-hidden="true">📄</span>' +
        '<span class="exam-extra-name">' + esc(m.name) + '</span>' +
        '<span class="exam-extra-size">' + esc(fmtFileSize(m.size)) + '</span>' +
        '<button type="button" class="btn tiny ghost exam-extra-del" data-action="class-mat-delete" data-id="' + esc(m.id) + '" data-path="' + esc(m.path) + '" aria-label="' + esc(m.name + ' 삭제') + '">삭제</button>' +
      '</li>';
    }).join('');
    var addHtml;
    if (busy) {
      addHtml = '<span class="btn tiny primary class-mat-upload is-busy" id="class-mat-busy-' + kind + '">올리는 중…</span>';
    } else {
      addHtml = '<label class="btn tiny primary class-mat-upload" for="class-mat-file-' + kind + '" id="class-mat-upload-' + kind + '">PDF 올리기</label>' +
        '<input type="file" id="class-mat-file-' + kind + '" class="class-mat-input" data-kind="' + kind + '" accept="application/pdf,.pdf" multiple hidden>';
    }
    return '<div class="exam-extra class-mat-block" id="class-mat-' + kind + '" data-class-mat="' + kind + '">' +
      '<div class="exam-extra-head">' +
        '<span class="exam-extra-title">' + title + '</span>' +
        '<span class="exam-extra-sub">' + sub + '</span>' +
        addHtml +
      '</div>' +
      (list.length
        ? '<ul class="exam-extra-list" id="class-mat-list-' + kind + '">' + items + '</ul>'
        : '<p class="exam-extra-empty" id="class-mat-empty-' + kind + '">아직 등록된 자료가 없어요. PDF를 올리면 학생 강의/자료 탭에 바로 보여요.</p>') +
    '</div>';
  }
  async function uploadClassMatFiles(kind, files) {
    var d = state.teacherData;
    if (!d || !files || !files.length) return;
    var k = kind === 'prep' ? 'prep' : 'extra';
    var list = (d.classMaterials || []).filter(function (m) { return (m.kind || 'extra') === k; });
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
      if (!isPdf) { toast('PDF 파일만 올릴 수 있어요 (' + (f.name || '파일') + ')'); continue; }
      if (f.size > EXAM_EXTRA_MAX_BYTES) { toast('PDF는 20MB 이하만 올릴 수 있어요 (' + f.name + ')'); continue; }
      if (!f.size) { toast('빈 파일은 올릴 수 없어요 (' + f.name + ')'); continue; }
      state.classMatBusy = { kind: k, name: f.name };
      rerender(renderTeacher);
      try {
        var res = await LMS.uploadClassMaterial({ classId: d['class'].id, kind: k, unit: '', name: f.name, size: f.size, sortOrder: list.length + 1, blob: f });
        if (res && res.material) { d.classMaterials = (d.classMaterials || []).concat([res.material]); list = list.concat([res.material]); }
        state.classMatBusy = null;
        rerender(renderTeacher);
        toast((k === 'prep' ? '시험대비 자료' : '강좌 추가자료') + ' 「' + f.name + '」를 올렸어요');
      } catch (err) {
        state.classMatBusy = null;
        rerender(renderTeacher);
        toast((err && err.message) || '자료를 올리지 못했어요');
      }
    }
  }
  async function doDeleteClassMat(id, path) {
    var d = state.teacherData;
    if (!d) return;
    var item = (d.classMaterials || []).filter(function (m) { return m.id === id; })[0];
    try {
      await LMS.deleteClassMaterial({ id: id, path: path });
      d.classMaterials = (d.classMaterials || []).filter(function (m) { return m.id !== id; });
      rerender(renderTeacher);
      toast((item && item.kind === 'prep' ? '시험대비 자료' : '강좌 추가자료') + '를 삭제했어요');
    } catch (err) {
      toast((err && err.message) || '자료를 삭제하지 못했어요');
    }
  }

  function renderLecturesPanel(d) {
    var lessons = (d.lessons || []).slice().sort(function (a, b) { return new Date(a.publishAt) - new Date(b.publishAt); });
    var head = '<div class="panel-head">' +
      '<div class="panel-title">' +
        '<div class="tag-row"><span class="tag kind-lecture">강의 · 자료</span><span class="tag neutral">' + lessons.length + '개</span></div>' +
        '<h3>강의 · 자료</h3>' +
        '<p class="muted">YouTube 일부 공개 링크 + 단원 자료(PDF · 링크) · 공개일이 되면 학생 화면에 열려요</p>' +
      '</div>' +
      '<div class="panel-stats"><button class="btn tiny primary" data-action="open-new-lesson">＋ 강의 추가</button></div>' +
    '</div>';
    if (!lessons.length) return '<section class="panel card">' + head + emptyBox('등록된 강의가 없어요. [+ 강의 추가]로 첫 강의를 올려 보세요.') + renderClassMatTeacher('extra') + renderClassMatTeacher('prep') + '</section>';
    return '<section class="panel card">' + head +
      '<div class="lecture-list">' + lessons.map(function (l) {
        var ok = isPublished(l);
        var vid = youtubeId(l.youtubeUrl);
        return '<div class="lecture-row" data-lesson-id="' + esc(l.id) + '">' +
          '<span class="lecture-ico ' + (ok ? '' : 'locked') + '">' + (ok ? ICON.video : ICON.lock) + '</span>' +
          '<div class="lecture-main">' +
            '<div class="tag-row">' + (l.unit ? '<span class="tag unit">' + esc(l.unit) + '</span>' : '') + (ok ? '<span class="badge submitted">공개됨</span>' : '<span class="badge todo">공개 예정</span>') + '</div>' +
            '<b>' + esc(l.title) + '</b>' +
            '<small class="muted">공개 ' + fmtDate(l.publishAt) + ' · ' + (vid ? 'YouTube 연결됨' : (LMS.mode === 'demo' ? 'YouTube URL 없음(데모)' : 'YouTube 링크 없음')) + ' · 자료 ' + (l.resources || []).length + '개</small>' +
            teacherLessonProgressBlock(l, d) +
          '</div>' +
        '</div>';
      }).join('') + '</div>' + renderClassMatTeacher('extra') + renderClassMatTeacher('prep') + '</section>';
  }

  function renderFocusPanel(stats, d) {
    var html = '<section class="focus-panel card">' +
      '<div class="focus-head"><span class="focus-icon">' + ICON.alert + '</span><div><h3>집중 보완 학생</h3><p>정답률 30% 이하 · 자동 표시</p></div>' + (stats.focus.length ? '<span class="count-pill focus">' + stats.focus.length + '명</span>' : '') + '</div>';
    if (!stats.focus.length) {
      html += '<p class="focus-empty">지금은 정답률 30% 이하인 학생이 없어요.<br>참 잘하고 있네요!</p>';
    } else {
      html += stats.focus.map(function (f) {
        return f.attempts.map(function (att) {
          var e = d.exams.filter(function (x) { return x.id === att.examId; })[0] || { title: '시험' };
          var wrong = (att.detail || []).map(function (x, i) { return x.correct ? null : (i + 1); }).filter(function (x) { return x; });
          return '<div class="focus-item">' +
            '<div class="focus-top"><span class="mini-avatar">' + esc(f.student.name.slice(0, 1)) + '</span><b>' + esc(f.student.name) + '</b><span class="badge focus">정답률 ' + att.accuracy + '%</span></div>' +
            '<p class="focus-exam">' + esc(e.title) + '</p>' +
            '<div class="acc-bar"><i style="width:' + att.accuracy + '%"></i></div>' +
            '<p class="focus-note">' + att.correctCount + '/' + att.totalCount + ' 정답' + (wrong.length ? ' · ' + wrong.join(', ') + '번 오답' : '') + '</p>' +
            smsActions(f.student, buildSmsMessage(d, f.student, { focusAttempt: att })) +
          '</div>';
        }).join('');
      }).join('');
    }
    html += '<p class="side-note">📱 소수 개별(5~10명) 발송용 · 단체 반복 발송은 스팸 차단 주의</p></section>';
    return html;
  }

  function renderMissingPanel(stats, d) {
    var html = '<section class="missing-panel card">' +
      '<div class="focus-head missing-head"><span class="missing-icon">' + ICON.clock + '</span><div><h3>이번 주 미완료</h3><p>미제출 숙제 · 미응시 시험</p></div>' + (stats.missing.length ? '<span class="count-pill">' + stats.missing.length + '명</span>' : '') + '</div>';
    if (!stats.missing.length) {
      html += '<p class="focus-empty">미완료 학생이 없어요. 모두 잘 마쳤네요!</p>';
    } else {
      html += stats.missing.map(function (m) {
        var tags = [];
        if (m.missHw.length) tags.push('숙제 ' + m.missHw.length);
        if (m.missEx.length) tags.push('시험 ' + m.missEx.length);
        return '<div class="missing-item">' +
          '<div class="focus-top"><span class="mini-avatar">' + esc(m.student.name.slice(0, 1)) + '</span><b>' + esc(m.student.name) + '</b><span class="missing-tags">' + tags.join(' · ') + '</span></div>' +
          smsActions(m.student, buildSmsMessage(d, m.student)) +
        '</div>';
      }).join('');
    }
    html += '</section>';
    return html;
  }

  function renderRosterPanel(d) {
    var act = activeStudents(d).length;
    var nSel = rosterSelected(d).length;
    var allSel = act > 0 && nSel === act;
    var partial = nSel > 0 && !allSel;
    var checkAllLabel = allSel ? '선택 해제' : '전체 선택';
    var selectRow = '<div class="roster-select-row">' +
      '<label class="roster-check-all-label" for="roster-check-all">' +
        '<input type="checkbox" id="roster-check-all" class="roster-check" data-action="roster-check-all" data-partial="' + (partial ? '1' : '0') + '"' + (allSel ? ' checked' : '') + ' aria-label="' + checkAllLabel + '">' +
        '<span class="roster-check-all-text">' + checkAllLabel + '</span>' +
      '</label>' +
      (partial ? '<button type="button" class="roster-clear-btn" data-action="roster-select-clear">선택 해제</button>' : '') +
      '<span class="roster-sel-count' + (nSel ? ' on' : '') + '" id="roster-sel-count">' + nSel + '명 선택</span>' +
    '</div>';
    return '<section class="roster-panel card">' +
      '<div class="focus-head roster-head"><span class="roster-icon">' + ICON.people + '</span><div><h3>학생 명단 · 재원 관리</h3><p>재원 ' + act + '명 · 퇴원 ' + (d.students.length - act) + '명</p></div>' +
        '<button type="button" class="btn tiny ghost roster-add-btn" data-action="open-student-new" title="이 반에 학생 추가">＋ 학생 추가</button></div>' +
      selectRow +
      '<div class="roster-list">' + sortStudentsKo(d.students).map(function (s) {   /* v3.8.2: 가나다 순 */
        var on = s.active !== false;
        var checked = on && state.selectedStudentIds.has(s.id);
        var stTxt = on ? '재원' : ('퇴원' + (s.withdrawnAt ? ' · ' + fmtDate(s.withdrawnAt) : ''));
        /* v2.3: 번호는 번호 덩어리 단위로만 줄바꿈되게 감싼다 (010-0000-1001 중간에서 잘리지 않게)
           v3.2: 두 번째 학부모님 번호(parent_phone_2)가 있으면 「보호자 2」 배지와 함께 나란히 보여 준다 */
        var p1Txt = stParentPhone(s), p2Txt = stParentPhone2(s), spTxt = stStudentPhone(s);
        var phTxt = (p1Txt || p2Txt || spTxt)
          ? ' · <span class="ph">학부모 <span class="ph-num">' + esc(p1Txt || '미입력') + '</span></span>' +
            (p2Txt ? ' <span class="ph ph-p2"><i class="p2-badge">보호자 2</i> <span class="ph-num">' + esc(p2Txt) + '</span></span>' : '') +
            ' / <span class="ph">학생 <span class="ph-num">' + esc(spTxt || '미입력') + '</span></span>'
          : ' · 번호 미입력';
        /* v2.4: 행 왼쪽 체크박스 — 퇴원생(is_active = false)은 전체 선택·단체 문자 대상에서 빠짐(1:1 📱 는 가능) */
        var checkBox = on
          ? '<input type="checkbox" class="roster-check roster-row-check" data-action="roster-check" data-id="' + esc(s.id) + '"' + (checked ? ' checked' : '') + ' aria-label="' + esc(s.name + ' 학생 선택') + '">'
          : '<input type="checkbox" class="roster-check roster-row-check is-off" data-action="roster-check-off" data-id="' + esc(s.id) + '" aria-disabled="true" aria-label="' + esc(s.name + ' (퇴원생) 단체 문자 선택 대상 아님') + '" title="퇴원생은 전체 선택 · 단체 문자 대상에서 빠져요 · 1:1 📱 문자는 보낼 수 있어요">';
        return '<div class="roster-row ' + (on ? '' : 'off') + (checked ? ' is-selected' : '') + '">' +
          checkBox +
          '<span class="mini-avatar">' + esc(s.name.slice(0, 1)) + '</span>' +
          '<div class="roster-main"><button type="button" class="roster-name-btn" data-action="open-student-edit" data-id="' + esc(s.id) + '" aria-label="' + esc(s.name + ' 학생 정보 수정') + '" title="학생 정보 수정 · 학부모 번호는 두 개까지"><b>' + esc(s.name) + '</b><span class="roster-edit-ico" aria-hidden="true">✎</span></button><small><span class="ph">' + esc(stTxt) + '</span>' + phTxt + '</small></div>' +
          rosterSmsButton(d, s) +
          '<button type="button" class="btn tiny ghost roster-report" data-action="open-report" data-id="' + esc(s.id) + '" aria-label="' + esc(s.name + ' 학생 리포트 보기') + '" title="리포트 · 숙제 목록과 시험 점수 추이">📊</button>' +
          '<button class="switch ' + (on ? 'on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-action="toggle-student" data-id="' + s.id + '" data-active="' + (on ? '1' : '0') + '" title="' + (on ? '눌러서 퇴원 처리' : '눌러서 재원 복귀') + '"><i></i><span>' + (on ? '재원' : '퇴원') + '</span></button>' +
        '</div>';
      }).join('') + '</div>' +
      '<p class="hint">스위치를 끄면 퇴원 처리돼 그 학생은 바로 로그인 · 제출 · 시험이 막혀요. (is_active = false)<br>📱 버튼은 위에서 고른 수신 대상(<b>' + smsTargetLabel(smsTarget()) + '</b>) 번호로 문자 앱을 열어요. <b>학부모 번호가 두 개(보호자 2)면 두 번호로 함께</b> 열려요.<br>☑️ 체크한 학생은 아래 고정 바에서 <b>단체 문자</b> · <b>번호 복사</b>로 한 번에 보낼 수 있어요. 퇴원생은 전체 선택에서 빠져요.<br>✎ 이름을 누르면 학생 정보(학부모 번호 2 포함)를 고칠 수 있어요.</p>' +
    '</section>' +
    rosterDock(d);
  }

  /* ---------- v3.2: 선생님 학생 추가 · 정보 수정 폼 (학부모 번호 2 선택) ---------- */
  /* 입력 번호를 010-1234-5678 꼴로 다듬는다 · 빈 값은 '' · 잘못된 번호는 null */
  function normPhoneInput(v) {
    var d = String(v || '').replace(/[^0-9]/g, '');
    if (!d) return '';
    if (!/^01[016789][0-9]{7,8}$/.test(d)) return null;
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  }
  function openStudentForm(mode, id) {
    var d = state.teacherData;
    if (!d) return;
    if (mode === 'edit') {
      var st = d.students.filter(function (x) { return x.id === id; })[0];
      if (!st) return;
      state.studentEdit = {
        mode: 'edit', id: st.id, name: st.name,
        parentPhone: stParentPhone(st), parentPhone2: stParentPhone2(st), studentPhone: stStudentPhone(st),
        error: '', saving: false
      };
    } else {
      state.studentEdit = { mode: 'new', id: '', name: '', parentPhone: '', parentPhone2: '', studentPhone: '', error: '', saving: false };
    }
    navPush();
    renderModal();
  }
  function closeStudentForm(skipNav) {
    state.studentEdit = null;
    renderModal();
    if (!skipNav) navBack(1);
  }
  function renderStudentEditModal() {
    var f = state.studentEdit;
    var isNew = f.mode === 'new';
    return '<div class="overlay"><div class="modal-card student-edit-card" role="dialog" aria-modal="true" aria-label="' + (isNew ? '학생 추가' : '학생 정보 수정') + '">' +
      '<header class="modal-head"><div><p class="kicker">학생 명단 · ' + (state.teacherData && state.teacherData['class'] ? esc(state.teacherData['class'].name) : '') + '</p>' +
        '<h2>' + (isNew ? '학생 추가' : esc(f.name) + ' 학생 정보 수정') + '</h2></div>' +
        '<button class="icon-btn" data-action="close-student-edit" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<div class="form-grid">' +
          '<label class="field"><span class="field-label">이름</span><input id="se-name" class="input" type="text" maxlength="30" placeholder="예: 홍길동" value="' + esc(f.name) + '"></label>' +
          '<label class="field"><span class="field-label">학부모 번호 1 <small>로그인·문자에 사용</small></span><input id="se-parent1" class="input" type="tel" inputmode="tel" placeholder="예: 010-1234-5678" value="' + esc(f.parentPhone) + '"></label>' +
          '<label class="field"><span class="field-label">학부모 번호 2 <small>(선택 · 어머님·아버님 등 두 번째 번호)</small></span><input id="se-parent2" class="input" type="tel" inputmode="tel" placeholder="예: 010-5678-1234" value="' + esc(f.parentPhone2) + '"></label>' +
          '<p class="hint">학부모 번호를 두 개 넣으면 <b>두 번호 모두</b>로 로그인할 수 있고, 📱 문자·번호 복사에도 두 번호가 함께 들어가요. (같은 번호는 한 번만)</p>' +
          '<label class="field"><span class="field-label">학생 번호 <small>(선택)</small></span><input id="se-student" class="input" type="tel" inputmode="tel" placeholder="예: 010-0000-1001" value="' + esc(f.studentPhone) + '"></label>' +
        '</div>' +
        '<p class="form-error" id="se-error">' + esc(f.error || '') + '</p>' +
      '</div>' +
      '<footer class="modal-foot"><button class="btn ghost" data-action="close-student-edit">취소</button>' +
        '<button class="btn primary" data-action="save-student"' + (f.saving ? ' disabled' : '') + '>' + (f.saving ? '저장 중…' : (isNew ? '학생 추가' : '저장')) + '</button></footer>' +
    '</div></div>';
  }
  async function doSaveStudentEdit() {
    var f = state.studentEdit;
    if (!f || f.saving) return;
    var elN = document.getElementById('se-name'), elP1 = document.getElementById('se-parent1'),
      elP2 = document.getElementById('se-parent2'), elS = document.getElementById('se-student');
    var name = String(elN ? elN.value : '').trim();
    var p1 = normPhoneInput(elP1 ? elP1.value : ''), p2 = normPhoneInput(elP2 ? elP2.value : ''), sp = normPhoneInput(elS ? elS.value : '');
    f.error = '';
    if (!name) f.error = '이름을 입력해 주세요.';
    else if (name.length > 30) f.error = '이름은 30자 이하로 입력해 주세요.';
    else if (p1 === null) f.error = '학부모 번호를 확인해 주세요. (예: 010-1234-5678)';
    else if (p2 === null) f.error = '학부모 번호 2를 확인해 주세요. (예: 010-5678-1234)';
    else if (sp === null) f.error = '학생 번호를 확인해 주세요. (예: 010-0000-1001)';
    else if (!p1 && !p2) f.error = '학부모 번호를 하나 이상 입력해 주세요. (학생 로그인에 필요해요)';
    if (f.error) { renderModal(); return; }
    f.saving = true;
    renderModal();
    try {
      if (f.mode === 'new') {
        await LMS.addStudent(state.teacherClassId, { name: name, parentPhone: p1, parentPhone2: p2, studentPhone: sp });
      } else {
        await LMS.updateStudent(f.id, { name: name, parentPhone: p1, parentPhone2: p2, studentPhone: sp });
      }
      state.teacherData = await LMS.getTeacherClass(state.teacherClassId);
      state.studentEdit = null;
      renderModal();
      navBack(1);
      rerender(renderTeacher);
      toast(f.mode === 'new' ? '학생을 추가했어요.' : '학생 정보를 저장했어요.');
    } catch (err) {
      f.saving = false;
      f.error = err.message || '저장에 실패했어요. 다시 시도해 주세요.';
      renderModal();
    }
  }

  /* ---------- v3.3: 선생님 학생 리포트 모달 (숙제 목록 + 시험 점수 추이) ---------- */
  function openReport(studentId) {
    var d = state.teacherData;
    if (!d) return;
    var st = (d.students || []).filter(function (x) { return x.id === studentId; })[0];
    if (!st) return;
    state.report = { studentId: studentId };
    navPush();
    renderModal();
  }
  function closeReport() {
    state.report = null;
    renderModal();
    navBack(1);
  }
  function renderReportModal() {
    var d = state.teacherData, r = state.report;
    if (!d || !r) return '';
    var st = (d.students || []).filter(function (x) { return x.id === r.studentId; })[0];
    if (!st) return '';
    var assignments = reportAssignments(d, st.id);
    var exams = reportExams(d, st.id);
    var subCount = assignments.filter(function (a) { return !!a.submission; }).length;
    var pts = scorePointsOf(exams);
    var avg = avgScoreOf(pts);
    var latest = pts.length ? pts[pts.length - 1].score : null;
    var cls = d['class'] || {};
    return '<div class="overlay"><div class="modal-card report-card" role="dialog" aria-modal="true" aria-label="' + esc(st.name) + ' 학생 리포트">' +
      '<header class="modal-head"><div><p class="kicker">' + esc(cls.name || '') + ' · 학생 리포트</p><h2>' + esc(st.name) + ' 리포트</h2></div>' +
        '<button class="icon-btn" data-action="close-report" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<div class="report-chips">' +
          '<span class="rep-chip c-mint">숙제 제출 <b>' + subCount + ' / ' + assignments.length + '</b></span>' +
          '<span class="rep-chip c-sky">시험 응시 <b>' + pts.length + ' / ' + exams.length + '</b></span>' +
          '<span class="rep-chip c-lav">시험 평균 <b>' + (avg === null ? '–' : avg + '점') + '</b></span>' +
          (latest === null ? '' : '<span class="rep-chip c-mint">최근 점수 <b>' + latest + '점</b></span>') +
        '</div>' +
        '<div class="sec-head"><h3 class="sec-title">숙제 목록</h3><span class="sec-count">' + assignments.length + '개</span></div>' +
        renderHomeworkOverviewTable(assignments, { context: 'teacher' }) +
        '<div class="sec-head"><h3 class="sec-title">시험 점수 추이</h3><span class="sec-count">' + pts.length + '회 응시</span></div>' +
        renderScoreTrendChart(exams) +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 모달 ---------- */
  /* 확인 모달을 열고 뒤로가기 기록을 하나 쌓습니다 */
  function showConfirm(c) {
    state.modal = 'confirm';
    state.confirm = c;
    navPush();
    renderModal();
  }

  function renderModal() {
    var html = '';
    if (state.annot) {
      html = renderAnnotModal();
    } else if (state.lightbox) {
      var lb = state.lightbox;
      if (typeof lb === 'string') lb = { src: lb, view: 'annot', annKey: '' };
      /* v3.3: 여러 장 사진 라이트박스 (모두보기 답안 보기 · 채점 이미지) — 한 장이면 기존과 똑같이 동작 */
      var lbList = (Array.isArray(lb.list) && lb.list.length) ? lb.list : [{ src: lb.src || '', annKey: lb.annKey || '' }];
      var lbIdx = Math.max(0, Math.min(lbList.length - 1, Number(lb.idx) || 0));
      var lbCur = lbList[lbIdx] || { src: '', annKey: '' };
      var lbKey = lbCur.annKey || '';
      var lbHas = !!(lbKey && annRegistry[lbKey]);
      var lbShow = lbHas && lb.view !== 'orig';
      html = '<div class="overlay lightbox-overlay"><button class="lb-close" data-action="close-lightbox" aria-label="닫기">' + ICON.x + '</button>' +
        '<span class="lb-annot-wrap"><img class="lb-img" src="' + esc(lbCur.src || '') + '" alt="사진 크게 보기" draggable="false">' +
        (lbShow ? '<svg class="annot-svg" data-ann-key="' + esc(lbKey) + '" aria-hidden="true"></svg>' : '') + '</span>' +
        (lbList.length > 1 ? '<div class="lb-nav"><button type="button" class="lb-step" data-action="lb-step" data-dir="-1" aria-label="이전 사진"' + (lbIdx <= 0 ? ' disabled' : '') + '>‹</button><span class="lb-count">' + (lbIdx + 1) + ' / ' + lbList.length + '</span><button type="button" class="lb-step" data-action="lb-step" data-dir="1" aria-label="다음 사진"' + (lbIdx >= lbList.length - 1 ? ' disabled' : '') + '>›</button></div>' : '') +
        (lbHas ? '<button type="button" class="lb-toggle" data-action="toggle-lb-view" aria-pressed="' + (lb.view === 'orig' ? 'true' : 'false') + '">' + (lb.view === 'orig' ? '채점 표시 보기 (O · /)' : '원본 사진 보기') + '</button>' : '') +
        /* v3.12: 사진 확대·축소 컨트롤 (− / 100% / +) */
        '<div class="lb-zoom zoom-bar" role="group" aria-label="사진 확대·축소">' +
          '<button type="button" class="zoom-btn" data-action="lb-zoom-out" aria-label="축소">−</button>' +
          '<button type="button" class="zoom-pct" data-action="lb-zoom-reset" aria-label="100%로 초기화">' + zoomPctText(lbZoom.scale) + '</button>' +
          '<button type="button" class="zoom-btn" data-action="lb-zoom-in" aria-label="확대">+</button>' +
        '</div>' +
        '</div>';
    } else if (state.grade) {
      html = renderGradeModal();
    } else if (state.examEdit) {
      html = renderExamEditModal();
    } else if (state.studentEdit) {
      html = renderStudentEditModal();
    } else if (state.report) {
      html = renderReportModal();
    } else if (state.attReason) {
      html = renderAttReasonModal();   /* v3.4: 출석 사유 입력 모달 */
    } else if (state.teacherCombo) {
      html = renderComboSmsModal();    /* v3.7: 합본 문자 (숙제 + 시험) */
    } else if (state.hwcSmsMenu) {
      html = renderHwcSmsMenuModal();   /* v3.10: 숙제 문자 종류 선택 모달 */
    } else if (state.teacherSmsMenu) {
      html = renderTeacherSmsMenuModal(); /* v3.6: 숙제·시험 단체 문자 종류 선택 모달 */
    } else if (state.attSmsMenu) {
      html = renderAttSmsMenuModal();  /* v3.5: 출결문자 종류 선택 모달 */
    } else if (state.attSms) {
      html = renderAttSmsModal();      /* v3.4/3.5: 출결문자 확인 모달 */
    } else if (state.modal === 'newItem' && state.newItem) {
      html = renderNewItemModal();
    } else if (state.modal === 'confirm' && state.confirm) {
      html = '<div class="overlay"><div class="modal-card confirm-card" role="alertdialog" aria-modal="true">' +
        '<div class="confirm-ico">' + ICON.alert + '</div>' +
        '<h3>' + esc(state.confirm.title) + '</h3><p>' + esc(state.confirm.text).replace(/\n/g, '<br>') + '</p>' +
        '<div class="modal-foot"><button class="btn ghost" data-action="confirm-cancel">' + esc(state.confirm.cancelText || '취소') + '</button>' +
        '<button class="btn primary" data-action="confirm-ok">' + esc(state.confirm.okText || '확인') + '</button></div>' +
      '</div></div>';
    }
    if (state.autoSms) html += renderAutoSmsModal();   /* v3.8: 솔라피 자동 발송 확인/결과 모달 — 원래 문자 모달 위에 겹쳐 표시 */
    modalRoot.innerHTML = html;
    if (state.annot) bindAnnotCanvas();
    else if (state.lightbox) bindLightboxZoom();
    else if (lbZoomCleanup) { lbZoomCleanup(); lbZoomCleanup = null; }
    if (state.attReason) {
      var ari = modalRoot.querySelector('#att-reason-input');
      if (ari) { ari.focus(); try { ari.setSelectionRange(ari.value.length, ari.value.length); } catch (e) {} }
    }
    paintAllOverlays(modalRoot);
  }

  function openGrade(subId) {
    var d = state.teacherData;
    var sub = d.submissions.filter(function (s) { return s.id === subId; })[0];
    if (!sub) return;
    var att = d.attempts.filter(function (a) { return a.studentId === sub.studentId; })
      .sort(function (x, y) { return new Date(y.submittedAt) - new Date(x.submittedAt); })[0];
    var marks = sub.files.map(function (_, i) { return (sub.marks && sub.marks[i]) || ''; });
    state.grade = {
      submissionId: subId,
      fileIds: sub.files.map(function (f) { return f.id; }),
      marks: marks,
      annotations: sub.files.map(function (f) { return sanitizeAnnotations(f.annotations); }), /* v2.7: 사진별 오버레이 초안 */
      scoreSubmit: sub.status === 'graded' && sub.scoreSubmit != null ? sub.scoreSubmit : (sub.onTime ? 75 : 60),
      scoreComp: sub.status === 'graded' && sub.scoreCompletion != null ? sub.scoreCompletion : 0,
      scoreAcc: sub.status === 'graded' && sub.scoreAccuracy != null ? sub.scoreAccuracy : (att ? Math.round(att.accuracy / 10) : 0),
      comment: sub.comment || '',
      attemptAcc: att ? att.accuracy : null,
      attemptExamId: att ? att.examId : null,
      error: ''
    };
    navPush();
    renderModal();
  }

  /* ---------- v2.7: 사진에 직접 채점 캔버스 열기/닫기/적용 ---------- */
  function openAnnotCanvas(idx) {
    var g = state.grade;
    if (!g) return;
    var d = state.teacherData;
    var sub = d ? d.submissions.filter(function (s) { return s.id === g.submissionId; })[0] : null;
    if (!sub || !sub.files[idx]) return;
    var f = sub.files[idx];
    annotDraw = null;
    state.annot = {
      subId: g.submissionId, fileIdx: idx, fileId: f.id, src: f.src, pageNo: idx + 1,
      items: cloneAnnots(g.annotations[idx] || []), tool: 'o', color: ANNOT_RED,
      z: { scale: 1, tx: 0, ty: 0 }, pan: false   /* v3.12: 확대 상태(열기·닫기마다 100%) · 이동 모드 */
    };
    navPush();
    renderModal();
  }
  function closeAnnotCanvas(skipNav) {
    annotDraw = null;
    state.annot = null;
    renderModal();
    if (!skipNav) navBack(1);
  }
  function applyAnnotCanvas() {
    var g = state.grade, an = state.annot;
    if (!g || !an) return;
    g.annotations[an.fileIdx] = sanitizeAnnotations(an.items);
    g.error = '';
    annotDraw = null;
    state.annot = null;
    renderModal();
    navBack(1);
    toast('사진에 표시한 채점을 적용했어요. 「채점 저장」을 누르면 저장돼요.');
  }
  function addAnnotUndo() {
    var an = state.annot;
    if (!an || !an.items.length) return;
    an.items.pop();
    repaintAnnotLive();
    syncAnnotToolbar();
  }
  function addAnnotClear() {
    var an = state.annot;
    if (!an || !an.items.length) return;
    an.items = [];
    repaintAnnotLive();
    syncAnnotToolbar();
  }

  function renderGradeModal() {
    var g = state.grade, d = state.teacherData;
    var sub = d.submissions.filter(function (s) { return s.id === g.submissionId; })[0];
    if (!sub) return '';
    var st = d.students.filter(function (s) { return s.id === sub.studentId; })[0] || { name: '학생' };
    var asg = d.assignments.filter(function (a) { return a.id === sub.assignmentId; })[0] || { title: '' };
    var exam = g.attemptExamId ? d.exams.filter(function (e) { return e.id === g.attemptExamId; })[0] : null;
    var total = (parseInt(g.scoreSubmit, 10) || 0) + (parseInt(g.scoreComp, 10) || 0) + (parseInt(g.scoreAcc, 10) || 0);
    var attemptNote = g.attemptAcc == null
      ? '· 아직 온라인 시험을 안 봐서 정답률은 기본 0점이에요.'
      : '· 온라인 시험 정답률 ' + g.attemptAcc + '% (' + (exam ? exam.title : '시험') + ') 기준';

    return '<div class="overlay"><aside class="grade-panel" role="dialog" aria-modal="true" aria-label="숙제 채점">' +
      '<header class="grade-head">' +
        '<div><p class="kicker">숙제 채점</p><h2>' + esc(st.name) + ' <small>' + esc(asg.title) + '</small></h2></div>' +
        '<button class="icon-btn" data-action="close-grade" aria-label="닫기">' + ICON.x + '</button>' +
      '</header>' +
      '<div class="grade-body">' +
        '<div class="meta-row">' +
          '<span class="badge ' + (sub.onTime ? 'done' : 'late') + '">' + (sub.onTime ? '정시 제출' : '지각 제출') + '</span>' +
          '<span class="muted">' + fmtDate(sub.submittedAt) + ' · 사진 ' + sub.files.length + '장</span>' +
        '</div>' +
        (sub.memo ? '<div class="memo-bubble"><span>학생 메모</span><p>' + esc(sub.memo) + '</p></div>' : '') +
        '<div class="grade-toolbar"><span class="field-label">제출 사진 <small>사진을 누르면 크게 보며 O · / · 펜으로 직접 채점해요</small></span>' +
          '<button class="btn tiny" data-action="mark-all-o">모두 O</button></div>' +
        '<div class="grade-photos">' + sub.files.map(function (f, i) {
          var m = g.marks[i];
          var anns = (g.annotations && g.annotations[i]) || [];
          var hasAnn = anns.length > 0;
          return '<figure class="gp-card ' + (m === 'o' ? 'is-o' : m === '/' ? 'is-s' : '') + '" data-idx="' + i + '">' +
            '<button type="button" class="gp-img" data-action="open-annot" data-idx="' + i + '" aria-label="' + (i + 1) + '쪽 사진에 직접 채점">' + annotPhotoHtml(f.src, '제출 사진 ' + (i + 1), anns) + '</button>' +
            '<figcaption><span class="gp-no">' + (i + 1) + '쪽' + (hasAnn ? ' <span class="annot-chip" title="사진에 직접 채점한 표시">✎ 표시 ' + anns.length + '개</span>' : '') + '</span>' +
              '<span class="mark-pick">' +
                '<button type="button" class="mp o ' + (m === 'o' ? 'on' : '') + '" data-action="mark" data-idx="' + i + '" data-mark="o" aria-label="O">O</button>' +
                '<button type="button" class="mp s ' + (m === '/' ? 'on' : '') + '" data-action="mark" data-idx="' + i + '" data-mark="/" aria-label="슬래시">/</button>' +
              '</span>' +
              '<button type="button" class="btn tiny primary gp-annot-btn" data-action="open-annot" data-idx="' + i + '">✎ 사진에 직접 채점</button>' +
            '</figcaption>' +
          '</figure>';
        }).join('') + '</div>' +
        '<div class="score-box">' +
          '<div class="score-fields">' +
            '<label><span>제출 <em>75</em></span><input type="number" id="g-submit" min="0" max="100" value="' + esc(g.scoreSubmit) + '"></label>' +
            '<label><span>완성도 <em>15</em></span><input type="number" id="g-comp" min="0" max="15" value="' + esc(g.scoreComp) + '"></label>' +
            '<label><span>정답률 <em>10</em></span><input type="number" id="g-acc" min="0" max="10" value="' + esc(g.scoreAcc) + '"></label>' +
          '</div>' +
          '<div class="score-total"><span>총점</span><b id="g-total">' + total + '</b><em>/ 100</em></div>' +
        '</div>' +
        '<p class="hint">완성도 = O 비율 × 15 ' + attemptNote + '</p>' +
        '<label class="field-label" for="g-comment">선생님 한 줄 코멘트</label>' +
        '<textarea id="g-comment" class="textarea" rows="3" placeholder="학생 화면 ‘내 결과’에 그대로 보여요. 예: 개념 정리 잘했어요!">' + esc(g.comment) + '</textarea>' +
        '<p class="form-error" id="g-error">' + esc(g.error || '') + '</p>' +
      '</div>' +
      '<footer class="grade-foot">' +
        '<button class="btn ghost" data-action="close-grade">취소</button>' +
        '<button class="btn primary" data-action="save-grade">채점 저장</button>' +
      '</footer>' +
    '</aside></div>';
  }

  /* ---------- v3.1: 선생님 — 시험 문항 미리보기 · 수정 모달 ---------- */
  function examQuestionView(q) {
    return {
      id: q.id || null,
      kind: q.kind === 'short' ? 'short' : 'mc',
      prompt: q.prompt || '',
      options: (Array.isArray(q.options) && q.options.length ? q.options.slice() : ['', '', '', '']),
      answer: q.kind === 'mc' ? (Number(q.answer) || 0) : 0,
      explanation: q.explanation || '',
      accepted: q.kind === 'short' ? (Array.isArray(q.answer) ? q.answer.join(', ') : String(q.answer == null ? '' : q.answer)) : ''
    };
  }
  function examEditSnapshot(x) {
    var d = state.teacherData;
    var e = d ? d.exams.filter(function (y) { return y.id === x.examId; })[0] : null;
    if (e) { x.title = e.title; x.dueAt = e.dueAt; x.durationMin = e.durationMin; x.isPublished = isExamPublished(e); }
    x.questions = d ? d.questions.filter(function (q) { return q.examId === x.examId; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(examQuestionView) : x.questions;
    return x;
  }
  function openExamEdit(examId) {
    var d = state.teacherData;
    if (!d) return;
    var e = d.exams.filter(function (x) { return x.id === examId; })[0];
    if (!e) return;
    state.examEdit = examEditSnapshot({ examId: examId, mode: 'view', error: '', saving: false, questions: [] });
    navPush();
    renderModal();
  }
  function closeExamEdit(skipNav) {
    state.examEdit = null;
    renderModal();
    if (!skipNav) navBack(1);
  }
  function switchExamEditMode(mode) {
    var x = state.examEdit;
    if (!x) return;
    if (mode === 'view') {
      /* 수정 취소 — 저장된 문항 그대로 되돌림 */
      examEditSnapshot(x);
      x.error = '';
      x.mode = 'view';
    } else {
      x.error = '';
      x.mode = 'edit';
    }
    renderModal();
  }
  async function doSaveExamEdit() {
    var x = state.examEdit;
    if (!x || x.mode !== 'edit' || x.saving) return;
    x.error = '';
    var qs = buildExamQuestions(x.questions, function (msg) { x.error = msg; });
    if (!qs) { renderModal(); return; }
    x.saving = true;
    renderModal();
    try {
      await LMS.updateExamQuestions(x.examId, qs);
      state.teacherData = await LMS.getTeacherClass(state.teacherClassId);
      examEditSnapshot(x);
      x.saving = false;
      x.mode = 'view';
      x.error = '';
      renderModal();
      rerender(renderTeacher);
      toast('문항 수정을 저장했어요 (' + qs.length + '문항)');
    } catch (err) {
      x.saving = false;
      x.error = err.message || '문항을 저장하지 못했어요. 다시 시도해 주세요.';
      renderModal();
    }
  }
  function renderExamEditModal() {
    var x = state.examEdit;
    var editing = x.mode === 'edit';
    var qs = x.questions;
    var pub = x.isPublished !== false;
    var head = '<header class="modal-head"><div><p class="kicker">온라인 시험 · ' + (editing ? '문항 수정' : '문항 미리보기') + '</p><h2>' + esc(x.title) + '</h2></div>' +
      '<button class="icon-btn" data-action="close-exam-edit" aria-label="닫기">' + ICON.x + '</button></header>';
    var attN = 0;
    ((state.teacherData && state.teacherData.attempts) || []).forEach(function (a) { if (a.examId === x.examId) attN++; });
    var meta = '<div class="qe-status">' +
      (pub
        ? '<span class="badge exam-status published" data-exam-status="published">공개 중</span>'
        : '<span class="badge exam-status draft" data-exam-status="draft">비공개 초안</span>') +
      '<span class="tag neutral">' + qs.length + '문항 · ' + esc(x.durationMin) + '분</span>' +
      '<span class="muted">마감 ' + fmtDate(x.dueAt) + '</span></div>' +
      (pub ? '' : '<p class="qe-note">지금은 <b>비공개 초안</b>이라 학생 화면에 보이지 않아요. 문항을 다듬은 뒤 「공개하기」를 누르면 학생에게 열려요.</p>') +
      (attN ? '<p class="qe-note qe-attempt-note">이미 응시한 학생이 ' + attN + '명 있어요. 문항을 바꾸면 이미 제출된 응시 결과의 문항 수·정답률이 함께 바뀔 수 있어요.</p>' : '');
    var body;
    if (editing) {
      body = '<div class="qb-wrap qe-builder">' +
        '<div class="qb-title"><span class="field-label">시험 문항 수정</span><span class="muted">분수는 [[분자|분모]] 로 적으면 가로 분수선으로 보여요.</span></div>' +
        qs.map(function (q, i) { return renderQuestionBlock(q, i, qs.length); }).join('') +
        '<button type="button" class="btn ghost small wide" data-action="ni-add-q">＋ 문항 추가</button>' +
      '</div>';
    } else {
      body = qs.length
        ? '<div class="qe-list">' + qs.map(function (q, i) {
            var ansIdx = Number(q.answer);
            var opts = q.kind === 'mc'
              ? '<ul class="qe-opts">' + q.options.map(function (o, oi) {
                  var right = oi === ansIdx;
                  return '<li class="' + (right ? 'is-answer' : '') + '"><span class="opt-num">' + CIRCLED[oi] + '</span><span class="qe-opt-text">' + fmt(o || '') + '</span>' + (right ? '<em class="qe-correct">정답</em>' : '') + '</li>';
                }).join('') + '</ul>'
              : '<p class="qe-ans">정답: ' + esc(String(q.accepted || '').split(',').map(function (t9) { return t9.trim(); }).filter(Boolean).join(' 또는 ') || '—') + '</p>';
            return '<article class="qe-preview" data-qview="' + i + '">' +
              '<div class="q-head"><span class="q-no">Q' + (i + 1) + '</span><span class="q-kind">' + (q.kind === 'mc' ? '객관식' : '단답형') + '</span></div>' +
              '<p class="q-prompt">' + fmt(q.prompt) + '</p>' +
              opts +
              (q.explanation ? '<div class="explain"><span>해설</span><p>' + fmt(q.explanation) + '</p></div>' : '') +
            '</article>';
          }).join('') + '</div>'
        : emptyBox('등록된 문항이 없어요. 「✎ 문항 수정」으로 첫 문항을 만들어 보세요.');
    }
    var foot = editing
      ? '<button class="btn ghost" data-action="exam-edit-cancel">취소</button>' +
        '<button class="btn primary" data-action="exam-edit-save"' + (x.saving ? ' disabled' : '') + '>' + (x.saving ? '저장 중…' : '문항 저장') + '</button>'
      : '<button class="btn ghost" data-action="close-exam-edit">닫기</button>' +
        '<button class="btn primary" data-action="exam-edit-start">✎ 문항 수정</button>';
    return '<div class="overlay"><div class="modal-card exam-edit-card" role="dialog" aria-modal="true" aria-label="시험 문항 미리보기 · 수정">' +
      head + '<div class="modal-body">' + meta + body +
      '<p class="form-error" id="qe-error">' + esc(x.error || '') + '</p>' +
      '</div><footer class="modal-foot">' + foot + '</footer></div></div>';
  }

  function blankQuestion() {
    return { kind: 'mc', prompt: '', options: ['', '', '', ''], answer: 0, explanation: '', accepted: '' };
  }
  function defaultDueValue() {
    var d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(22, 0, 0, 0);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function defaultPublishValue() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function blankResource() { return { title: '', url: '', kind: 'pdf' }; }

  function renderNewItemModal() {
    var n = state.newItem;
    var isExam = n.kind === 'exam';
    var isLesson = n.kind === 'lesson';
    var heading = isLesson ? '강의 · 자료 올리기' : (isExam ? '온라인 시험 만들기' : '숙제 만들기');
    var titlePh = isLesson ? '예: 1-2. 가속도와 등가속도 운동' : (isExam ? '예: 2단원 온라인 시험' : '예: 2단원 개념 정리 1~8쪽');
    var selector =
      '<label class="field"><span class="field-label">반</span><select id="ni-class" class="input">' +
        state.teacherClasses.map(function (c) {
          return '<option value="' + c.id + '" ' + (c.id === n.classId ? 'selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('') +
      '</select></label>';

    var fields;
    if (isLesson) {
      fields =
        selector +
        '<div class="two-col">' +
          '<label class="field"><span class="field-label">단원</span><input id="ni-unit" class="input" type="text" placeholder="예: 1단원" value="' + esc(n.unit) + '"></label>' +
          '<label class="field"><span class="field-label">공개일</span><input id="ni-publish" class="input" type="datetime-local" value="' + esc(n.publishAt) + '"></label>' +
        '</div>' +
        '<label class="field"><span class="field-label">제목</span><input id="ni-title" class="input" type="text" placeholder="' + titlePh + '" value="' + esc(n.title) + '"></label>' +
        '<label class="field"><span class="field-label">YouTube 링크 <small>일부 공개(unlisted) 영상 주소</small></span><input id="ni-youtube" class="input" type="url" placeholder="https://youtu.be/xxxxxxxxxxx" value="' + esc(n.youtubeUrl) + '"></label>' +
        '<label class="field"><span class="field-label">강의 안내 <small>(선택)</small></span><textarea id="ni-desc" class="textarea" rows="2" placeholder="학생 화면에 보여 줄 강의 설명">' + esc(n.description) + '</textarea></label>';
    } else {
      fields =
        selector +
        '<label class="field"><span class="field-label">제목</span><input id="ni-title" class="input" type="text" placeholder="' + titlePh + '" value="' + esc(n.title) + '"></label>' +
        '<label class="field"><span class="field-label">안내문 <small>(선택)</small></span><textarea id="ni-desc" class="textarea" rows="2" placeholder="학생 화면에 보여 줄 안내">' + esc(n.description) + '</textarea></label>' +
        '<div class="two-col">' +
          '<label class="field"><span class="field-label">마감일시</span><input id="ni-due" class="input" type="datetime-local" value="' + esc(n.due) + '"></label>' +
          (isExam
            ? '<label class="field"><span class="field-label">제한 시간(분)</span><input id="ni-duration" class="input" type="number" min="1" max="120" value="' + esc(n.durationMin) + '"></label>'
            : '<label class="field"><span class="field-label">구분</span><span class="check-row"><input id="ni-required" type="checkbox" ' + (n.required ? 'checked' : '') + '><span>[필수] 숙제로 표시</span></span></label>') +
        '</div>' +
        (isExam ? renderExamPaperField(n) + renderExamDraftField(n) : '');
    }

    return '<div class="overlay"><div class="modal-card" role="dialog" aria-modal="true" aria-label="새 항목 등록">' +
      '<header class="modal-head"><div><p class="kicker">새 항목 등록</p><h2>' + heading + '</h2></div>' +
        '<button class="icon-btn" data-action="close-modal" aria-label="닫기">' + ICON.x + '</button></header>' +
      '<div class="modal-body">' +
        '<div class="seg seg-3" role="tablist">' +
          '<button class="' + (n.kind === 'homework' ? 'on' : '') + '" data-action="ni-kind" data-kind="homework">숙제</button>' +
          '<button class="' + (isExam ? 'on' : '') + '" data-action="ni-kind" data-kind="exam">온라인 시험</button>' +
          '<button class="' + (isLesson ? 'on' : '') + '" data-action="ni-kind" data-kind="lesson">🎬 강의·자료</button>' +
        '</div>' +
        '<div class="form-grid">' + fields + '</div>' +
        (isExam ? renderQuestionBuilder(n) : '') +
        (isLesson ? renderResourceBuilder(n) : '') +
        '<p class="form-error" id="ni-error">' + esc(n.error || '') + '</p>' +
      '</div>' +
      '<footer class="modal-foot"><button class="btn ghost" data-action="close-modal">취소</button>' +
        '<button class="btn primary" data-action="save-new-item">' + (isLesson ? '강의 등록' : (isExam ? '시험 등록' : '숙제 등록')) + '</button></footer>' +
    '</div></div>';
  }

  /* v2: 시험 등록 모달 — 시험지 첨부 (URL 또는 파일 선택 · 선택 항목) */
  function renderExamPaperField(n) {
    var has = !!(n.paperUrl && (n.paperName || n.paperKind === 'pdf' || n.paperKind === 'image'));
    var isFile = /^data:/i.test(n.paperUrl || '');
    var urlVal = (!isFile && n.paperUrl) ? n.paperUrl : '';
    return '<div class="field paper-field">' +
      '<span class="field-label">시험지 첨부 <small>(선택 · URL 또는 파일 선택 · PDF/이미지)</small></span>' +
      '<input id="ni-paper-url" class="input" type="url" placeholder="시험지 PDF·이미지 링크 https://..." value="' + esc(urlVal) + '">' +
      '<div class="paper-pick-row">' +
        '<label class="btn ghost small paper-pick">📎 파일 선택<input type="file" id="ni-paper-file" accept="application/pdf,image/*" hidden></label>' +
        '<span class="paper-file-name' + (has ? ' has' : '') + '" id="ni-paper-name">' + (has ? esc((n.paperKind === 'pdf' ? '📄 ' : '🖼️ ') + (n.paperName || '시험지 파일')) : '선택한 파일 없음') + '</span>' +
        (has ? '<button type="button" class="btn tiny" data-action="ni-clear-paper">지우기</button>' : '') +
      '</div>' +
      '<p class="hint">파일을 고르면 학생 <b>시험 안내</b> 화면에 시험지 미리보기·열기 버튼이 생겨요. (링크는 https:// 주소를 넣어도 돼요)</p>' +
    '</div>';
  }

  /* v3.1: 시험 등록 모달 — 비공개 초안으로 저장 (기본은 공개) */
  function renderExamDraftField(n) {
    var draft = n.isPublished === false;
    return '<label class="field draft-save-field" for="ni-draft">' +
      '<span class="check-row"><input id="ni-draft" type="checkbox" ' + (draft ? 'checked' : '') + '>' +
      '<span>비공개 초안으로 저장 <small>나중에 시험 목록에서 「공개하기」</small></span></span>' +
      '<p class="hint">체크하지 않으면 등록하자마자 학생 화면에 공개돼요.</p>' +
    '</label>';
  }

  async function attachExamPaperFile(fileList) {
    var n = state.newItem;
    if (!n) return;
    var file = fileList && fileList[0];
    if (!file) return;
    var isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    var isImg = /^image\//.test(file.type || '') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name || '');
    if (!isPdf && !isImg) { n.error = '시험지는 PDF 또는 이미지 파일만 첨부할 수 있어요.'; renderModal(); return; }
    if (file.size > 3 * 1024 * 1024) { n.error = '시험지 파일은 3MB 이하로 올려 주세요.'; renderModal(); return; }
    try {
      var dataUrl = isImg ? await fileToDataUrl(file) : await readFileAsDataUrl(file);
      n.paperUrl = dataUrl;
      n.paperName = file.name || (isPdf ? '시험지.pdf' : '시험지 이미지');
      n.paperKind = isPdf ? 'pdf' : 'image';
      n.error = '';
      renderModal();
    } catch (e) {
      n.error = '시험지 파일을 읽지 못했어요. 다시 골라 주세요.';
      renderModal();
    }
  }

  function renderResourceBuilder(n) {
    return '<div class="qb-wrap">' +
      '<div class="qb-title"><span class="field-label">단원 자료 (학습지 · 복습 PDF · 링크)</span><span class="muted">링크를 비우면 “데모 자료”로 보여요.</span></div>' +
      (n.resources.length
        ? n.resources.map(function (r, i) {
            return '<div class="res-build">' +
              '<div class="rb-head"><span class="res-ico">' + (r.kind === 'link' ? '🔗' : '📄') + '</span>' +
                '<select class="input sm rb-kind" data-ni="rkind" data-ri="' + i + '">' +
                  '<option value="pdf" ' + (r.kind !== 'link' ? 'selected' : '') + '>PDF 자료</option>' +
                  '<option value="link" ' + (r.kind === 'link' ? 'selected' : '') + '>웹 링크</option>' +
                '</select>' +
                '<button class="icon-btn danger" data-action="ni-remove-res" data-ri="' + i + '" aria-label="자료 삭제">' + ICON.x + '</button>' +
              '</div>' +
              '<input class="input sm" type="text" data-ni="rtitle" data-ri="' + i + '" value="' + esc(r.title) + '" placeholder="자료 제목 (예: 1단원 개념 학습지)">' +
              '<input class="input sm" type="url" data-ni="rurl" data-ri="' + i + '" value="' + esc(r.url) + '" placeholder="자료 링크 https://... (선택)">' +
            '</div>';
          }).join('')
        : '<p class="hint">연결된 자료가 없어요. 필요하면 아래 [+ 자료 추가]를 눌러 주세요.</p>') +
      '<button class="btn ghost small wide" data-action="ni-add-res">＋ 자료 추가</button>' +
    '</div>';
  }

  /* v3.1: 문항 빌더의 대상 — 새 항목 등록(state.newItem) 또는 선생님 시험 문항 수정(state.examEdit, 수정 모드) */
  function qOwner() {
    if (state.examEdit && state.examEdit.mode === 'edit') return state.examEdit;
    if (state.newItem) return state.newItem;
    return null;
  }
  /* 문항 검증 · 정리 (새 시험 등록과 기존 시험 문항 수정이 같은 규칙을 씁니다) */
  function buildExamQuestions(src, setError) {
    var qs = [];
    for (var i = 0; i < src.length; i++) {
      var q = src[i];
      var prompt = (q.prompt || '').trim();
      if (!prompt) { setError('문항 ' + (i + 1) + '의 문제를 입력해 주세요.'); return null; }
      if (q.kind === 'mc') {
        var opts = q.options.map(function (o) { return (o || '').trim(); });
        if (opts.filter(Boolean).length < 2) { setError('문항 ' + (i + 1) + '의 보기를 2개 이상 입력해 주세요.'); return null; }
        if (!opts[q.answer]) { setError('문항 ' + (i + 1) + '의 정답 보기를 골라 주세요.'); return null; }
        qs.push({ id: q.id || null, kind: 'mc', prompt: prompt, options: opts, answer: Number(q.answer), explanation: (q.explanation || '').trim() });
      } else {
        var acc = String(q.accepted || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        if (!acc.length) { setError('문항 ' + (i + 1) + '의 정답을 입력해 주세요.'); return null; }
        qs.push({ id: q.id || null, kind: 'short', prompt: prompt, options: [], answer: acc, explanation: (q.explanation || '').trim() });
      }
    }
    if (!qs.length) { setError('문항을 1개 이상 추가해 주세요.'); return null; }
    return qs;
  }

  function renderQuestionBuilder(n) {
    return '<div class="qb-wrap">' +
      '<div class="qb-title"><span class="field-label">시험 문항</span><span class="muted">분수는 [[분자|분모]] 로 적으면 가로 분수선으로 보여요.</span></div>' +
      n.questions.map(function (q, i) { return renderQuestionBlock(q, i, n.questions.length); }).join('') +
      '<button class="btn ghost small wide" data-action="ni-add-q">＋ 문항 추가</button>' +
    '</div>';
  }

  function renderQuestionBlock(q, i, count) {
    var body;
    if (q.kind === 'mc') {
      body = '<div class="opt-build">' + q.options.map(function (o, oi) {
        return '<label class="opt-row ' + (q.answer === oi ? 'on' : '') + '">' +
          '<input type="radio" name="ni-ans-' + i + '" data-ni="qanswer" data-qi="' + i + '" data-oi="' + oi + '" ' + (q.answer === oi ? 'checked' : '') + '>' +
          '<span class="opt-num">' + CIRCLED[oi] + '</span>' +
          '<input class="input sm" type="text" data-ni="qoption" data-qi="' + i + '" data-oi="' + oi + '" value="' + esc(o) + '" placeholder="보기 ' + (oi + 1) + '">' +
        '</label>';
      }).join('') + '<p class="hint">왼쪽 동그라미를 눌러 정답 보기를 골라요.</p></div>';
    } else {
      body = '<input class="input sm" type="text" data-ni="qans" data-qi="' + i + '" value="' + esc(q.accepted) + '" placeholder="정답 (복수 정답은 쉼표로: 10, 10m/s)">';
    }
    return '<div class="q-build" data-qi="' + i + '">' +
      '<div class="qb-head"><span class="q-no">Q' + (i + 1) + '</span>' +
        '<select class="input sm qb-kind" data-ni="qkind" data-qi="' + i + '">' +
          '<option value="mc" ' + (q.kind === 'mc' ? 'selected' : '') + '>객관식</option>' +
          '<option value="short" ' + (q.kind === 'short' ? 'selected' : '') + '>단답형</option>' +
        '</select>' +
        '<button class="icon-btn danger" data-action="ni-remove-q" data-qi="' + i + '" ' + (count <= 1 ? 'disabled' : '') + ' aria-label="문항 삭제">' + ICON.x + '</button>' +
      '</div>' +
      '<textarea class="textarea" data-ni="qprompt" data-qi="' + i + '" rows="2" placeholder="문제를 입력하세요">' + esc(q.prompt) + '</textarea>' +
      body +
      '<input class="input sm" type="text" data-ni="qexplain" data-qi="' + i + '" value="' + esc(q.explanation) + '" placeholder="해설 (선택 · 오답 확인 화면에 보여요)">' +
    '</div>';
  }

  function recalcCompletion() {
    var g = state.grade;
    if (!g) return;
    var total = g.marks.length;
    if (!total) { g.scoreComp = 0; return; }
    var o = g.marks.filter(function (m) { return m === 'o'; }).length;
    var marked = g.marks.filter(function (m) { return m === 'o' || m === '/'; }).length;
    g.scoreComp = marked ? Math.round(o / total * 15) : 0;
  }
  function updateGradeTotal() {
    var g = state.grade;
    if (!g) return;
    var total = (parseInt(g.scoreSubmit, 10) || 0) + (parseInt(g.scoreComp, 10) || 0) + (parseInt(g.scoreAcc, 10) || 0);
    var el = document.getElementById('g-total');
    if (el) el.textContent = total;
  }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    v = String(v == null ? '' : v);
    return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function exportCsv() {
    var d = state.teacherData;
    if (!d) return;
    var cls = d['class'];
    var header = ['학생'];
    d.assignments.forEach(function (a, i) {
      var t = '숙제' + (i + 1) + ':' + a.title;
      header.push(t + ' 상태', t + ' O//', t + ' 점수');
    });
    d.exams.forEach(function (e, i) {
      var t = '시험' + (i + 1) + ':' + e.title;
      header.push(t + ' 응시', t + ' 정답', t + ' 정답률', t + ' 점수(10)');
    });
    header.push('집중 보완');
    var lines = [header.map(csvCell).join(',')];
    sortStudentsKo(d.students).forEach(function (st) {   /* v3.8.2: CSV 도 가나다 순 */
      var row = [st.name];
      d.assignments.forEach(function (a) {
        var sub = d.submissions.filter(function (s) { return s.assignmentId === a.id && s.studentId === st.id; })[0];
        if (!sub) { row.push('미제출', '', ''); return; }
        if (sub.status === 'graded') {
          row.push('채점 완료', (sub.marks || []).map(function (m) { return m === 'o' ? 'O' : '/'; }).join(' '), LMS.totalScore(sub));
        } else {
          row.push('제출 완료', '', '');
        }
      });
      d.exams.forEach(function (e) {
        var att = d.attempts.filter(function (a) { return a.examId === e.id && a.studentId === st.id; })[0];
        if (!att) { row.push('미응시', '', '', ''); return; }
        row.push('응시 완료', att.correctCount + '/' + att.totalCount, att.accuracy + '%', Math.round(att.accuracy / 10));
      });
      var focus = d.attempts.some(function (a) { return a.studentId === st.id && a.accuracy <= 30; });
      row.push(focus ? 'Y' : '');
      lines.push(row.map(csvCell).join(','));
    });
    var csv = '\uFEFF' + lines.join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '노현주_선생님_' + cls.name + '_현황.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
    toast('CSV 파일을 내려받았어요');
  }

  /* ============================================================
     동작(이벤트)
     ============================================================ */
  function openHw(id) {
    stopLessonEngine(true);
    state.studentTab = 'homework';
    state.hwId = id;
    state.lessonId = null; state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
    state.examId = null; state.examStage = null;
    state.hwDraft = { photos: [], memo: '' };
    state.hwBusy = false;
    navPush();
    renderStudent();
    window.scrollTo(0, 0);
  }
  function openExam(id) {
    stopLessonEngine(true);
    state.studentTab = 'exams';
    state.examId = id;
    state.hwId = null; state.lessonId = null; state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
    state.onlyWrong = false;
    var e = state.studentData.exams.filter(function (x) { return x.id === id; })[0];
    if (e && e.attempt) {
      state.examSession = null;
      state.examStage = 'result';
      navPush();
      renderStudent();
      window.scrollTo(0, 0);
      return;
    }
    var saved = e ? savedExamFor(id) : null;
    var serverSess = (e && e.session) ? e.session : null;
    if (e && (saved || serverSess)) {
      /* 저장된 시험이 있으면 안내 화면을 건너뛰고 그 자리에서 이어 풉니다.
         · 이 기기에 저장본이 있으면 바로 / 없으면(다른 기기·시크릿 창·캐시 삭제) 서버 세션의 시작 시각·답안으로 이어서 */
      state.examStage = 'taking';
      state.examSession = buildExamSession(e, saved, serverSess);
      navPush();
      renderStudent();
      window.scrollTo(0, 0);
      if (serverSess && serverSess.status === 'expired' && !state.examSession.finished) {
        state.examSession.finished = true;
        submitExam(true);   /* 서버 기준 시간이 이미 지났어요 → 초안 그대로 자동 제출 */
        return;
      }
      toast(saved ? '저장된 답안으로 이어서 풀어요.' : '다른 기기에서 풀던 시험을 이어서 풀어요. 남은 시간이 그대로 흘러가요.');
      startTimer();
      reconcileExamSessionWithServer(e);
      return;
    }
    state.examSession = null;
    state.examStage = 'intro';
    navPush();
    renderStudent();
    window.scrollTo(0, 0);
  }
  /* 숙제 작성 중 초안(사진·메모)이 있는지 — 화면을 떠나기 전에 한 번 물어보기 위해 */
  function hwDraftDirty() {
    if (state.screen !== 'student' || !state.hwId || !state.studentData) return false;
    var a = state.studentData.assignments.filter(function (x) { return x.id === state.hwId; })[0];
    if (!a || a.submission) return false;
    return !!(state.hwDraft && (state.hwDraft.photos.length || String(state.hwDraft.memo || '').trim()));
  }
  function guardedHwLeave(run) {
    if (!hwDraftDirty()) { run(); return; }
    var np = state.hwDraft.photos.length;
    var hasMemo = !!String(state.hwDraft.memo || '').trim();
    var text = (np && hasMemo) ? ('고른 사진 ' + np + '장과 메모가 사라져요. 나갈까요?')
      : (np ? ('고른 사진 ' + np + '장이 사라져요. 나갈까요?') : '쓰던 메모가 사라져요. 나갈까요?');
    showConfirm({
      kind: 'hw-leave',
      title: '작성 중인 숙제가 있어요',
      text: text,
      okText: '나가기', cancelText: '계속 작성', run: run
    });
  }

  /* v2.7: 학생 로그아웃 — 탭(답안·타이머)과 숙제 초안을 모두 비우고 로그인 화면으로 */
  function doStudentLogout() {
    navBack(navDepth);
    stopLessonEngine(true);
    try { localStorage.removeItem(SESSION_KEY); } catch (err) {}
    clearSavedExamSession();
    stopTimer();
    state.examSession = null; state.examStage = null; state.examId = null; state.hwId = null;
    state.lessonId = null; state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
    state.student = null; state.cls = null; state.studentData = null;
    state.studyView = null; state.annot = null; state.lightbox = null; state.modal = null; state.confirm = null; state.grade = null;
    state.studentTab = 'today'; state.filter = 'all'; state.onlyWrong = false;
    state.hwDraft = { photos: [], memo: '' };
    state.loginName = ''; state.loginMid4 = ''; state.loginLast4 = ''; state.loginNeedLast4 = false;
    renderModal();
    renderLogin();
    window.scrollTo(0, 0);
  }

  async function doSubmitHw() {
    if (state.hwBusy) return;
    if (!state.hwDraft.photos.length) return;
    var a = state.studentData.assignments.filter(function (x) { return x.id === state.hwId; })[0];
    if (!a) return;
    state.hwBusy = true;
    var btn = app.querySelector('[data-action="submit-hw"]');
    if (btn) { btn.disabled = true; btn.textContent = '제출 중…'; }
    setText('#hw-error', '');
    try {
      await LMS.submitHomework({
        classId: state.cls.id, assignmentId: a.id, studentId: state.student.id,
        memo: state.hwDraft.memo, photos: state.hwDraft.photos.slice(), dueAt: a.dueAt,
        onProgress: function (done, total) {
          var b = app.querySelector('[data-action="submit-hw"]');
          if (b) b.textContent = '사진 ' + done + '/' + total + '장 올리는 중…';
        }
      });
      netState.ok = true;
      state.studentData = await LMS.getStudentOverview(state.cls.id, state.student.id);
      state.hwDraft = { photos: [], memo: '' };
      state.hwBusy = false;
      renderStudent();
      window.scrollTo(0, 0);
      toast('숙제를 제출했어요!');
    } catch (err) {
      state.hwBusy = false;
      noteNetworkError(err);
      if (btn) { btn.disabled = false; btn.textContent = '사진 ' + state.hwDraft.photos.length + '장 제출하기'; }
      var msg = (err && err.message) || '제출에 실패했어요. 다시 시도해 주세요.';
      if (document.getElementById('hw-error')) setText('#hw-error', msg);
      else toast(msg);
    }
  }

  async function addPhotos(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    var room = 30 - state.hwDraft.photos.length;
    if (room <= 0) { toast('사진은 최대 30장까지 올릴 수 있어요'); return; }
    var take = files.slice(0, room);
    try {
      var urls = [];
      for (var i = 0; i < take.length; i++) {
        var u = await fileToDataUrl(take[i]);
        if (u) urls.push(u);
      }
      state.hwDraft.photos = state.hwDraft.photos.concat(urls);
      if (files.length > room) toast('사진은 최대 30장까지라 ' + room + '장만 담았어요');
      rerender(renderStudent);
    } catch (err) {
      toast('사진을 읽지 못했어요. 다시 골라 주세요.');
    }
  }

  async function submitExam(auto) {
    var s = state.examSession;
    if (!s) return;
    if (s.submitting) return;
    s.submitting = true;
    s.finished = true;
    if (s.syncTimer) { clearTimeout(s.syncTimer); s.syncTimer = null; }
    stopTimer();
    var answers = s.questions.map(function (q, i) { return s.answers[i] == null ? '' : s.answers[i]; });
    try {
      var att = await LMS.saveExamAttempt({
        examId: s.examId, studentId: state.student.id, answers: answers,
        startedAt: new Date(s.startedAt).toISOString(), autoSubmitted: !!auto
      });
      clearSavedExamSession();
      /* v3.0: 제출이 끝났으니 서버의 진행 중 세션 정리 (제출 행이 있을 때만 지워짐) */
      try { LMS.finishExamSession({ examId: s.examId, studentId: state.student.id }).catch(function () {}); } catch (e0) {}
      state.examSession = null;
      state.examStage = 'result';
      state.onlyWrong = false;
      state.studentData.exams.forEach(function (e) { if (e.id === att.examId) { e.attempt = att; e.session = null; } });
      renderStudent();
      window.scrollTo(0, 0);
      toast(auto ? '시간이 다 되어 자동으로 제출했어요' : '제출 완료! 자동 채점이 끝났어요');
    } catch (err) {
      if (err && /이미 제출한 시험/.test(String(err.message || ''))) {
        /* 다른 연결로 이미 제출된 경우 — 실제 제출 결과를 불러와 결과 화면으로 */
        clearSavedExamSession();
        try {
          state.studentData = await LMS.getStudentOverview(state.cls.id, state.student.id);
          var done = state.studentData.exams.filter(function (x) { return x.id === s.examId; })[0];
          state.examSession = null;
          if (done && done.attempt) { state.examStage = 'result'; renderStudent(); window.scrollTo(0, 0); return; }
        } catch (e2) {}
      }
      noteNetworkError(err);
      s.submitting = false; s.finished = false;
      toast((err && err.message) || '제출에 실패했어요. 다시 시도해 주세요.');
      if (!auto && state.examStage === 'taking' && state.examSession) { startTimer(); renderStudent(); }
    }
  }

  function openNewItem(kind) {
    state.modal = 'newItem';
    state.newItem = {
      kind: kind || 'homework', classId: state.teacherClassId, title: '', description: '',
      due: defaultDueValue(), required: true, durationMin: 15, questions: [], error: '',
      unit: '1단원', youtubeUrl: '', publishAt: defaultPublishValue(), resources: [],
      paperUrl: '', paperName: '', paperKind: '', isPublished: true   /* v3.1: 기본 공개 · 체크하면 비공개 초안 */
    };
    if (state.newItem.kind === 'exam') state.newItem.questions.push(blankQuestion());
    if (state.newItem.kind === 'lesson') state.newItem.resources.push(blankResource());
    navPush();
    renderModal();
  }

  async function doSaveGrade() {
    var g = state.grade;
    if (!g) return;
    var allMarked = g.marks.length > 0 && g.marks.every(function (m) { return m === 'o' || m === '/'; });
    if (!allMarked) { g.error = '모든 사진을 O 또는 / 로 표시해 주세요.'; renderModal(); return; }
    var num = function (v, max) {
      v = parseInt(v, 10);
      if (isNaN(v)) v = 0;
      return Math.max(0, Math.min(max, v));
    };
    var payload = {
      marks: g.marks.slice(),
      files: (g.fileIds || []).map(function (fid, i) {
        return { id: fid, annotations: sanitizeAnnotations(g.annotations[i] || []) };
      }),
      scoreSubmit: num(g.scoreSubmit, 100),
      scoreCompletion: num(g.scoreComp, 15),
      scoreAccuracy: num(g.scoreAcc, 10),
      comment: (g.comment || '').trim()
    };
    try {
      await LMS.gradeSubmission(g.submissionId, payload);
      state.grade = null;
      state.annot = null;
      renderModal();
      navBack(1);
      var y = window.scrollY;
      state.teacherData = await LMS.getTeacherClass(state.teacherClassId);
      renderTeacher();
      window.scrollTo(0, y);
      toast('채점을 저장했어요');
    } catch (err) {
      g.error = err.message || '저장에 실패했어요.';
      renderModal();
    }
  }

  async function doSaveNewItem() {
    var n = state.newItem;
    if (!n) return;
    n.error = '';
    var title = (n.title || '').trim();
    if (!title) { n.error = '제목을 입력해 주세요.'; renderModal(); return; }
    var dueIso = null, lessonPayload = null;
    if (n.kind === 'lesson') {
      var pubDate = new Date(n.publishAt);
      if (!n.publishAt || isNaN(pubDate.getTime())) { n.error = '공개일을 다시 확인해 주세요.'; renderModal(); return; }
      var yt = (n.youtubeUrl || '').trim();
      if (yt && !youtubeId(yt)) { n.error = 'YouTube 링크를 확인해 주세요. (예: https://youtu.be/xxxxxxxxxxx)'; renderModal(); return; }
      var resources = [];
      for (var ri = 0; ri < n.resources.length; ri++) {
        var r = n.resources[ri];
        var rTitle = (r.title || '').trim();
        var rUrl = (r.url || '').trim();
        if (!rTitle && !rUrl) continue;
        if (rUrl && !/^https?:\/\//i.test(rUrl)) { n.error = '자료 ' + (ri + 1) + '의 링크는 https:// 로 시작해야 해요.'; renderModal(); return; }
        resources.push({ title: rTitle || ('단원 자료 ' + (ri + 1)), url: rUrl, kind: r.kind === 'link' ? 'link' : 'pdf' });
      }
      lessonPayload = {
        classId: n.classId, unit: (n.unit || '').trim(), title: title, youtubeUrl: yt,
        publishAt: pubDate.toISOString(), description: (n.description || '').trim(), resources: resources
      };
    } else {
      var dueDate = new Date(n.due);
      if (!n.due || isNaN(dueDate.getTime())) { n.error = '마감일시를 다시 확인해 주세요.'; renderModal(); return; }
      dueIso = dueDate.toISOString();
    }
    try {
      if (n.kind === 'homework') {
        await LMS.createAssignment({
          classId: n.classId, title: title, description: (n.description || '').trim(),
          dueAt: dueIso, required: !!n.required
        });
      } else if (n.kind === 'exam') {
        var qs = buildExamQuestions(n.questions, function (msg) { n.error = msg; });
        if (!qs) { renderModal(); return; }
        var pUrl = (n.paperUrl || '').trim();
        if (pUrl && !/^(https:\/\/|data:)/i.test(pUrl)) { n.error = '시험지 첨부 링크는 https:// 로 시작해야 해요. (또는 아래 📎 파일 선택)'; renderModal(); return; }
        await LMS.createExam({
          classId: n.classId, title: title, description: (n.description || '').trim(),
          durationMin: Math.max(1, Math.min(120, parseInt(n.durationMin, 10) || 15)),
          dueAt: dueIso, questions: qs, isPublished: n.isPublished !== false,
          paperUrl: pUrl, paperName: pUrl ? ((n.paperName || '').trim() || (n.paperKind === 'pdf' ? '시험지.pdf' : (n.paperKind === 'image' ? '시험지 이미지' : '시험지'))) : '',
          paperKind: pUrl ? (n.paperKind || guessPaperKind(pUrl)) : ''
        });
      } else {
        await LMS.createLesson(lessonPayload);
      }
      var targetClass = n.classId;
      var doneKind = n.kind;
      var savedDraft = doneKind === 'exam' && n.isPublished === false;
      if (doneKind === 'homework') state.hwCheckHwId = null;   /* v3.10: 새로 만든 숙제가 숙제 체크 탭에서 바로 선택되게 */
      state.modal = null;
      state.newItem = null;
      renderModal();
      navBack(1);
      if (targetClass !== state.teacherClassId) state.selectedStudentIds.clear(); /* v2.4: 다른 반으로 넘어가면 선택 초기화 */
      state.teacherClassId = targetClass;
      state.teacherClasses = await LMS.getClasses();
      state.teacherData = await LMS.getTeacherClass(targetClass);
      renderTeacher();
      window.scrollTo(0, 0);
      toast(doneKind === 'lesson' ? '강의 · 자료를 등록했어요' : (doneKind === 'exam' ? (savedDraft ? '온라인 시험을 비공개 초안으로 저장했어요' : '온라인 시험을 등록했어요') : '숙제를 등록했어요'));
    } catch (err) {
      n.error = err.message || '등록에 실패했어요.';
      renderModal();
    }
  }

  /* v2: 선생님이 바꾼 현재 진도 단원 저장 → 학생 복습카드 열림 상태에 반영 */
  async function applyUnlockedUnit(unit) {
    var d = state.teacherData;
    if (!d || !d['class']) return;
    var cls = d['class'];
    var total = totalUnits(cls);
    var prev = Math.max(1, Math.min(total, Number(cls.unlockedUnit) || 1));
    var u = Math.max(1, Math.min(total, parseInt(unit, 10) || 1));
    if (u === prev) return;
    try {
      await LMS.setUnlockedUnit(cls.id, u);
      cls.unlockedUnit = u;
      state.teacherClasses.forEach(function (c) { if (c.id === cls.id) c.unlockedUnit = u; });
      var y = window.scrollY;
      renderTeacher();
      window.scrollTo(0, y);
      toast(u > prev ? '현재 진도 단원을 ' + u + '단원으로 올렸어요 — 학생 화면에서 ' + u + '단원 복습카드가 바로 열려요' : '현재 진도 단원을 ' + u + '단원으로 내렸어요');
    } catch (err) {
      toast(err.message || '진도 단원을 바꾸지 못했어요.');
    }
  }

  /* v3.1: 시험 공개 / 비공개 초안 전환 — LMS.setExamPublished(exams.is_published) */
  async function doSetExamPublished(examId, publish) {
    if (!state.teacherData) return;
    var y = window.scrollY;
    try {
      await LMS.setExamPublished(examId, !!publish);
      state.teacherData = await LMS.getTeacherClass(state.teacherClassId);
      renderTeacher();
      window.scrollTo(0, y);
      toast(publish ? '시험을 공개했어요 — 학생 화면에 바로 보여요' : '비공개로 전환했어요 — 학생 화면에서 숨겨요');
    } catch (err) {
      toast(err.message || (publish ? '시험을 공개하지 못했어요.' : '비공개로 바꾸지 못했어요.'));
    }
  }

  /* ---------- 클릭 ---------- */
  document.addEventListener('click', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('overlay')) {
      if (state.autoSms) { state.autoSms = null; renderModal(); return; }   /* v3.8: 확인 모달 바깥을 누르면 확인 모달만 닫기 */
      if (state.annot) return; /* 채점 캔버스는 버튼으로만 닫아요 (실수로 안 닫히게) */
      if (state.lightbox) { state.lightbox = null; renderModal(); navBack(1); return; }
      if (state.report) { state.report = null; renderModal(); navBack(1); return; }
      if (state.attReason) { state.attReason = null; renderModal(); navBack(1); return; }   /* v3.4 */
      if (state.teacherCombo) { state.teacherCombo = null; renderModal(); navBack(1); return; } /* v3.7 */
      if (state.teacherSmsMenu) { state.teacherSmsMenu = null; renderModal(); navBack(1); return; } /* v3.6 */
      if (state.attSmsMenu) { state.attSmsMenu = null; renderModal(); navBack(1); return; } /* v3.5 */
      if (state.attSms) { state.attSms = null; renderModal(); navBack(1); return; }         /* v3.4 */
      if (state.grade) { state.grade = null; renderModal(); navBack(1); return; }
      if (state.examEdit) { state.examEdit = null; renderModal(); navBack(1); return; }
      if (state.studentEdit) { state.studentEdit = null; renderModal(); navBack(1); return; }
      if (state.modal === 'newItem') { state.modal = null; state.newItem = null; renderModal(); navBack(1); return; }
      if (state.modal === 'confirm') { var cfp = state.confirm && state.confirm.repush; state.modal = null; state.confirm = null; renderModal(); if (!cfp) navBack(1); return; }
      return;
    }
    var t = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!t) {
      /* v2.7: 준비 중(배포 전) · 잠금 복습카드를 누르면 친절한 토스트 */
      var uc = e.target && e.target.closest ? e.target.closest('.unit-card.is-missing, .unit-card.is-locked') : null;
      if (uc) {
        if (uc.classList.contains('is-missing')) toast('이 단원 복습카드는 곧 열려요! 조금만 기다려 주세요.');
        else toast((uc.dataset.unit ? uc.dataset.unit + '단원' : '이 단원') + '은 아직 진도 전이에요. 선생님이 진도를 나가면 열려요.');
      }
      return;
    }
    var a = t.dataset.action;
    if (a === 'open-study-view') e.preventDefault();

    switch (a) {
      case 'open-study-view': {
        var vurl = t.dataset.url || t.getAttribute('href') || '';
        if (!vurl) break;
        var vkind = t.dataset.kind || 'room';
        if (vkind === 'card') {
            if (cardProbeCache[vurl] === 'missing') { toast('이 단원 복습카드는 곧 열려요! 조금만 기다려 주세요.'); break; }
          if (!cardProbeCache[vurl]) {
            /* 아직 확인 전이면 열기 전에 한 번 확인해, 없는 카드(404)를 열지 않게 */
            probeCard(vurl).then(function (st) {
              if (st === 'missing') {
                var cards = app.querySelectorAll('.unit-card.is-open[data-url]');
                Array.prototype.forEach.call(cards, function (el) { if (el.getAttribute('data-url') === vurl) markCardMissing(el); });
                toast('이 단원 복습카드는 곧 열려요! 조금만 기다려 주세요.');
              } else {
                state.studyScrollY = window.scrollY;
                state.studyView = { kind: vkind, url: vurl, title: t.dataset.title || '학습실' };
                navPush();
                renderStudent();
                window.scrollTo(0, 0);
              }
            });
            break;
          }
        }
        state.studyScrollY = window.scrollY;
        state.studyView = { kind: vkind, url: vurl, title: t.dataset.title || '학습실' };
        navPush();
        renderStudent();
        window.scrollTo(0, 0);
        break;
      }

      case 'close-study-view':
        state.studyView = null;
        renderStudent();
        window.scrollTo(0, state.studyScrollY || 0);
        navBack(1);
        break;

      case 'student-login': doStudentLogin(); break;

      case 'goto-teacher-login':
        state.tError = '';
        state.screen = 'teacher-login';
        renderTeacherLogin();
        window.scrollTo(0, 0);
        break;

      case 'goto-login':
        state.screen = 'login';
        state.cls = null; state.loginName = ''; state.loginMid4 = ''; state.loginLast4 = ''; state.loginNeedLast4 = false;
        renderLogin();
        window.scrollTo(0, 0);
        break;

      case 'reset-demo':
        if (LMS.resetDemo) { LMS.resetDemo(); }
        try { localStorage.removeItem(SESSION_KEY); } catch (err) {}
        location.reload();
        break;

      case 'teacher-login': doTeacherLogin(); break;

      case 'teacher-logout':
        LMS.teacherLogout();
        navBack(navDepth);
        state.screen = 'login';
        state.teacherData = null;
        state.teacherClassId = null;
        state.selectedStudentIds.clear();
        state.grade = null; state.modal = null; state.newItem = null; state.examEdit = null; state.confirm = null; state.lightbox = null; state.report = null;
        state.teacherTab = 'manage'; state.attDate = null; state.attView = 'day'; state.attReason = null; state.attSmsMenu = null; state.attSms = null; state.teacherSmsMenu = null; state.teacherCombo = null; state.autoSms = null;   /* v3.4/3.5/3.6/3.7/3.8 */
        state.hwCheckHwId = null; state.hwCheckFilter = 'all'; state.hwcSmsMenu = null;   /* v3.10 */
        state.cls = null; state.loginName = ''; state.loginMid4 = ''; state.loginLast4 = ''; state.loginNeedLast4 = false;
        renderModal();
        renderLogin();
        window.scrollTo(0, 0);
        break;

      case 'student-logout': {
        /* v2.7 (2차 검수 S1): 진행 중인 시험(저장된 답안·남은 시간)이 있으면 로그아웃 전에 꼭 확인 */
        var inExam = state.examStage === 'taking' && !!state.examSession;
        var savedEx = !inExam && !!readSavedExamSession();
        var draftDirty = hwDraftDirty();
        if (inExam || savedEx) {
          showConfirm({
            kind: 'logout-exam',
            title: '진행 중인 시험이 있어요',
            text: '로그아웃하면 이 기기에 저장된 화면은 닫히고, 진행 중인 시험 시간은 서버 기준으로 계속 흘러요. 다시 로그인하면 이어서 풀 수 있어요.' + (draftDirty ? '\n작성 중인 숙제도 저장되지 않아요.' : ''),
            okText: '로그아웃', cancelText: '계속 시험 보기'
          });
          break;
        }
        guardedHwLeave(doStudentLogout);
        break;
      }

      case 'student-tab': {
        if (state.examStage === 'taking' && state.examSession) break;
        (function (tab) {
          if (hwDraftDirty()) {
            guardedHwLeave(function () {
              stopLessonEngine(true);
              state.hwId = null; state.hwDraft = { photos: [], memo: '' };
              state.studentTab = tab;
              state.studyView = null;
              state.examId = null; state.examStage = null;
              state.lessonId = null; state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
              renderStudent();
              window.scrollTo(0, 0);
              if (tab === 'study') refreshStudyUnits();
            });
            return;
          }
          stopLessonEngine(true);
          if (navDepth > 0) navBack(navDepth); /* 상세·뷰어를 닫고 탭으로 이동하면 쌓인 기록도 비움 */
          state.studentTab = tab;
          state.hwId = null; state.examId = null; state.examStage = null;
          state.lessonId = null; state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
          state.hwDraft = { photos: [], memo: '' };
          state.studyView = null;
          renderStudent();
          window.scrollTo(0, 0);
          if (tab === 'study') refreshStudyUnits();
        })(t.dataset.tab);
        break;
      }

      case 'open-todo':
        if (t.dataset.kind === 'homework') openHw(t.dataset.id);
        else openExam(t.dataset.id);
        break;

      case 'open-lesson': {
        var les = (state.studentData.lessons || []).filter(function (x) { return x.id === t.dataset.id; })[0];
        if (!les) break;
        if (!isPublished(les)) { toast('아직 공개 전인 강의예요. ' + fmtDate(les.publishAt) + '에 열려요.'); break; }
        stopLessonEngine(true);
        state.studentTab = 'lessons';
        state.lessonId = les.id;
        state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
        state.hwId = null; state.examId = null; state.examStage = null;
        navPush();
        renderStudent();
        window.scrollTo(0, 0);
        break;
      }
      case 'back-lessons':
        stopLessonEngine(true);
        state.lessonId = null; state.lessonPlaying = false; state.lessonSpeed = savedLessonSpeed(); state.lessonStartAt = 0; state.resumeChoice = null;
        state.studentTab = 'lessons';
        renderStudent();
        window.scrollTo(0, 0);
        navBack(1);
        break;
      case 'play-lesson': {
        var les2 = (state.studentData.lessons || []).filter(function (x) { return x.id === state.lessonId; })[0];
        if (!les2) break;
        var p2 = getProgress(les2.id);
        var startAt = 0;
        if (state.resumeChoice === 'resume') startAt = p2 ? (Number(p2.lastPositionSec) || 0) : 0;
        else if (state.resumeChoice === 'start') startAt = 0;
        else if (shouldOfferResume(p2)) startAt = Number(p2.lastPositionSec) || 0;  /* 안내 중 플레이어를 바로 누르면 이어 보기 */
        state.resumeChoice = 'resume';
        playLessonNow(les2, startAt);
        break;
      }
      case 'resume-yes': {
        var lesY = (state.studentData.lessons || []).filter(function (x) { return x.id === state.lessonId; })[0];
        if (!lesY) break;
        var pY = getProgress(lesY.id);
        state.resumeChoice = 'resume';
        playLessonNow(lesY, pY ? (Number(pY.lastPositionSec) || 0) : 0);
        break;
      }
      case 'resume-no': {
        var lesN = (state.studentData.lessons || []).filter(function (x) { return x.id === state.lessonId; })[0];
        if (!lesN) break;
        state.resumeChoice = 'start';
        playLessonNow(lesN, 0);
        break;
      }
      case 'demo-toggle-play': {
        var rtD = lessonRt;
        if (!rtD || rtD.mode !== 'demo') break;
        if (rtD.demoPlaying) {
          rtD.demoPlaying = false;
          rtD.lastTickAt = Date.now();
          sampleTimeline(rtD, Math.floor(rtD.position));
          periodicSave(true);
        } else {
          rtD.demoPlaying = true;
          rtD.lastTickAt = Date.now();
        }
        updateDemoProgressDom();
        break;
      }
      case 'set-speed': {
        var rate = parseFloat(t.dataset.rate);
        if (!rate) break;
        state.lessonSpeed = rate;
        saveLessonSpeed(rate); /* v2.7: 다음에 열어도 고른 배속 유지 */
        applySpeedDom(rate);
        postPlayerSpeed(rate);
        if (lessonRt) {
          lessonRt.lastRate = rate;
          if (rate > lessonRt.maxRate) lessonRt.maxRate = rate;
          if (lessonRt.ytPlayer && lessonRt.ytPlayer.setPlaybackRate) { try { lessonRt.ytPlayer.setPlaybackRate(rate); } catch (err) {} }
        }
        break;
      }
      case 'demo-resource':
        toast('데모 자료예요. 선생님이 자료 링크를 등록하면 여기서 바로 받을 수 있어요.');
        break;

      case 'open-hw': openHw(t.dataset.id); break;
      case 'back-hw':
        guardedHwLeave(function () {
          state.hwId = null;
          state.hwDraft = { photos: [], memo: '' };
          renderStudent();
          window.scrollTo(0, 0);
          navBack(1);
        });
        break;

      case 'hw-filter':
        state.filter = t.dataset.filter;
        rerender(renderStudent);
        break;

      case 'rm-photo':
        state.hwDraft.photos.splice(parseInt(t.dataset.idx, 10), 1);
        rerender(renderStudent);
        break;

      case 'submit-hw': {
        if (state.hwBusy || !state.hwDraft.photos.length) break;
        var np = state.hwDraft.photos.length;
        var hasMemo = !!String(state.hwDraft.memo || '').trim();
        /* v2.7 문구: "사진 1장 · 메모 있음을 제출해요" → "사진 1장과 메모를 제출해요" */
        var subText = hasMemo ? ('사진 ' + np + '장과 메모를 제출해요.') : ('사진 ' + np + '장을 제출해요.');
        showConfirm({
          kind: 'hw-submit',
          title: '숙제를 제출할까요?',
          text: subText + '\n제출 후에는 수정하거나 다시 낼 수 없어요.',
          okText: '사진 ' + np + '장 제출하기', cancelText: '취소'
        });
        break;
      }

      case 'open-exam': openExam(t.dataset.id); break;
      case 'back-exams':
        stopTimer();
        state.examSession = null;
        state.examId = null; state.examStage = null; state.onlyWrong = false;
        renderStudent();
        window.scrollTo(0, 0);
        navBack(1);
        break;

      case 'start-exam': {
        var e = state.studentData.exams.filter(function (x) { return x.id === state.examId; })[0];
        if (!e) break;
        if (dueLabel(e.dueAt).cls === 'over') { toast('마감된 시험입니다'); break; }
        /* 실수로 눌러 타이머가 바로 흐르지 않도록 시작 전에 한 번 확인해요. */
        showConfirm({
          kind: 'exam-start',
          title: '시험을 시작할까요?',
          text: '제한 시간 ' + e.durationMin + '분 · 시간이 되면 자동 제출돼요.\n시작하면 타이머가 바로 흐르고, 한 번 제출하면 다시 응시할 수 없어요.',
          okText: '시작하기', cancelText: '취소'
        });
        break;
      }

      case 'leave-exam': {
        if (!state.examSession) break;
        showConfirm({
          kind: 'exam-leave',
          title: '시험을 잠시 멈출까요?',
          text: '지금까지 푼 답안과 남은 시간은 저장돼요.\n타이머는 계속 흘러가고, 시험 목록에서 「이어서 풀기」로 돌아올 수 있어요.',
          okText: '나가기', cancelText: '계속 풀기'
        });
        break;
      }

      case 'toggle-sign': {
        var s6 = state.examSession;
        if (!s6) break;
        var inp = document.getElementById('short-ans');
        if (!inp) break;
        var sv = String(inp.value || '').trim();
        /* v2.7: 2- 처럼 뒤에 - 가 들어가도 맨 앞 자동 정리 */
        var svNeg = sv.indexOf('-') !== -1;
        var nv = svNeg ? sv.replace(/-/g, '') : ('-' + sv.replace(/-/g, ''));
        inp.value = nv;
        s6.answers[s6.index] = nv;
        var answeredNow = !answerIsBlank(nv);
        var d0 = app.querySelector('.dot[data-i="' + s6.index + '"]');
        if (d0) {
          d0.classList.toggle('ans', answeredNow);
          d0.setAttribute('aria-label', (s6.index + 1) + '번 문항' + (answeredNow ? ' (답함)' : ''));
        }
        t.classList.toggle('on', nv.charAt(0) === '-');
        t.setAttribute('aria-pressed', nv.charAt(0) === '-' ? 'true' : 'false');
        saveExamSession();
        break;
      }

      case 'pick-mc': {
        var s1 = state.examSession;
        if (!s1) break;
        s1.answers[s1.index] = parseInt(t.dataset.idx, 10);
        saveExamSession();
        renderStudent();
        window.scrollTo(0, 0);
        break;
      }

      case 'prev-q': {
        var s2 = state.examSession;
        if (!s2 || s2.index <= 0) break;
        s2.index -= 1;
        saveExamSession();
        renderStudent();
        window.scrollTo(0, 0);
        break;
      }
      case 'next-q': {
        var s3 = state.examSession;
        if (!s3 || s3.index >= s3.questions.length - 1) break;
        s3.index += 1;
        saveExamSession();
        renderStudent();
        window.scrollTo(0, 0);
        break;
      }
      case 'goto-q': {
        var s4 = state.examSession;
        if (!s4) break;
        s4.index = Math.max(0, Math.min(s4.questions.length - 1, parseInt(t.dataset.i, 10)));
        saveExamSession();
        renderStudent();
        window.scrollTo(0, 0);
        break;
      }

      case 'finish-exam': {
        var s5 = state.examSession;
        if (!s5) break;
        var blank = s5.answers.filter(answerIsBlank).length;
        /* 답을 다 채웠어도 항상 마지막 확인 — 한 번 제출하면 다시 응시할 수 없으니까요. */
        showConfirm(blank > 0
          ? {
              kind: 'exam-submit',
              title: '아직 답하지 않은 문항이 있어요',
              text: '답하지 않은 문항이 ' + blank + '개 있어요. 제출하면 다시 응시할 수 없어요. 지금 제출할까요?',
              okText: '제출하기', cancelText: '계속 풀기'
            }
          : {
              kind: 'exam-submit',
              title: '시험을 제출할까요?',
              text: '모든 문항에 답했어요. 제출하면 다시 응시할 수 없고, 제출하자마자 자동 채점돼요.',
              okText: '제출하기', cancelText: '계속 풀기'
            });
        break;
      }

      case 'confirm-ok': {
        var cf = state.confirm;
        state.modal = null; state.confirm = null; renderModal();
        if (!cf) break;
        if (cf.kind === 'exam-start') { navBack(1); beginExam(); }
        else if (cf.kind === 'exam-submit') { navBack(1); submitExam(false); }
        else if (cf.kind === 'exam-leave') { navBack(2); leaveExam(); }
        else if (cf.kind === 'hw-submit') { navBack(1); doSubmitHw(); }
        else if (cf.kind === 'hw-leave') { navBack(2); if (typeof cf.run === 'function') cf.run(); }
        else if (cf.kind === 'logout-exam') { doStudentLogout(); /* navBack(navDepth) 포함 */ }
        else if (cf.kind === 'exam-publish') { navBack(1); doSetExamPublished(cf.examId, true); }
        else if (cf.kind === 'att-reset') { navBack(1); doAttReset(); }   /* v3.4 */
        else if (cf.kind === 'exam-extra-delete') { navBack(1); doDeleteExamExtra(cf.examId, cf.path); }   /* v3.8.1 */
        else if (cf.kind === 'class-mat-delete') { navBack(1); doDeleteClassMat(cf.id, cf.path); }   /* v3.9 */
        break;
      }

      case 'confirm-cancel': {
        var cfc = state.confirm;
        state.modal = null; state.confirm = null; renderModal();
        if (!(cfc && cfc.repush)) navBack(1); /* 뒤로가기로 뜬 경고를 취소하면 누른 기록 유지 */
        break;
      }

      case 'res-filter':
        state.onlyWrong = t.dataset.only === '1';
        rerender(renderStudent);
        break;

      case 'open-lightbox': {
        lbZoomReset();   /* v3.12: 사진을 새로 열면 100% 로 초기화 */
        state.lightbox = { src: t.dataset.src || '', annKey: t.dataset.ann || '', view: 'annot' };
        navPush();
        renderModal();
        break;
      }
      /* v3.3: 모두보기 답안 보기(여러 장) · 채점 이미지 · 선생님 학생 리포트 */
      case 'ov-photos': openOverviewLightbox(t.dataset.id, ''); break;
      case 'ov-annot': openOverviewLightbox(t.dataset.id, t.dataset.file || ''); break;
      case 'lb-step': {
        if (!state.lightbox || typeof state.lightbox === 'string' || !Array.isArray(state.lightbox.list)) break;
        var lbDir = t.dataset.dir === '-1' ? -1 : 1;
        var lbOld = Number(state.lightbox.idx) || 0;
        var lbNew = Math.max(0, Math.min(state.lightbox.list.length - 1, lbOld + lbDir));
        if (lbNew === lbOld) break;
        state.lightbox.idx = lbNew;
        lbZoomReset();      /* v3.12: 사진 전환 시 100% 로 리셋 */
        renderModal();
        break;
      }
      case 'open-report': openReport(t.dataset.id); break;
      case 'close-report': closeReport(); break;
      case 'open-resource': break;   /* 수업자료 링크는 <a href> 기본 동작(새 창 열기) 그대로 */
      case 'toggle-lb-view': {
        if (!state.lightbox || typeof state.lightbox === 'string') break;
        state.lightbox.view = state.lightbox.view === 'orig' ? 'annot' : 'orig';
        renderModal();
        break;
      }
      case 'close-lightbox':
        state.lightbox = null;
        lbZoomReset();
        renderModal();
        navBack(1);
        break;
      /* v3.12: 라이트박스 확대·축소 버튼 */
      case 'lb-zoom-in': lbZoomStep(ZOOM_STEP); break;
      case 'lb-zoom-out': lbZoomStep(-ZOOM_STEP); break;
      case 'lb-zoom-reset': lbZoomReset(); lbZoomApply(); break;

      /* ---------- v2.7: 사진 위 직접 채점 캔버스 ---------- */
      case 'open-annot': openAnnotCanvas(parseInt(t.dataset.idx, 10)); break;
      case 'close-annot': closeAnnotCanvas(false); break;
      case 'annot-tool': {
        if (!state.annot) break;
        var tool = t.dataset.tool;
        if (tool !== 'o' && tool !== 'slash' && tool !== 'triangle' && tool !== 'pen') break;
        state.annot.tool = tool;
        state.annot.pan = false;   /* v3.12: 도장·펜을 고르면 이동 모드 해제 */
        syncAnnotToolbar();
        break;
      }
      case 'annot-color': {
        if (!state.annot) break;
        state.annot.color = t.dataset.color === ANNOT_MINT ? ANNOT_MINT : ANNOT_RED;
        syncAnnotToolbar();
        break;
      }
      /* v3.12: 채점 캔버스 확대·이동·초기화 */
      case 'annot-pan': {
        if (!state.annot) break;
        state.annot.pan = !state.annot.pan;
        syncAnnotToolbar();
        annotZoomApply();
        break;
      }
      case 'annot-zoom-in': annotZoomStep(ZOOM_STEP); break;
      case 'annot-zoom-out': annotZoomStep(-ZOOM_STEP); break;
      case 'annot-zoom-reset': annotZoomReset(); break;
      case 'annot-undo': addAnnotUndo(); break;
      case 'annot-clear': addAnnotClear(); break;
      case 'annot-done': applyAnnotCanvas(); break;

      /* ---------- v3.4: 선생님 반 상세 탭 · 출석부 ---------- */
      case 'teacher-tab': {
        var ttab = t.dataset.tab === 'attendance' ? 'attendance' : (t.dataset.tab === 'homework' ? 'homework' : (t.dataset.tab === 'smslogs' ? 'smslogs' : 'manage'));
        if (ttab === state.teacherTab) break;
        state.teacherTab = ttab;
        if (ttab === 'attendance') { attCurDate(); renderTeacher(); window.scrollTo(0, 0); }
        else if (ttab === 'homework') { hwcCurHomework(state.teacherData); renderTeacher(); window.scrollTo(0, 0); }
        else { renderTeacher(); window.scrollTo(0, 0); }
        break;
      }
      /* ---------- v3.10: 숙제 체크 탭 ---------- */
      case 'hwc-new-hw': openNewItem('homework'); break;
      case 'hwc-filter': {
        if (!state.teacherData) break;
        state.hwCheckFilter = hwcFilterOf(t.dataset.filter);
        rerenderHomeworkCheck();
        break;
      }
      case 'hwc-set': hwcSetStatus(t.dataset.id, t.dataset.status); break;
      case 'hwc-toggle': hwcToggleField(t.dataset.id, t.dataset.field); break;
      case 'hwc-amount': hwcSetAmount(t.dataset.id, t.dataset.amount); break;
      case 'hwc-wrong': hwcSetWrong(t.dataset.id, t.dataset.wrong); break;   /* v3.11: 오답 3상태 */
      case 'sml-copy': smlCopy(t.dataset.id); break;   /* v3.11: 문자 내역 본문 복사 */
      case 'hwc-sync': hwcSyncFromSubmissions({ silent: false }); break;
      case 'hwc-save': hwcSaveAll(); break;
      case 'hwc-sms-all': hwcOpenSmsMenu(); break;
      case 'hwc-sms-one': hwcSmsOpen('one', t.dataset.id); break;
      case 'hwc-sms-pick': hwcSmsOpen(t.dataset.group === 'missing' ? 'missing' : 'done'); break;
      case 'hwc-sms-cancel': closeHwcSms(); break;
      case 'att-prev-day':
        state.attDate = attShiftYmd(attCurDate(), -1);
        rerenderAttendance();
        break;
      case 'att-next-day':
        state.attDate = attShiftYmd(attCurDate(), 1);
        rerenderAttendance();
        break;
      case 'att-set':
        attToggleStatus(t.dataset.id, t.dataset.status);
        break;
      case 'att-all-present': attAllPresent(); break;
      case 'att-save': attSaveDay(); break;
      case 'att-reset':
        showConfirm({
          kind: 'att-reset',
          title: '출석을 초기화할까요?',
          text: attFmtYmd(attCurDate()) + '의 출석 체크를 모두 지워요.\n이 날짜에 저장된 출석 기록도 함께 삭제돼요.',
          okText: '초기화', cancelText: '취소'
        });
        break;
      case 'att-toggle-view':
        state.attView = state.attView === 'table' ? 'day' : 'table';
        renderTeacher();
        window.scrollTo(0, 0);
        break;
      case 'att-pick-date':
        if (!attIsYmd(t.dataset.date)) break;
        state.attDate = t.dataset.date;
        state.attView = 'day';
        renderTeacher();
        window.scrollTo(0, 0);
        break;
      case 'att-reason': openAttReason(t.dataset.id, t.dataset.date); break;
      case 'att-reason-cancel': closeAttReason(); break;
      case 'att-reason-ok': doAttReasonSave(); break;
      case 'att-home-sms': attOpenSmsMenu(); break;
      case 'att-sms-pick': attPickSmsKind(t.dataset.kind); break;
      case 'att-sms-cancel': closeAttSms(); break;
      case 'att-sms-open': state.attSms = null; state.attSmsMenu = null; renderModal(); navBack(1); break;   /* 기본 동작: sms: 앱 열기 */
      case 'att-sms-copy-phones': {
        var csm = state.attSms;
        if (!csm || !csm.phones.length) { toast('복사할 학부모님 번호가 없어요'); break; }
        copyText(csm.phones.join(', ')).then(function (ok) {
          toast(ok ? '학부모님 번호 ' + csm.phones.length + '건을 복사했어요! (학생 ' + csm.students.length + '명)' : '복사에 실패했어요. 다시 눌러 주세요.');
        });
        break;
      }
      case 'att-sms-copy-msg': {
        var msm = state.attSms;
        if (!msm || !msm.msg) break;
        copyText(msm.msg).then(function (ok) {
          toast(ok ? '문자 문구를 복사했어요. 문자 앱에 붙여넣어 주세요.' : '복사에 실패했어요. 폰 문자 버튼으로 열어 주세요.');
        });
        break;
      }

      /* v3.6: 숙제·시험 상태 필터 칩 + 단체 문자 */
      case 'teacher-hw-filter': {
        if (!state.teacherData) break;
        var hwF = t.dataset.filter === 'sub' || t.dataset.filter === 'not' ? t.dataset.filter : 'all';
        state.teacherHwFilter[t.dataset.id] = hwF;
        rerender(renderTeacher);
        break;
      }
      case 'teacher-exam-filter': {
        if (!state.teacherData) break;
        var exF = t.dataset.filter === 'att' || t.dataset.filter === 'not' ? t.dataset.filter : 'all';
        state.teacherExamFilter[t.dataset.id] = exF;
        rerender(renderTeacher);
        break;
      }
      case 'teacher-hw-sms': teacherOpenSms('hw', t.dataset.id, t.dataset.group); break;
      case 'teacher-exam-sms': teacherOpenSms('exam', t.dataset.id, t.dataset.group); break;
      case 'teacher-sms-pick': teacherPickSmsGroup(t.dataset.kind, t.dataset.id, t.dataset.group); break;
      case 'teacher-sms-cancel': closeTeacherSms(); break;

      /* v3.7: 합본 문자 (숙제 + 시험 한 통 · 학생별 4조합 맞춤 문구) */
      case 'combo-open': openComboSms(); break;
      case 'combo-cancel': closeComboSms(); break;
      case 'combo-filter': {
        var dCf = state.teacherData;
        if (!dCf || !state.teacherCombo) break;
        var fCf = comboFilterOf(t.dataset.filter);
        state.teacherCombo.filter = fCf;
        state.teacherCombo.msg = comboDefaultMsg(dCf, fCf);
        renderModal();
        break;
      }
      case 'combo-copy-phones': {
        var dCp = state.teacherData;
        if (!dCp || !state.teacherCombo) break;
        var cdP = comboData(dCp, state.teacherCombo.filter);
        if (!cdP.phones.length) { toast('복사할 학부모님 번호가 없어요'); break; }
        copyText(cdP.phones.join(', ')).then(function (ok) {
          toast(ok ? '학부모님 번호 ' + cdP.phones.length + '건을 복사했어요! (학생 ' + cdP.rows.length + '명)' : '복사에 실패했어요. 다시 눌러 주세요.');
        });
        break;
      }
      case 'combo-copy-msg': {
        var dCm = state.teacherData;
        if (!dCm || !state.teacherCombo) break;
        var cdM = comboData(dCm, state.teacherCombo.filter);
        var txtM = comboPersonalSummary(dCm, state.teacherCombo.filter);
        copyText(txtM).then(function (ok) {
          toast(ok ? '학생별 맞춤 문구 ' + cdM.rows.length + '명분을 복사했어요.' : '복사에 실패했어요. 다시 눌러 주세요.');
        });
        break;
      }
      case 'combo-copy-common': {
        var cmsg = state.teacherCombo ? state.teacherCombo.msg : '';
        if (!cmsg) break;
        copyText(cmsg).then(function (ok) {
          toast(ok ? '공통 문구를 복사했어요. 문자 앱에 붙여넣어 주세요.' : '복사에 실패했어요. 다시 눌러 주세요.');
        });
        break;
      }
      case 'combo-sms-open': state.teacherCombo = null; renderModal(); navBack(1); break;   /* 기본 동작: sms: 앱 열기 */

      /* v3.8.1: 시험 추가 자료 PDF 삭제·다운로드 */
      case 'exam-extra-delete': {
        var dXe = state.teacherData;
        if (!dXe) break;
        var xeId = t.dataset.id || '', xePath = t.dataset.path || '';
        var xe = (dXe.exams || []).filter(function (x) { return x.id === xeId; })[0];
        if (!xe) break;
        var xeItem = examExtraOf(xe).filter(function (m) { return m.path === xePath; })[0];
        showConfirm({
          kind: 'exam-extra-delete', examId: xeId, path: xePath,
          title: '추가 자료를 삭제할까요?',
          text: (xeItem ? '「' + xeItem.name + '」\n' : '') + '삭제하면 학생 시험 카드에서도 바로 사라져요.',
          okText: '삭제', cancelText: '취소'
        });
        break;
      }
      case 'exam-extra-download': break;   /* 기본 동작: 링크 열기/다운로드 */

      /* v3.9: 강좌 추가자료 · 시험대비 자료함 삭제·다운로드 */
      case 'class-mat-delete': {
        var dCm = state.teacherData;
        if (!dCm) break;
        var cmId = t.dataset.id || '', cmPath = t.dataset.path || '';
        var cmItem = (dCm.classMaterials || []).filter(function (m) { return m.id === cmId; })[0];
        if (!cmItem) break;
        var cmPrep = cmItem.kind === 'prep';
        showConfirm({
          kind: 'class-mat-delete', id: cmId, path: cmPath,
          title: (cmPrep ? '시험대비 자료' : '강좌 추가자료') + '를 삭제할까요?',
          text: '「' + cmItem.name + '」\n삭제하면 학생 강의/자료 탭에서도 바로 사라져요.',
          okText: '삭제', cancelText: '취소'
        });
        break;
      }
      case 'class-mat-download': break;   /* 기본 동작: 링크 열기/다운로드 */

      /* v3.8: 솔라피 자동 발송 — 변수 칩 · dryRun 미리보기 · 확인 후 실제 발송 · 결과 */
      case 'auto-var-chip': {
        e.preventDefault();
        var chipFor = t.dataset.for || '';
        var chipTok = t.dataset.var || '';
        var chipTa = chipFor ? document.getElementById(chipFor) : null;
        if (!chipTa || !chipTok) break;
        var selS = (typeof chipTa.selectionStart === 'number') ? chipTa.selectionStart : chipTa.value.length;
        var selE = (typeof chipTa.selectionEnd === 'number') ? chipTa.selectionEnd : selS;
        var oldV = String(chipTa.value || '');
        chipTa.value = oldV.slice(0, selS) + chipTok + oldV.slice(selE);
        var caret = selS + chipTok.length;
        chipTa.focus();
        try { chipTa.setSelectionRange(caret, caret); } catch (err) {}
        if (chipFor === 'att-auto-template' && state.attSms) state.attSms.autoTemplate = chipTa.value;
        break;
      }
      case 'auto-sms-start': startAutoSms(t.dataset.source || 'att'); break;
      case 'auto-sms-cancel': state.autoSms = null; renderModal(); break;
      case 'auto-sms-confirm': autoSmsConfirm(); break;
      case 'auto-sms-retry': autoSmsRunDry(); break;
      case 'auto-sms-relogin': autoSmsRelogin(); break;
      case 'auto-sms-done': autoSmsDone(); break;

      case 'unit-step': {
        if (!state.teacherData) break;
        var curU = Number(state.teacherData['class'].unlockedUnit) || 1;
        applyUnlockedUnit(curU + parseInt(t.dataset.delta, 10));
        break;
      }

      case 'teacher-academy': {
        var ac = t.dataset.academy === 'B' ? 'B' : 'A';
        if (ac === state.teacherAcademy) break;
        state.teacherAcademy = ac;
        state.selectedStudentIds.clear(); /* v2.4: 반이 바뀌면 선택 초기화 */
        state.teacherHwFilter = {}; state.teacherExamFilter = {}; /* v3.6: 반이 바뀌면 필터 초기화 */
        state.hwCheckHwId = null; state.hwCheckFilter = 'all';   /* v3.10: 숙제 체크 선택·필터 초기화 */
        var acList = teacherClassesInAcademy(ac);
        if (!acList.length) { renderTeacher(); break; }
        state.teacherClassId = acList[0].id;
        LMS.getTeacherClass(state.teacherClassId).then(function (data) {
          state.teacherData = data;
          renderTeacher();
          window.scrollTo(0, 0);
        }).catch(function (err) { toast(err.message || '반 정보를 불러오지 못했어요'); });
        break;
      }

      case 'teacher-class':
        if (t.dataset.id === state.teacherClassId) break;
        state.teacherClassId = t.dataset.id;
        state.selectedStudentIds.clear(); /* v2.4: 반을 바꾸면 선택 상태 초기화 */
        state.teacherHwFilter = {}; state.teacherExamFilter = {}; /* v3.6: 반을 바꾸면 필터 초기화 */
        state.hwCheckHwId = null; state.hwCheckFilter = 'all';   /* v3.10: 숙제 체크 선택·필터 초기화 */
        LMS.getTeacherClass(state.teacherClassId).then(function (data) {
          state.teacherData = data;
          renderTeacher();
          window.scrollTo(0, 0);
        }).catch(function (err) { toast(err.message || '반 정보를 불러오지 못했어요'); });
        break;

      case 'open-student-new': openStudentForm('new'); break;
      case 'open-student-edit': openStudentForm('edit', t.dataset.id); break;
      case 'close-student-edit': closeStudentForm(); break;
      case 'save-student': doSaveStudentEdit(); break;

      case 'open-new': openNewItem(t.dataset.kind || 'homework'); break;
      case 'open-new-lesson': openNewItem('lesson'); break;
      case 'close-modal':
        state.modal = null; state.newItem = null; renderModal();
        navBack(1);
        break;

      case 'ni-kind': {
        var n = state.newItem;
        if (!n) break;
        n.kind = t.dataset.kind;
        if (n.kind === 'exam' && !n.questions.length) n.questions.push(blankQuestion());
        if (n.kind === 'lesson' && !n.resources.length) n.resources.push(blankResource());
        n.error = '';
        renderModal();
        break;
      }
      case 'ni-add-q': {
        var qoAdd = qOwner();
        if (qoAdd) {
          qoAdd.questions.push(blankQuestion());
          renderModal();
          var body = modalRoot.querySelector('.modal-body');
          if (body) body.scrollTop = body.scrollHeight;
        }
        break;
      }
      case 'ni-remove-q': {
        var qoRm = qOwner();
        if (qoRm && qoRm.questions.length > 1) {
          qoRm.questions.splice(parseInt(t.dataset.qi, 10), 1);
          renderModal();
        }
        break;
      }
      case 'ni-add-res':
        if (state.newItem) {
          state.newItem.resources.push(blankResource());
          renderModal();
          var body2 = modalRoot.querySelector('.modal-body');
          if (body2) body2.scrollTop = body2.scrollHeight;
        }
        break;
      case 'ni-remove-res':
        if (state.newItem) {
          state.newItem.resources.splice(parseInt(t.dataset.ri, 10), 1);
          renderModal();
        }
        break;
      case 'ni-clear-paper':
        if (state.newItem) {
          state.newItem.paperUrl = ''; state.newItem.paperName = ''; state.newItem.paperKind = '';
          state.newItem.error = '';
          renderModal();
        }
        break;

      /* ---------- v3.1: 시험 비공개 초안 / 공개 전환 · 문항 보기·수정 ---------- */
      case 'toggle-exam-publish': {
        var ted = state.teacherData;
        if (!ted) break;
        var te = ted.exams.filter(function (x) { return x.id === t.dataset.id; })[0];
        if (!te) break;
        if (t.dataset.next === '1') {
          /* 공개하기 — 실수로 학생 전체에게 열리지 않도록 한 번 확인 */
          showConfirm({
            kind: 'exam-publish', examId: te.id,
            title: '시험을 공개할까요?',
            text: te.title + '\n공개하면 학생 화면에 바로 보이고 지금부터 응시할 수 있어요. (마감 ' + fmtDate(te.dueAt) + ')',
            okText: '공개하기', cancelText: '취소'
          });
        } else {
          doSetExamPublished(te.id, false);
        }
        break;
      }
      case 'open-exam-edit': openExamEdit(t.dataset.id); break;
      case 'close-exam-edit': closeExamEdit(false); break;
      case 'exam-edit-start': switchExamEditMode('edit'); break;
      case 'exam-edit-cancel': switchExamEditMode('view'); break;
      case 'exam-edit-save': doSaveExamEdit(); break;

      case 'toggle-student': {
        if (state.rosterBusy) break;
        var rsid = t.dataset.id, rOn = t.dataset.active === '1';
        state.rosterBusy = true;
        LMS.setStudentActive(rsid, !rOn).then(function () {
          return LMS.getTeacherClass(state.teacherClassId);
        }).then(function (data) {
          state.rosterBusy = false;
          var ry = window.scrollY;
          state.teacherData = data;
          pruneRosterSelection(data); /* v2.4: 퇴원 처리된 학생은 선택에서 빠짐 */
          renderTeacher();
          window.scrollTo(0, ry);
          toast(rOn ? '퇴원 처리했어요. 이제 이 학생은 로그인·제출·시험이 막혀요.' : '재원으로 되돌렸어요.');
        }).catch(function (err) {
          state.rosterBusy = false;
          toast(err.message || '변경에 실패했어요.');
        });
        break;
      }

      case 'sms-target': {
        var nt = t.dataset.target;
        if (nt !== 'parent' && nt !== 'student' && nt !== 'both') break;
        if (nt === smsTarget()) break;
        state.smsTarget = nt;
        var sy = window.scrollY;
        renderTeacher();
        window.scrollTo(0, sy);
        toast('문자 수신 대상: ' + ({ parent: '학부모', student: '학생', both: '둘 다' })[nt]);
        break;
      }

      case 'self-sms-test': {
        var phEl = document.getElementById('self-sms-phone');
        var rawPh = phEl ? String(phEl.value || '').trim() : '';
        var ph = rawPh.replace(/[^0-9]/g, '');
        if (!/^01[016789][0-9]{7,8}$/.test(ph)) {
          toast('전화번호를 확인해 주세요. (예: 010-1234-5678)');
          if (phEl) phEl.focus();
          break;
        }
        window.location.href = 'sms:' + ph + '?body=' + encodeURIComponent(SELF_TEST_MSG);
        break;
      }

      case 'copy-sms': {
        var cmsg = t.dataset.msg || '';
        copyText(cmsg).then(function (ok) {
          toast(ok ? '문자 문구를 복사했어요. 문자 앱에 붙여넣어 주세요.' : '복사에 실패했어요. 폰 문자 버튼으로 열어 주세요.');
        });
        break;
      }

      case 'copy-all-phones': {
        var cad = state.teacherData;
        if (!cad) break;
        var ctgt = smsTarget();
        var cnums = rosterPhoneList(cad, ctgt);
        if (!cnums.length) {
          toast(smsTargetLabel(ctgt) + ' 번호가 있는 재원생이 없어요.');
          break;
        }
        var cAct = activeStudents(cad).length;
        var cSuffix = cnums.length !== cAct ? ' (' + cAct + '명 · 번호 ' + cnums.length + '개)' : '';
        copyText(cnums.join(', ')).then(function (ok) {
          toast(ok ? smsTargetLabel(ctgt) + ' 번호 ' + cnums.length + '건 복사했어요!' + cSuffix : '복사에 실패했어요. 다시 눌러 주세요.');
        });
        break;
      }

      case 'roster-sms-empty': {
        var esd = state.teacherData;
        var est = esd ? esd.students.filter(function (x) { return x.id === t.dataset.id; })[0] : null;
        if (!est) break;
        toast(rosterSmsEmptyHint(est, t.dataset.target || smsTarget()));
        break;
      }

      /* ---------- v2.4: 학생 명단 복수 선택(단체 문자) ---------- */
      case 'roster-check': {
        var rcd = state.teacherData;
        if (!rcd) break;
        var rcid = t.dataset.id;
        var rcst = rcd.students.filter(function (x) { return x.id === rcid; })[0];
        if (!rcst || rcst.active === false) break;
        if (state.selectedStudentIds.has(rcid)) state.selectedStudentIds.delete(rcid);
        else state.selectedStudentIds.add(rcid);
        rerender(renderTeacher);
        break;
      }
      case 'roster-check-off': {
        e.preventDefault(); /* 퇴원생 체크박스는 체크되지 않은 상태 유지 */
        toast('퇴원생은 전체 선택 · 단체 문자 대상에서 빠져요. 1:1 📱 문자는 보낼 수 있어요.');
        break;
      }
      case 'roster-check-all': {
        var rcad = state.teacherData;
        if (!rcad) break;
        var rcAct = activeStudents(rcad);
        var rcAll = rcAct.length > 0 && rcAct.every(function (s) { return state.selectedStudentIds.has(s.id); });
        if (rcAll) state.selectedStudentIds.clear();
        else rcAct.forEach(function (s) { state.selectedStudentIds.add(s.id); });
        rerender(renderTeacher);
        break;
      }
      case 'roster-select-clear': {
        if (!state.selectedStudentIds.size) break;
        state.selectedStudentIds.clear();
        rerender(renderTeacher);
        break;
      }
      case 'roster-copy-selected': {
        var rcpd = state.teacherData;
        if (!rcpd) break;
        var rcpt = smsTarget();
        var rcNums = rosterSelectedPhoneList(rcpd, rcpt);
        var rcN = rosterSelected(rcpd).length;
        if (!rcNums.length) {
          toast(rosterGroupEmptyHint(rcpd, rcpt));
          break;
        }
        copyText(rcNums.join(', ')).then(function (ok) {
          toast(ok ? '선택한 ' + rcN + '명 중 ' + smsTargetLabel(rcpt) + ' 번호 ' + rcNums.length + '건 복사했어요!' : '복사에 실패했어요. 다시 눌러 주세요.');
        });
        break;
      }
      case 'group-sms-empty': {
        var rged = state.teacherData;
        if (!rged) break;
        toast(rosterGroupEmptyHint(rged, smsTarget()));
        break;
      }

      case 'save-new-item': doSaveNewItem(); break;
      case 'export-csv': exportCsv(); break;

      case 'open-grade': openGrade(t.dataset.id); break;
      case 'close-grade':
        state.grade = null; state.annot = null; renderModal();
        navBack(1);
        break;

      case 'mark': {
        var g = state.grade;
        if (!g) break;
        var i = parseInt(t.dataset.idx, 10), m = t.dataset.mark;
        g.marks[i] = (g.marks[i] === m) ? '' : m;
        g.error = '';
        recalcCompletion();
        renderModal();
        break;
      }
      case 'mark-all-o': {
        var g2 = state.grade;
        if (!g2) break;
        g2.marks = g2.marks.map(function () { return 'o'; });
        g2.error = '';
        recalcCompletion();
        renderModal();
        break;
      }
      case 'save-grade': doSaveGrade(); break;

      /* 키보드 접근성: 결과 카드 Enter */
      default: break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var id = e.target && e.target.id;
      if (state.screen === 'login' && (id === 'login-name' || id === 'login-mid4' || id === 'login-last4')) { e.preventDefault(); doStudentLogin(); return; }
      if (state.screen === 'teacher-login' && id === 'teacher-email') { e.preventDefault(); var pwEl0 = document.getElementById('teacher-pw'); if (pwEl0) pwEl0.focus(); return; }
      if (state.screen === 'teacher-login' && id === 'teacher-pw') { e.preventDefault(); doTeacherLogin(); return; }
      if (state.attReason && id === 'att-reason-input') { e.preventDefault(); doAttReasonSave(); return; }   /* v3.4: 엔터로 사유 저장 */
      if (state.screen === 'student' && id === 'short-ans' && state.examSession) {
        /* 단답형 칸에서 Enter → 다음 문항(마지막 문항이면 제출 확인) */
        e.preventDefault();
        var nx = app.querySelector(state.examSession.index >= state.examSession.questions.length - 1 ? '[data-action="finish-exam"]' : '[data-action="next-q"]');
        if (nx) nx.click();
        return;
      }
      if (e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.dataset.action === 'open-hw') {
        e.preventDefault(); openHw(e.target.dataset.id);
      }
    }
    if (e.key === 'Escape') {
      if (state.autoSms) { state.autoSms = null; renderModal(); return; }   /* v3.8: 확인 모달만 닫고 문자 모달은 그대로 */
      if (state.annot || state.lightbox || state.grade || state.examEdit || state.studentEdit || state.attReason || state.attSmsMenu || state.attSms || state.teacherSmsMenu || state.teacherCombo || state.modal === 'newItem' || state.modal === 'confirm') {
        var repushC = state.modal === 'confirm' && state.confirm && state.confirm.repush;
        if (state.annot) { closeAnnotCanvas(false); return; }
        closeTopLayerFromBack();
        if (!repushC) navBack(1);
      }
    }
  });

  /* 탭을 닫거나 새로고침할 때 — 진행 중인 시험이나 쓰다 만 숙제 초안이 있으면 경고 */
  window.addEventListener('beforeunload', function (e) {
    var examActive = state.screen === 'student' && state.examStage === 'taking' && !!state.examSession;
    if (examActive || hwDraftDirty()) {
      e.preventDefault();
      e.returnValue = '';
      return '';
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      if (state.examStage === 'taking' && state.examSession) { saveExamSession(); flushExamSync(); }
      if (state.screen === 'student' && lessonRt && !lessonRt.destroyed) {
        if (lessonRt.mode === 'yt') sampleYtNow(lessonRt);
        periodicSave(true);
      }
    }
  });
  window.addEventListener('pagehide', function () {
    if (state.screen === 'student' && state.examStage === 'taking' && state.examSession) { saveExamSession(); flushExamSync(); }
    if (state.screen === 'student' && lessonRt && !lessonRt.destroyed) flushLessonProgress(lessonRt, true);
  });
  window.addEventListener('resize', function () {
    if (state.studyView) fitStudyViewer();
    /* v3.12: 창 크기가 바뀌면 확대 상태를 새 화면 크기에 맞게 다시 제한 */
    if (state.annot) annotZoomApply();
    else if (state.lightbox) lbZoomApply();
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      if (state.studyView) fitStudyViewer();
      if (state.annot) annotZoomApply();
      else if (state.lightbox) lbZoomApply();
    }, 120);
  });

  /* ---------- 입력 ---------- */
  function clearLoginError(el) {
    var le = document.getElementById('login-error');
    if (le && le.textContent) le.textContent = '';
    if (el && el.removeAttribute) el.removeAttribute('aria-invalid');
  }
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'login-name') {
      state.loginName = t.value;
      clearLoginError(t);
      if (state.loginNeedLast4) resetLastStep(); /* v4.2: 이름을 고치면 뒷 4자리 확인 칸은 닫음 */
    }
    if (t.id === 'login-mid4') {
      /* v4.2: 학부모님 휴대폰 가운데 4자리 — 숫자만, 최대 4자리 */
      var md4 = t.value.replace(/[^0-9]/g, '').slice(0, 4);
      if (t.value !== md4) t.value = md4;
      state.loginMid4 = md4;
      clearLoginError(t);
      if (state.loginNeedLast4) resetLastStep(); /* 가운데 4자리를 고치면 뒷 4자리 확인 칸은 닫음 */
    }
    if (t.id === 'login-last4') {
      /* v4.2: 학부모님 휴대폰 뒷 4자리 (2차 확인) — 숫자만, 최대 4자리 */
      var l4 = t.value.replace(/[^0-9]/g, '').slice(0, 4);
      if (t.value !== l4) t.value = l4;
      state.loginLast4 = l4;
      clearLoginError(t);
    }
    if (t.id === 'teacher-keep') { state.tKeep = !!t.checked; }
    if (t.id === 'teacher-email') { state.tEmail = t.value; var te = document.getElementById('t-error'); if (te && te.textContent) te.textContent = ''; }
    if (t.id === 'teacher-pw') { var te2 = document.getElementById('t-error'); if (te2 && te2.textContent) te2.textContent = ''; }
    if (t.id === 'hw-memo') { state.hwDraft.memo = t.value; var he = document.getElementById('hw-error'); if (he && he.textContent) he.textContent = ''; }
    if (t.id === 'att-reason-input' && state.attReason) { state.attReason.text = t.value; }   /* v3.4: 출석 사유 입력 */
    if (t.id === 'combo-msg-input' && state.teacherCombo) {   /* v3.7: 합본 문자 공통 문구 수정 — 주 버튼 sms: 링크도 바로 갱신 */
      state.teacherCombo.msg = t.value;
      var dCmIn = state.teacherData;
      var openCm = document.getElementById('combo-sms-open');
      if (dCmIn && openCm && openCm.tagName === 'A') {
        var cdIn = comboData(dCmIn, state.teacherCombo.filter);
        if (cdIn.phones.length) openCm.setAttribute('href', smsHref(cdIn.phones, t.value));
      }
    }
    if (t.id === 'att-auto-template' && state.attSms) {   /* v3.8: 자동 발송 문구 수정 */
      state.attSms.autoTemplate = t.value;
    }

    if (t.id === 'short-ans' && state.examSession) {
      /* 숫자·소수점·마이너스만 남기고, - 는 항상 맨 앞으로 (2- → -2) */
      var raw = String(t.value || '').replace(/[^0-9.\-]/g, '');
      var neg = raw.indexOf('-') !== -1;
      var cleaned = raw.replace(/-/g, '').replace(/(\..*)\./g, '$1');
      cleaned = (neg ? '-' : '') + cleaned;
      if (t.value !== cleaned) t.value = cleaned;
      state.examSession.answers[state.examSession.index] = cleaned;
      var answeredIv = !answerIsBlank(cleaned);
      var dot = app.querySelector('.dot[data-i="' + state.examSession.index + '"]');
      if (dot) {
        dot.classList.toggle('ans', answeredIv);
        dot.setAttribute('aria-label', (state.examSession.index + 1) + '번 문항' + (answeredIv ? ' (답함)' : '')); /* v2.7: 답이 채워지자마자 aria-label 도 갱신 */
      }
      var sbtn = app.querySelector('.sign-btn');
      if (sbtn) { sbtn.classList.toggle('on', neg); sbtn.setAttribute('aria-pressed', neg ? 'true' : 'false'); }
      saveExamSession();
    }

    if (state.grade) {
      if (t.id === 'g-submit') state.grade.scoreSubmit = t.value;
      if (t.id === 'g-comp') state.grade.scoreComp = t.value;
      if (t.id === 'g-acc') state.grade.scoreAcc = t.value;
      if (t.id === 'g-comment') state.grade.comment = t.value;
      if (t.id === 'g-submit' || t.id === 'g-comp' || t.id === 'g-acc') updateGradeTotal();
    }

    if (state.newItem) {
      var n = state.newItem;
      if (t.id === 'ni-title') n.title = t.value;
      if (t.id === 'ni-desc') n.description = t.value;
      if (t.id === 'ni-due') n.due = t.value;
      if (t.id === 'ni-duration') n.durationMin = t.value;
      if (t.id === 'ni-unit') n.unit = t.value;
      if (t.id === 'ni-youtube') n.youtubeUrl = t.value;
      if (t.id === 'ni-publish') n.publishAt = t.value;
      if (t.id === 'ni-paper-url') {
        var pv = (t.value || '').trim();
        n.paperUrl = pv;
        n.paperName = '';
        n.paperKind = pv ? guessPaperKind(pv) : '';
      }
      var ni = t.dataset ? t.dataset.ni : null;
      if (ni) {
        var qi = parseInt(t.dataset.qi, 10);
        var q = n.questions[qi];
        if (q) {
          if (ni === 'qprompt') q.prompt = t.value;
          if (ni === 'qexplain') q.explanation = t.value;
          if (ni === 'qoption') q.options[parseInt(t.dataset.oi, 10)] = t.value;
          if (ni === 'qans') q.accepted = t.value;
        }
        var ri = parseInt(t.dataset.ri, 10);
        var r = n.resources[ri];
        if (r) {
          if (ni === 'rtitle') r.title = t.value;
          if (ni === 'rurl') r.url = t.value;
        }
      }
    }

    /* v3.1: 시험 문항 수정 모달 — 빌더 입력 */
    if (state.examEdit && state.examEdit.mode === 'edit') {
      var eni = t.dataset ? t.dataset.ni : null;
      var exq = state.examEdit.questions[parseInt(t.dataset.qi, 10)];
      if (eni && exq) {
        if (eni === 'qprompt') exq.prompt = t.value;
        if (eni === 'qexplain') exq.explanation = t.value;
        if (eni === 'qoption') exq.options[parseInt(t.dataset.oi, 10)] = t.value;
        if (eni === 'qans') exq.accepted = t.value;
      }
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'att-date-input') {   /* v3.4: 날짜 추가·선택 */
      var attV = String(t.value || '');
      if (!attIsYmd(attV)) return;
      state.attDate = attV;
      rerenderAttendance();
      return;
    }
    if (t.id === 'hwc-hw-select') {   /* v3.10: 숙제 선택 */
      var hwcV = String(t.value || '');
      if (!hwcV) return;
      state.hwCheckHwId = hwcV;
      state.hwCheckFilter = 'all';
      rerenderHomeworkCheck();
      return;
    }
    if (t.id === 'hw-file') { addPhotos(t.files); return; }
    if (t.classList && t.classList.contains('exam-extra-input')) {   /* v3.8.1: 시험 추가 자료 PDF 올리기 */
      var xFiles = Array.prototype.slice.call(t.files || []);
      var xExamId = t.dataset ? t.dataset.examId : '';
      t.value = '';
      uploadExamExtraFiles(xExamId, xFiles);
      return;
    }
    if (t.classList && t.classList.contains('class-mat-input')) {   /* v3.9: 강좌 추가자료·시험대비 자료함 PDF 올리기 */
      var cmFiles = Array.prototype.slice.call(t.files || []);
      var cmKind = (t.dataset && t.dataset.kind) || 'extra';
      t.value = '';
      uploadClassMatFiles(cmKind, cmFiles);
      return;
    }
    if (t.id === 'tu-select' && state.teacherData) { applyUnlockedUnit(parseInt(t.value, 10)); return; }
    if (t.id === 'ni-paper-file') { attachExamPaperFile(t.files); return; }
    if (t.id === 'ni-required' && state.newItem) { state.newItem.required = t.checked; return; }
    if (t.id === 'ni-class' && state.newItem) { state.newItem.classId = t.value; return; }
    if (t.id === 'ni-draft' && state.newItem) { state.newItem.isPublished = !t.checked; return; }   /* v3.1: 비공개 초안으로 저장 */
    var ni = t.dataset ? t.dataset.ni : null;
    if (ni === 'qkind') {
      var qoKind = qOwner();
      var q = qoKind ? qoKind.questions[parseInt(t.dataset.qi, 10)] : null;
      if (q) { q.kind = t.value; renderModal(); }
      return;
    }
    if (ni === 'qanswer') {
      var qoAns = qOwner();
      var qq = qoAns ? qoAns.questions[parseInt(t.dataset.qi, 10)] : null;
      if (qq) {
        qq.answer = parseInt(t.dataset.oi, 10);
        var blk = t.closest('.q-build');
        if (blk) blk.querySelectorAll('.opt-row').forEach(function (row, oi) { row.classList.toggle('on', oi === qq.answer); });
      }
      return;
    }
    if (ni === 'rkind' && state.newItem) {
      var rr = state.newItem.resources[parseInt(t.dataset.ri, 10)];
      if (rr) {
        rr.kind = t.value === 'link' ? 'link' : 'pdf';
        renderModal();
      }
      return;
    }
  });

  boot();
})();
