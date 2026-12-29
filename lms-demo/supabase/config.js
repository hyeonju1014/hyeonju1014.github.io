/* ============================================================
   노현주 선생님 자료실 · 과제 & 시험 — Supabase 연결 설정
   ------------------------------------------------------------
   아래 SUPABASE_URL / SUPABASE_ANON_KEY 두 값을 채워 넣으면
   앱이 자동으로 Supabase 모드(실서버 저장)로 켜집니다.
   두 값을 비워 두면 데모 모드(이 브라우저 localStorage에만 저장)로 동작합니다.

   · SUPABASE_URL       : Supabase 대시보드 > Project Settings > API > Project URL
   · SUPABASE_ANON_KEY  : 같은 화면의 anon public key (공개되어도 되는 키 · RLS로 보호)
   · TEACHER_EMAIL      : 선생님 관리자 로그인에 쓸 Supabase Auth 계정 이메일
   ============================================================ */
window.HYEONJU_LMS_CONFIG = {
  SUPABASE_URL: "",      // 예: "https://abcdefghijklmnop.supabase.co"
  SUPABASE_ANON_KEY: "", // 예: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."
  TEACHER_EMAIL: "",     // 예: "teacher@example.com"
  BUCKET: "homework-photos"
};
