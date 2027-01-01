/* ============================================================
   노현주 선생님 자료실 · 과제 & 시험 — 데모 시드 데이터
   Supabase를 연결하지 않았을 때(localStorage 데모 모드) 첫 실행에 채워지는 샘플입니다.
   날짜는 "처음 연 날"을 기준으로 자동 계산되어, 언제 열어도 마감일이 살아 있습니다.
   ============================================================ */
window.LMS_DEMO = (function () {
  'use strict';

  function escXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* 공책 사진처럼 보이는 SVG (data URL) — 실제 카메라 사진 대신 데모용 */
  function notePhoto(header, lines, page) {
    const w = 440, h = 600;
    const rules = [];
    for (let y = 140; y <= 560; y += 46) {
      rules.push('<line x1="24" y1="' + y + '" x2="' + (w - 24) + '" y2="' + y + '" stroke="#E4EDF0" stroke-width="1.4"/>');
    }
    const body = lines.map(function (ln, i) {
      return '<text x="78" y="' + (168 + i * 46) + '" font-family="\'Noto Sans CJK KR\',\'Nanum Pen Script\',sans-serif" font-size="19" font-weight="500" fill="#22376B">' + escXml(ln) + '</text>';
    }).join('');
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<rect width="' + w + '" height="' + h + '" fill="#FFFDF6"/>' +
      '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="' + (h - 1) + '" fill="none" stroke="#E9E3D3"/>' +
      '<text x="34" y="46" font-family="\'Noto Sans CJK KR\',sans-serif" font-size="13" font-weight="700" fill="#1E8A72" letter-spacing="1">' + escXml(header) + '</text>' +
      '<text x="34" y="70" font-family="\'Noto Sans CJK KR\',sans-serif" font-size="12" fill="#98A29C">노현주 선생님 자료실 · 숙제 공책</text>' +
      '<line x1="24" y1="92" x2="' + (w - 24) + '" y2="92" stroke="#BFEBDD" stroke-width="2"/>' +
      rules.join('') +
      '<line x1="60" y1="110" x2="60" y2="' + (h - 24) + '" stroke="#F3C7CF" stroke-width="1.6"/>' +
      '<g transform="rotate(-0.9 220 320)">' + body + '</g>' +
      '<text x="' + (w - 96) + '" y="' + (h - 22) + '" font-family="\'Noto Sans CJK KR\',sans-serif" font-size="12" fill="#A7B0AB">- ' + page + '쪽 -</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* 시험지 첨부 데모용 문서 이미지 (SVG data URL) — PDF 대신 미리보기용 샘플 */
  function examPaper(header, lines, page) {
    const w = 440, h = 600;
    const body = lines.map(function (ln, i) {
      return '<text x="40" y="' + (158 + i * 46) + '" font-family="\'Noto Sans CJK KR\',sans-serif" font-size="14.5" font-weight="600" fill="#22376B">' + escXml(ln) + '</text>';
    }).join('');
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<rect width="' + w + '" height="' + h + '" fill="#FFFDF6"/>' +
      '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="' + (h - 1) + '" fill="none" stroke="#D9E3DF"/>' +
      '<rect x="0" y="0" width="' + w + '" height="12" fill="#BFEBDD"/>' +
      '<text x="40" y="62" font-family="\'Noto Sans CJK KR\',sans-serif" font-size="20" font-weight="800" fill="#1E8A72">' + escXml(header) + '</text>' +
      '<text x="40" y="88" font-family="\'Noto Sans CJK KR\',sans-serif" font-size="12" fill="#98A29C">노현주 선생님 자료실 · 온라인 시험지 (데모 첨부)</text>' +
      '<line x1="40" y1="106" x2="' + (w - 40) + '" y2="106" stroke="#BFEBDD" stroke-width="2"/>' +
      body +
      '<text x="40" y="' + (h - 26) + '" font-family="\'Noto Sans CJK KR\',sans-serif" font-size="12" fill="#A7B0AB">g = 10 m/s² 기준 · - ' + page + '쪽 -</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function makeSeed(nowMs) {
    const t = new Date(nowMs || Date.now());
    const at = function (dPlus, hh, mm) {
      const x = new Date(t);
      x.setDate(x.getDate() + dPlus);
      x.setHours(hh, mm, 0, 0);
      return x.toISOString();
    };
    const ago = function (hours) {
      return new Date(t.getTime() - hours * 3600 * 1000).toISOString();
    };

    /* ---------- 반 (학원 A 6개 반 · 학원 B 1개 반 / code = 학생 입장 코드) ---------- */
    const classes = [
      /* 학원 A — 6개 반 */
      { id: 'cls-guide', name: '물리길라잡이 금9 특강', textbook: 'guide', schedule: '금 9시', code: '0101', academy: 'A', studyCode: '270101_g', unlockedUnit: 1 },
      { id: 'cls-elite-0102', name: '엘리트물리 토930', textbook: 'elite', schedule: '토 9:30', code: '0102', academy: 'A', studyCode: '270102_e', unlockedUnit: 1 },
      { id: 'cls-guide-0102', name: '물리길라잡이 토130', textbook: 'guide', schedule: '토 13:00', code: '0102', academy: 'A', studyCode: '270102_g', unlockedUnit: 1 },
      { id: 'cls-elite', name: '엘리트물리 토6', textbook: 'elite', schedule: '토 18:00', code: '0109', academy: 'A', studyCode: '270109_e', unlockedUnit: 1 },
      { id: 'cls-didim', name: '디딤물리 일9', textbook: 'didim', schedule: '일 9시', code: '0103', academy: 'A', studyCode: '270103_d', unlockedUnit: 1 },
      { id: 'cls-elite-1108', name: '엘리트물리 일130', textbook: 'elite', schedule: '일 13:30', code: '1108', academy: 'A', studyCode: '261108', unlockedUnit: 3 },
      /* 학원 B — 1개 반 */
      { id: 'cls-prime', name: '프라임물화 일7', textbook: 'prime', schedule: '일 19:00', code: '0103', academy: 'B', studyCode: '270103_p', unlockedUnit: 1 }
    ];

    /* ---------- 학생 ---------- */
    const students = [];
    /* v3.2: parentPhones2(선택) — 어머님·아버님처럼 두 번째 학부모님 번호(parentPhone2) */
    function addStudents(classId, names, prefix, parentPhones, studentPhones, parentPhones2) {
      names.forEach(function (name, i) {
        students.push({
          id: 'stu-' + prefix + '-' + (i + 1), classId: classId, name: name,
          parentPhone: (parentPhones && parentPhones[i]) || '', /* 데모 샘플 번호 · 빈 값은 “번호 미입력” */
          parentPhone2: (parentPhones2 && parentPhones2[i]) || '', /* v3.2: 두 번째 학부모님 번호(선택) */
          studentPhone: (studentPhones && studentPhones[i]) || '',
          active: true, withdrawnAt: null, createdAt: ago(24 * 12)
        });
      });
    }
    /* v4.2: 학부모님 번호(parent_phone)의 '가운데 4자리'가 학생 로그인 코드가 됩니다.
       예) 010-0001-0001 → 가운데 0001 · 010-1002-0002 → 가운데 1002 (학생 번호는 로그인에 쓰지 않음)
       v3.2: 두 번째 번호(parentPhone2)가 있으면 그 번호의 가운데 4자리로도 로그인돼요. */
    addStudents('cls-guide', ['김민준', '이서연', '박도윤', '최지우', '정하은', '강시우', '조윤서', '한예린'], 'g',
      ['010-0001-0001', '010-1002-0002', '010-0003-0003', '010-1004-0004', '', '', '', ''],
      ['010-0000-1001', '010-0000-1002', '', '010-0000-1004', '', '', '', '']);
    addStudents('cls-elite-0102', ['황예준', '손다은', '권민서', '노은호'], 'e2',
      ['010-0401-0401', '', '', ''], ['010-0000-1401', '', '', '']);
    addStudents('cls-guide-0102', ['서하준', '정유나', '임도현', '조아린', '김태윤'], 'g2',
      ['010-0501-0501', '010-0502-0502', '', '', ''], ['010-0000-1501', '', '010-0000-1503', '', '']);
    addStudents('cls-elite', ['신도현', '유나윤', '남지후', '백서아'], 'e', ['010-0201-0201', '', '', ''], ['010-0000-1201', '', '', '']);
    /* v3.2: 오은찬은 학부모님 번호가 두 개(010-0101-0101 · 010-2201-8801) — 두 번호 모두 로그인·문자에 함께 사용 */
    addStudents('cls-didim', ['오은찬', '서지호', '임채원', '문가온', '배하윤'], 'd', ['010-0101-0101', '', '', '', ''], ['010-0000-1101', '', '', '', ''],
      ['010-2201-8801', '', '', '', '']);
    addStudents('cls-elite-1108', ['이준서', '박서윤', '최지호', '강하은'], 'e3',
      ['010-0601-0601', '', '', ''], ['010-0000-1601', '', '', '']);
    addStudents('cls-prime', ['구민재', '양세진', '탁하린', '하은결'], 'p', ['010-1301-0301', '010-0302-0302', '', ''], ['010-0000-1301', '', '', '']);

    /* ---------- 숙제 ---------- */
    const assignments = [
      { id: 'asg-g-1', classId: 'cls-guide', title: '1단원 개념 정리 1~8쪽', description: '교재 1~8쪽 빈칸을 직접 채워 사진으로 올려 주세요.\n풀이 흔적이 보이면 완성도 점수에 잘 반영돼요.', dueAt: at(1, 22, 0), required: true, createdAt: ago(48) },
      { id: 'asg-g-2', classId: 'cls-guide', title: '1단원 기본 문제 9~14쪽', description: '9~14쪽 중 4문제 이상 풀어서 올려 주세요. 풀이 과정도 꼭 남겨 주세요!', dueAt: at(4, 22, 0), required: true, createdAt: ago(26) },
      { id: 'asg-g-3', classId: 'cls-guide', title: '1단원 오답 노트', description: '틀린 문제를 한 번 더 풀어 정리해 보세요. 자유 형식이에요.', dueAt: at(6, 22, 0), required: false, createdAt: ago(20) },

      { id: 'asg-d-1', classId: 'cls-didim', title: '1단원 개념 확인 1~6쪽', description: '1~6쪽 개념 확인 문제를 풀고 사진으로 올려 주세요.', dueAt: at(2, 22, 0), required: true, createdAt: ago(46) },
      { id: 'asg-d-2', classId: 'cls-didim', title: '1단원 기본 문제 7~12쪽', description: '7~12쪽 중 4문제 이상. 풀이 과정을 꼭 적어 주세요.', dueAt: at(5, 22, 0), required: true, createdAt: ago(24) },

      { id: 'asg-e-1', classId: 'cls-elite', title: '1단원 핵심 정리 1~10쪽', description: '핵심 개념을 자기 말로 정리해 올려 주세요.', dueAt: at(2, 22, 0), required: true, createdAt: ago(44) },
      { id: 'asg-e-2', classId: 'cls-elite', title: '1단원 심화 문제 11~16쪽', description: '심화 문제 2문제 이상. 도전해 보세요!', dueAt: at(7, 22, 0), required: false, createdAt: ago(22) },

      { id: 'asg-p-1', classId: 'cls-prime', title: '1단원 개념 노트 1~6쪽', description: '원자·원소·분자·물질을 공책에 정리해 올려 주세요.', dueAt: at(1, 22, 0), required: true, createdAt: ago(40) },
      { id: 'asg-p-2', classId: 'cls-prime', title: '1단원 문제 풀이 7~10쪽', description: '7~10쪽을 풀고 풀이 과정까지 보여 주세요.', dueAt: at(4, 22, 0), required: true, createdAt: ago(18) }
    ];

    /* ---------- 공책 사진 소재 ---------- */
    const P = {
      guide: {
        p1: notePhoto('물리길라잡이 1단원 · 개념 정리', [
          '1. 속력 = 이동 거리 ÷ 걸린 시간',
          '2. 평균 속력 = 전체 거리 ÷ 전체 시간',
          '   예) 200 m ÷ 10 s = 20 m/s',
          '3. 가속도 = 속도 변화량 ÷ 걸린 시간',
          '4. 등가속도: v = v₀ + a × t',
          '   예) 4 + 2 × 3 = 10 m/s',
          '5. v–t 그래프의 기울기 = 가속도'
        ], 1),
        p2: notePhoto('물리길라잡이 1단원 · 개념 정리', [
          '문제 1) 200 ÷ 10 = 20 m/s',
          '문제 2) (4 + 10) ÷ 2 = 7 m/s',
          '문제 3) v = 4 + 2 × 3 = 10 m/s',
          '문제 4) 20 ÷ 5 = 4 m/s²',
          '문제 5) 15 ÷ 3 = 5 m/s²',
          '   → 단위(m/s²) 꼭 쓰기!'
        ], 2),
        p3: notePhoto('물리길라잡이 1단원 · 개념 정리', [
          '오늘 배운 점',
          '- v–t 그래프의 기울기는 가속도',
          '- 평균 속력은 전체 거리 ÷ 전체 시간',
          '헷갈린 것',
          '- 평균 속력과 순간 속력의 차이',
          '   → 다음 시간에 질문하기'
        ], 3)
      },
      didim: {
        p1: notePhoto('디딤물리 1단원 · 개념 확인', [
          '1. 등속도 운동: 속도가 일정한 운동',
          '2. v–t 그래프 → 시간축과 나란한 직선',
          '3. 평균 속력 = (5 + 7) ÷ 4 = 3 m/s',
          '4. 속력 = 20 ÷ 4 = 5 m/s'
        ], 1),
        p2: notePhoto('디딤물리 1단원 · 개념 확인', [
          '문제 1) 20 ÷ 4 = 5 m/s',
          '문제 2) (5 + 7) ÷ 4 = 3 m/s',
          '문제 3) 그래프의 기울기 = 가속도',
          '확인 완료!'
        ], 2)
      },
      elite: {
        p1: notePhoto('엘리트물리학 1단원 · 핵심 정리', [
          '1. 속도 변화량 = 나중 속도 − 처음 속도',
          '2. v–t 그래프의 기울기 = 가속도',
          '3. 12 m/s ÷ 4 s = 3 m/s²',
          '4. 평균 속력 = 150 ÷ 10 = 15 m/s'
        ], 1),
        p2: notePhoto('엘리트물리학 1단원 · 핵심 정리', [
          '문제 1) 150 ÷ 10 = 15 m/s',
          '문제 2) a = 12 ÷ 4 = 3 m/s²',
          '문제 3) 기울기 = 가속도',
          '   단위 확인: m/s²'
        ], 2),
        p3: notePhoto('엘리트물리학 1단원 · 핵심 정리', [
          '심화) 정지 거리와 속력의 관계',
          '- 속력이 2배면 정지 거리는 4배',
          '- 식: s = v² ÷ 2a',
          '   → 그래프로 그려서 확인하기'
        ], 3)
      },
      prime: {
        p1: notePhoto('프라임물화 1단원 · 개념 노트', [
          '1. 원자: 물질을 이루는 기본 입자',
          '2. 분자: 원자가 결합한 입자',
          '3. 화합물: 두 종류 이상 원소의 결합',
          '   예) 물 H₂O = 수소 2 + 산소 1',
          '4. 혼합물: 여러 물질이 섞인 것'
        ], 1),
        p2: notePhoto('프라임물화 1단원 · 개념 노트', [
          '문제 1) 물질을 이루는 기본 입자 → 원자',
          '문제 2) 화합물인 것 → 물',
          '문제 3) 물 분자의 수소 원자 수 → 2개',
          '개념 정리 끝!'
        ], 2)
      }
    };

    /* ---------- 숙제 제출 ---------- */
    const submissions = [];
    let sSeq = 0;
    function mkSub(assignmentId, studentId, photos, memo, submittedAt, onTime, grade) {
      const id = 'sub-' + (++sSeq);
      const files = photos.map(function (p, i) {
        return { id: id + '-f' + (i + 1), name: '사진' + (i + 1) + '.jpg', mime: 'image/jpeg', dataUrl: p };
      });
      submissions.push({
        id: id, assignmentId: assignmentId, studentId: studentId, memo: memo || '',
        status: grade ? 'graded' : 'submitted', submittedAt: submittedAt, onTime: onTime,
        marks: grade ? grade.marks.slice() : [],
        scoreSubmit: grade ? grade.submit : null,
        scoreCompletion: grade ? grade.comp : null,
        scoreAccuracy: grade ? grade.acc : null,
        comment: grade ? grade.comment : '',
        gradedAt: grade ? (grade.gradedAt || null) : null,
        files: files
      });
    }

    /* 물리길라잡이반 */
    mkSub('asg-g-1', 'stu-g-1', [P.guide.p1, P.guide.p2, P.guide.p3], '개념 정리 1~8쪽 다 풀었어요! 3번 풀이가 조금 헷갈려요.', ago(20), true,
      { marks: ['o', 'o', '/'], submit: 75, comp: 10, acc: 8, comment: '개념 정리 잘했어요! 3번 풀이 과정을 조금 더 자세히 써 주세요.', gradedAt: ago(18) });
    mkSub('asg-g-1', 'stu-g-2', [P.guide.p1, P.guide.p2, P.guide.p3], '전부 풀었습니다 :)', ago(22), true,
      { marks: ['o', 'o', 'o'], submit: 75, comp: 15, acc: 10, comment: '완벽해요. 글씨도 깔끔해서 보기 좋아요!', gradedAt: ago(18) });
    mkSub('asg-g-1', 'stu-g-3', [P.guide.p1, P.guide.p2], '', ago(5), true, null);
    mkSub('asg-g-1', 'stu-g-5', [P.guide.p1, P.guide.p2], '2번 문제 다시 풀었어요.', ago(19), true,
      { marks: ['o', '/'], submit: 75, comp: 8, acc: 6, comment: '다시 푼 흔적이 좋아요. 2번은 조건을 잘 표시해 보세요.', gradedAt: ago(17) });
    mkSub('asg-g-1', 'stu-g-6', [P.guide.p1], '늦어서 죄송해요 ㅠㅠ', ago(2), true, null);
    mkSub('asg-g-1', 'stu-g-8', [P.guide.p1, P.guide.p2, P.guide.p3], '오답 노트에 정리해 뒀어요.', ago(23), true,
      { marks: ['o', 'o', 'o'], submit: 75, comp: 15, acc: 8, comment: '꼼꼼하게 정리했네요! 굿', gradedAt: ago(18) });
    mkSub('asg-g-2', 'stu-g-2', [P.guide.p2, P.guide.p3], '미리 풀어 봤어요!', ago(3), true, null);

    /* 디딤물리반 */
    mkSub('asg-d-1', 'stu-d-1', [P.didim.p1, P.didim.p2], '깔끔하게 정리했어요.', ago(16), true,
      { marks: ['o', 'o'], submit: 75, comp: 15, acc: 10, comment: '깔끔해요!', gradedAt: ago(12) });
    mkSub('asg-d-1', 'stu-d-2', [P.didim.p1], '', ago(4), true, null);
    mkSub('asg-d-1', 'stu-d-3', [P.didim.p1, P.didim.p2], '2번 헷갈려요.', ago(18), true,
      { marks: ['o', '/'], submit: 75, comp: 8, acc: 7, comment: '1쪽 다시 확인해 보세요.', gradedAt: ago(12) });

    /* 엘리트물리학반 */
    mkSub('asg-e-1', 'stu-e-1', [P.elite.p1, P.elite.p2, P.elite.p3], '핵심만 골라 정리했습니다.', ago(15), true,
      { marks: ['o', 'o', '/'], submit: 75, comp: 10, acc: 10, comment: '핵심을 잘 골랐어요. 3쪽 계산을 다시 봐요.', gradedAt: ago(11) });
    mkSub('asg-e-1', 'stu-e-2', [P.elite.p1, P.elite.p2], '', ago(6), true, null);

    /* 프라임물화반 */
    mkSub('asg-p-1', 'stu-p-1', [P.prime.p1, P.prime.p2], '개념 노트 정리!', ago(12), true,
      { marks: ['o', 'o'], submit: 75, comp: 15, acc: 10, comment: '개념을 정확히 이해했어요.', gradedAt: ago(9) });
    mkSub('asg-p-1', 'stu-p-2', [P.prime.p1], '', ago(3), true, null);
    mkSub('asg-p-1', 'stu-p-3', [P.prime.p1, P.prime.p2], '물 분자 다시 확인했어요.', ago(14), true,
      { marks: ['/', 'o'], submit: 75, comp: 8, acc: 3, comment: '1쪽 원자·분자 정의를 다시 확인해 보세요.', gradedAt: ago(9) });

    /* ---------- 온라인 시험 ---------- */
    const exams = [
      { id: 'ex-g', classId: 'cls-guide', title: '물리길라잡이 1단원 온라인 시험', description: '1단원 속력·가속도 확인 · 5문항 · g = 10 m/s² 기준', durationMin: 15, dueAt: at(5, 22, 0), createdAt: ago(30), isPublished: true,
        paperUrl: examPaper('물리길라잡이 1단원 온라인 시험지', [
          '1. 10초 동안 200 m 이동한 자동차의 평균 속력은?',
          '2. 4 m/s에서 10 m/s가 될 때 평균 속력은?',
          '3. 4 m/s에서 가속도 2 m/s²로 3초 뒤 속도는?',
          '4. 5초 동안 20 m/s가 된 물체의 가속도는?',
          '5. 3초 동안 15 m/s가 된 물체의 가속도는?',
          '※ 단답형은 숫자만 · g = 10 m/s² 기준'
        ], 1), paperName: '물리길라잡이 1단원 시험지.png', paperKind: 'image',
        extraMaterials: [
          { name: '1단원 추가 문제 (정답 포함).pdf', path: 'demo/cls-guide/ex-g/u1-extra.pdf', size: 528143, uploadedAt: ago(20), url: './materials/guide-u1-sample-note.pdf' }
        ] },
      { id: 'ex-d', classId: 'cls-didim', title: '디딤물리 1단원 온라인 시험', description: '1단원 등속도 운동 확인 · 3문항 · g = 10 m/s² 기준', durationMin: 12, dueAt: at(6, 22, 0), createdAt: ago(28), isPublished: true, paperUrl: '', paperName: '', paperKind: '' },
      { id: 'ex-e', classId: 'cls-elite', title: '엘리트물리학 1단원 온라인 시험', description: '1단원 속도·가속도 확인 · 3문항 · g = 10 m/s² 기준', durationMin: 15, dueAt: at(7, 22, 0), createdAt: ago(28), isPublished: true, paperUrl: '', paperName: '', paperKind: '' },
      { id: 'ex-p', classId: 'cls-prime', title: '프라임물화 1단원 온라인 시험', description: '1단원 원자·원소·분자·물질 확인 · 3문항', durationMin: 12, dueAt: at(5, 22, 0), createdAt: ago(26), isPublished: true, paperUrl: '', paperName: '', paperKind: '' }
    ];

    const questions = [
      /* 물리길라잡이 1단원 — 5문항 샘플 */
      { id: 'q-g-1', examId: 'ex-g', order: 1, kind: 'mc', prompt: '자동차가 직선 도로를 따라 10초 동안 200 m를 이동했다. 이 자동차의 평균 속력은?', options: ['10 m/s', '15 m/s', '20 m/s', '25 m/s'], answer: 2, explanation: '평균 속력 = [[200|10]] = 20 m/s 이다.' },
      { id: 'q-g-2', examId: 'ex-g', order: 2, kind: 'mc', prompt: '등가속도 직선 운동에서 평균 속력은 [[(처음 속도)+(나중 속도)|2]] 로 구한다. 처음 속도가 4 m/s, 나중 속도가 10 m/s일 때 평균 속력은?', options: ['6 m/s', '7 m/s', '8 m/s', '14 m/s'], answer: 1, explanation: '[[4+10|2]] = [[14|2]] = 7 m/s 이다.' },
      { id: 'q-g-3', examId: 'ex-g', order: 3, kind: 'short', prompt: '처음 속도가 4 m/s인 물체가 일정한 가속도 2 m/s²로 3초 동안 운동했다. 3초 후 속도는 몇 m/s인가? (숫자만 입력)', options: [], answer: ['10'], explanation: 'v = v₀ + at = 4 + 2 × 3 = 10 m/s 이다.' },
      { id: 'q-g-4', examId: 'ex-g', order: 4, kind: 'mc', prompt: '정지해 있던 물체가 일직선 위에서 일정한 가속도로 운동하여 5초 후 속도가 20 m/s가 되었다. 이 물체의 가속도의 크기는?', options: ['2 m/s²', '4 m/s²', '10 m/s²', '100 m/s²'], answer: 1, explanation: '가속도 = [[20|5]] = 4 m/s² 이다.' },
      { id: 'q-g-5', examId: 'ex-g', order: 5, kind: 'short', prompt: '정지해 있던 물체가 3초 동안 일정한 가속도로 운동하여 15 m/s의 속도가 되었다. 가속도는 몇 m/s²인가? (숫자만 입력)', options: [], answer: ['5'], explanation: 'a = [[15|3]] = 5 m/s² 이다.' },

      /* 디딤물리 1단원 — 3문항 */
      { id: 'q-d-1', examId: 'ex-d', order: 1, kind: 'mc', prompt: '등속도 운동을 하는 물체의 속도–시간 그래프의 모양은?', options: ['가로축과 나란한 직선', '원점을 지나는 직선', '아래로 굽은 곡선', '위로 굽은 곡선'], answer: 0, explanation: '속도가 일정하므로 v–t 그래프는 시간축과 나란한 직선이다.' },
      { id: 'q-d-2', examId: 'ex-d', order: 2, kind: 'short', prompt: '물체가 4초 동안 20 m를 등속도 운동했다. 이 물체의 속력은 몇 m/s인가? (숫자만 입력)', options: [], answer: ['5'], explanation: '속력 = [[20|4]] = 5 m/s 이다.' },
      { id: 'q-d-3', examId: 'ex-d', order: 3, kind: 'mc', prompt: '어떤 물체가 처음 2초 동안 5 m, 다음 2초 동안 7 m를 이동했다. 전체 4초 동안의 평균 속력은?', options: ['2 m/s', '3 m/s', '4 m/s', '6 m/s'], answer: 1, explanation: '전체 거리 12 m를 4초 동안 이동 → [[5+7|4]] = 3 m/s 이다.' },

      /* 엘리트물리학 1단원 — 3문항 */
      { id: 'q-e-1', examId: 'ex-e', order: 1, kind: 'mc', prompt: '속도–시간 그래프에서 그래프의 기울기가 나타내는 물리량은?', options: ['이동 거리', '가속도', '평균 속력', '시간'], answer: 1, explanation: 'v–t 그래프의 기울기 = [[속도 변화량|걸린 시간]] = 가속도이다.' },
      { id: 'q-e-2', examId: 'ex-e', order: 2, kind: 'short', prompt: '정지해 있던 물체가 일정한 가속도로 운동하여 4초 후 12 m/s의 속도가 되었다. 가속도는 몇 m/s²인가? (숫자만 입력)', options: [], answer: ['3'], explanation: 'a = [[12|4]] = 3 m/s² 이다.' },
      { id: 'q-e-3', examId: 'ex-e', order: 3, kind: 'mc', prompt: '자동차가 직선 도로를 따라 10초 동안 150 m를 이동했다. 이 자동차의 평균 속력은?', options: ['10 m/s', '15 m/s', '20 m/s', '150 m/s'], answer: 1, explanation: '평균 속력 = [[150|10]] = 15 m/s 이다.' },

      /* 프라임물화 1단원 — 3문항 */
      { id: 'q-p-1', examId: 'ex-p', order: 1, kind: 'mc', prompt: '물질을 이루는 기본 입자는?', options: ['원자', '분자', '화합물', '혼합물'], answer: 0, explanation: '물질을 이루는 기본 입자는 원자이다.' },
      { id: 'q-p-2', examId: 'ex-p', order: 2, kind: 'mc', prompt: '다음 중 화합물에 해당하는 것은?', options: ['산소', '수소', '물', '구리'], answer: 2, explanation: '물(H₂O)은 수소와 산소 두 원소가 결합한 화합물이다.' },
      { id: 'q-p-3', examId: 'ex-p', order: 3, kind: 'short', prompt: '물 분자 1개는 수소 원자 몇 개와 산소 원자 1개로 이루어지는가? (숫자만 입력)', options: [], answer: ['2'], explanation: '물 분자 H₂O는 수소 원자 2개와 산소 원자 1개로 이루어진다.' }
    ];

    /* ---------- 시험 응시 (정답 여부·점수는 store.js가 자동 채점으로 계산) ---------- */
    const attempts = [];
    let aSeq = 0;
    function mkAtt(examId, studentId, answers, submittedAt, autoSubmitted) {
      const sub = new Date(submittedAt).getTime();
      attempts.push({
        id: 'att-' + (++aSeq), examId: examId, studentId: studentId, answers: answers,
        autoSubmitted: !!autoSubmitted, startedAt: new Date(sub - 7 * 60 * 1000).toISOString(), submittedAt: submittedAt
      });
    }
    /* 물리길라잡이 (정답: 2, 1, "10", 1, "5") */
    mkAtt('ex-g', 'stu-g-1', [2, 1, '10', 0, '5'], ago(10));      // 4/5
    mkAtt('ex-g', 'stu-g-2', [2, 1, '10', 1, '5'], ago(11));      // 5/5
    mkAtt('ex-g', 'stu-g-3', [0, 3, '4', 2, '5'], ago(8));        // 1/5 → 집중 보완
    mkAtt('ex-g', 'stu-g-5', [2, 1, '10', 0, ''], ago(9));        // 3/5
    mkAtt('ex-g', 'stu-g-6', [2, 3, '10', 0, '2'], ago(7));       // 2/5
    mkAtt('ex-g', 'stu-g-7', [2, 0, '6', 2, ''], ago(6));         // 1/5 → 집중 보완
    mkAtt('ex-g', 'stu-g-8', [2, 1, '10', 1, '0'], ago(11));      // 4/5

    /* 디딤물리 (정답: 0, "5", 1) */
    mkAtt('ex-d', 'stu-d-1', [0, '5', 1], ago(8));
    mkAtt('ex-d', 'stu-d-2', [0, '5', 0], ago(7));
    mkAtt('ex-d', 'stu-d-3', [1, '5', 1], ago(8));
    mkAtt('ex-d', 'stu-d-4', [1, '4', 0], ago(5));                // 0/3 → 집중 보완

    /* 엘리트물리학 (정답: 1, "3", 1) */
    mkAtt('ex-e', 'stu-e-1', [1, '3', 1], ago(6));
    mkAtt('ex-e', 'stu-e-2', [1, '4', 1], ago(5));
    mkAtt('ex-e', 'stu-e-4', [0, '3', 0], ago(4));

    /* 프라임물화 (정답: 0, 2, "2") */
    mkAtt('ex-p', 'stu-p-1', [0, 2, '2'], ago(5));
    mkAtt('ex-p', 'stu-p-2', [0, 1, '2'], ago(4));
    mkAtt('ex-p', 'stu-p-3', [1, 2, '3'], ago(5));

    /* ---------- 강의 · 자료 (유튜브 일부 공개 링크 + 단원 자료) ---------- */
    var cardsBase = 'https://hyeonju1014.github.io/cards/';
    var lessons = [
      { id: 'les-g-1', classId: 'cls-guide', unit: '1단원', title: '1-1. 속력과 평균 속력', youtubeUrl: 'https://youtu.be/SVz1mL1o158', publishAt: ago(70), description: '속력과 평균 속력의 뜻, 200 m ÷ 10 s 같은 기본 계산, v–t 그래프 읽는 법까지 정리해요.\n연습 클립(실제 일부 공개 YouTube): [261227_돌림힘 평형, 일과 에너지] (앞부분 연습 클립)', resources: [
        { title: '1단원 복습 정리 노트 (PDF)', url: './materials/guide-u1-sample-note.pdf', kind: 'pdf' },
        { title: '속력 계산 연습 문제 (PDF)', url: '', kind: 'pdf' }
      ] },
      { id: 'les-g-2', classId: 'cls-guide', unit: '1단원', title: '1-2. 가속도와 등가속도 운동', youtubeUrl: '', publishAt: ago(18), description: '가속도의 뜻과 v = v₀ + at 공식, g = 10 m/s² 기준 예제 풀이.', resources: [
        { title: '1단원 복습 정리 노트 (PDF)', url: '', kind: 'pdf' },
        { title: '1단원 복습카드 (웹)', url: cardsBase + 'guide-1.html', kind: 'link' }
      ] },
      { id: 'les-g-3', classId: 'cls-guide', unit: '2단원', title: '2-1. 여러 가지 힘 (힘의 합성)', youtubeUrl: '', publishAt: at(2, 18, 0), description: '2단원 첫 강의는 다음 공개일에 열려요.', resources: [] },

      { id: 'les-d-1', classId: 'cls-didim', unit: '1단원', title: '1-1. 등속도 운동과 속력', youtubeUrl: '', publishAt: ago(60), description: '등속도 운동의 뜻과 속도–시간 그래프 모양을 알아봐요.', resources: [
        { title: '1단원 개념 학습지 (PDF)', url: '', kind: 'pdf' },
        { title: '1단원 복습카드 (웹)', url: cardsBase + 'didim-1.html', kind: 'link' }
      ] },
      { id: 'les-d-2', classId: 'cls-didim', unit: '1단원', title: '1-2. 평균 속력 구하기', youtubeUrl: '', publishAt: ago(12), description: '전체 거리 ÷ 전체 시간으로 평균 속력을 구하는 연습.', resources: [
        { title: '평균 속력 연습 문제 (PDF)', url: '', kind: 'pdf' }
      ] },

      { id: 'les-e-1', classId: 'cls-elite', unit: '1단원', title: '1-1. 속도 변화와 가속도', youtubeUrl: '', publishAt: ago(50), description: '속도 변화량과 가속도의 정의를 정리해요.', resources: [
        { title: '1단원 핵심 정리 노트 (PDF)', url: '', kind: 'pdf' },
        { title: '1단원 복습카드 (웹)', url: cardsBase + 'elite-1.html', kind: 'link' }
      ] },
      { id: 'les-e-2', classId: 'cls-elite', unit: '1단원', title: '1-2. v–t 그래프와 기울기', youtubeUrl: '', publishAt: ago(10), description: 'v–t 그래프의 기울기가 가속도인 이유와 그래프 해석.', resources: [
        { title: '그래프 해석 워크시트 (PDF)', url: '', kind: 'pdf' }
      ] },

      { id: 'les-p-1', classId: 'cls-prime', unit: '1단원', title: '1-1. 원자·원소·분자·물질', youtubeUrl: '', publishAt: ago(48), description: '물질을 이루는 기본 입자부터 분자·화합물까지 정리해요.', resources: [
        { title: '1단원 개념 노트 (PDF)', url: '', kind: 'pdf' },
        { title: '1단원 복습카드 (웹)', url: cardsBase + 'prime-1.html', kind: 'link' }
      ] },
      { id: 'les-p-2', classId: 'cls-prime', unit: '1단원', title: '1-2. 화합물과 혼합물 구분하기', youtubeUrl: '', publishAt: ago(8), description: '화합물과 혼합물을 예시로 구분해 봐요.', resources: [
        { title: '화합물·혼합물 확인 문제 (PDF)', url: '', kind: 'pdf' }
      ] },
      { id: 'les-p-3', classId: 'cls-prime', unit: '2단원', title: '2-1. 물질의 상태 변화', youtubeUrl: '', publishAt: at(3, 10, 0), description: '2단원 첫 강의는 공개일에 열려요.', resources: [] }
    ];

    /* ---------- v3.9: 강좌 추가자료 · 시험대비 자료함 (샘플) ---------- */
    var classMaterials = [
      { id: 'cm-g-extra-1', classId: 'cls-guide', kind: 'extra', unit: '1단원', name: '물리길라잡이 1단원 핵심요약연습 (카드형).pdf', path: 'demo/cls-guide/extra/u1-card.pdf', size: 518218, sortOrder: 1, uploadedAt: ago(22), url: './materials/guide-u1-sample-note.pdf' },
      { id: 'cm-g-prep-1', classId: 'cls-guide', kind: 'prep', unit: '1단원', name: '물리길라잡이 1단원 성취도평가 시험대비자료.pdf', path: 'demo/cls-guide/prep/u1-prep.pdf', size: 446503, sortOrder: 1, uploadedAt: ago(21), url: './materials/guide-u1-sample-note.pdf' }
    ];

    /* ---------- v3.11: 문자 발송 내역 (sms_logs) — 데모 샘플 4건 (가짜 번호 · 실제 발송 0건) ---------- */
    var mdow = function (dt) { return (dt.getMonth() + 1) + '/' + dt.getDate() + '(' + ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()] + ')'; };
    var smsLogs = [
      { id: 'sml-g-1', classId: 'cls-guide', studentId: 'stu-g-1', studentName: '김민준', recipientPhone: '010-****-0001',
        category: 'attendance', msgType: 'SMS', costWon: 18,
        message: '[노현주 선생님의 물리길라잡이] 안녕하세요, ' + mdow(new Date(t.getTime() - 2 * 3600 * 1000)) + ' 수업에 김민준 학생이 정상 등원했습니다.',
        status: 'sent', providerMsgId: 'demo-grp-1001', sentBy: 'teacher', createdAt: ago(2) },
      { id: 'sml-g-2', classId: 'cls-guide', studentId: 'stu-g-3', studentName: '박도윤', recipientPhone: '010-****-0003',
        category: 'homework', msgType: 'LMS', costWon: 45,
        message: "[노현주 선생님의 물리길라잡이] 안녕하세요, 어머님~^^\n도윤이 '1단원 개념 정리 1~8쪽'를 온라인으로 잘 제출했습니다. ^^\n• 채점: O / 오답: 오답 없음 / 풀이과정: O\n• 문제량: 80% 미만\n꼼꼼하게 챙겨 주셔서 감사합니다 :)",
        status: 'sent', providerMsgId: 'demo-grp-1002', sentBy: 'teacher', createdAt: ago(6) },
      { id: 'sml-g-3', classId: 'cls-guide', studentId: 'stu-g-2', studentName: '이서연', recipientPhone: '010-****-0002',
        category: 'exam', msgType: 'LMS', costWon: 45,
        message: "[노현주 선생님의 물리길라잡이] 안녕하세요, 이서연 학생의 '물리길라잡이 1단원 온라인 시험' 응시가 완료됐습니다. 오답 확인 부탁드리며, 추가 자료가 필요하시면 사이트 [시험] 탭에 첨부해 두었으니 편하게 받아 가시면 됩니다. 궁금한 점은 언제든 이 번호로 질문해 주세요!",
        status: 'sent', providerMsgId: 'demo-grp-1003', sentBy: 'teacher', createdAt: ago(12) },
      { id: 'sml-g-4', classId: 'cls-guide', studentId: 'stu-g-4', studentName: '최지우', recipientPhone: '010-****-0004',
        category: 'report', msgType: 'LMS', costWon: 0,
        message: "[노현주 선생님의 물리길라잡이] 안녕하세요, 최지우 어머님. 이번 주 숙제·시험 현황을 알려드립니다.\n· 숙제: 1단원 개념 정리 1~8쪽 제출 완료 (O)\n· 시험: 물리길라잡이 1단원 온라인 시험 응시 완료 (O)\n궁금한 점은 언제든 이 번호로 질문해 주세요!",
        status: 'failed', providerMsgId: 'demo-grp-1004', sentBy: 'teacher', createdAt: ago(20) }
    ];

    return {
      version: 10,
      seededAt: new Date(t.getTime()).toISOString(),
      classes: classes,
      students: students,
      assignments: assignments,
      submissions: submissions,
      exams: exams,
      questions: questions,
      attempts: attempts,
      lessons: lessons,
      classMaterials: classMaterials,  /* v3.9: 강좌 추가자료(kind='extra') · 시험대비 자료함(kind='prep') */
      smsLogs: smsLogs,  /* v3.11: 문자 발송 내역 */
      lessonProgress: [],  /* v2.6: 강의 시청 진도 (학생이 재생·완료하면 여기에 쌓임) */
      examSessions: []     /* v3.0: 진행 중인 시험 응시 세션 — 시작 시각·답안 초안 (제출하면 지워짐) */
    };
  }

  return { makeSeed: makeSeed, notePhoto: notePhoto, examPaper: examPaper };
})();
