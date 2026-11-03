// 공개해도 되는 값만 둬요 (anon 키, VAPID 공개키). 비공개 키(service_role 등)는 .env 에만 — 여기 절대 금지.
// 이 파일은 커밋되고 Vercel에 그대로 배포돼요.
window.GYEOTAE_CONFIG = {
  SUPABASE_URL: "https://iopooykizpovoofzejbn.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvcG9veWtpenBvdm9vZnplamJuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM2NzM4NDEsImV4cCI6MjEwOTI0OTg0MX0.v15VbC3AU4TBtFfsvHQ4JXK_EDt7FRIs6bd-yHNOi9s",
  VAPID_PUBLIC_KEY: "BGLWjGrRb9b8HmInRADvBEUipWMJdW9NRr-aJP5KbzN3TpxObowMopvyAs_q74fRslGGjPE_-a3B_KG_2wreHCo",
};
