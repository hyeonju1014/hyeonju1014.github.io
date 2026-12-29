/* ============================================================
   노현주 선생님 자료실 · 과제 & 시험 — Supabase 연결 설정
   ------------------------------------------------------------
   아래 SUPABASE_URL / SUPABASE_ANON_KEY 두 값을 채워 넣으면
   앱이 자동으로 Supabase 모드(실서버 저장)로 켜집니다.
   두 값을 비워 두면 데모 모드(이 브라우저 localStorage에만 저장)로 동작합니다.

   · SUPABASE_URL       : Supabase 대시보드 > Project Settings > API > Project URL
   · SUPABASE_ANON_KEY  : 공개용(브라우저에 넣어도 되는) API 키
                          — Project Settings > API Keys 의 publishable key
                            (sb_publishable_… / 예전 anon public key 도 동일하게 동작, RLS로 보호)
   · TEACHER_EMAIL      : 선생님 관리자 로그인에 쓸 Supabase Auth 계정 이메일
   ============================================================ */
window.HYEONJU_LMS_CONFIG = {
  SUPABASE_URL: "https://rxfliaoijnnsybyiajqg.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_1CVnkaCxzA2ui5AsjsJ-Ag_pmyOW-0f",
  TEACHER_EMAIL: "hyeunjue@hanmail.net",
  BUCKET: "homework-photos"
};
