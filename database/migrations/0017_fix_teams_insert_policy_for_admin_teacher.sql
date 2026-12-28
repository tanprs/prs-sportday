-- 0017_fix_teams_insert_policy_for_admin_teacher.sql
-- teams_insert เดิมบังคับ house_color = auth_house_color() แม้แต่ admin/teacher
-- ซึ่งบัญชี admin/teacher ไม่มี house_color ของตัวเอง (เป็น null) ทำให้ admin/
-- teacher สร้างทีมให้สีไหนไม่ได้เลยแม้แต่สีของตัวเอง (null = 'green' ไม่จริง
-- เสมอ) แก้ให้ admin/teacher สร้างทีมให้สีไหนก็ได้ ส่วน house_teacher/
-- sport_captain/house_captain ยังคงถูกจำกัดให้สร้างได้แค่สีตัวเองเหมือนเดิม
drop policy if exists teams_insert on teams;

create policy teams_insert on teams
  for insert
  with check (
    auth_role() = any (array['admin'::user_role, 'teacher'::user_role])
    or (
      house_color = auth_house_color()
      and (
        auth_role() = 'house_teacher'::user_role
        or (
          auth_role() = any (array['sport_captain'::user_role, 'house_captain'::user_role])
          and registration_is_open(house_color)
        )
      )
    )
  );
