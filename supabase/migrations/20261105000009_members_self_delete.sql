-- 곁에 1차 — 가족·돌봄 도우미는 '처음부터 다시 시작'에서 자기 구성원 행을 지울 수 있다 (사용자 승인 2026-11-05)
-- 주 간병인 행은 지울 수 없다(연결만 끊고 재연결로 복구). 기록(할 일·당번·확인 등)이 그 행을 참조하면
-- FK 때문에 삭제가 실패하고, 클라이언트는 그때 user_id 만 비우는 방식으로 되돌아간다.
create policy members_delete_self on members for delete to authenticated
  using (user_id = auth.uid() and role <> 'primary');
