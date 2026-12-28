-- 0016_app_settings_points_leaderboard_toggle.sql
-- ตารางตั้งค่าระบบแบบ key/value ง่าย ๆ — เริ่มจากใช้คุมเปิด/ปิดบอร์ด "คะแนนรวม
-- กีฬาสะสม" ในหน้าสรุปผลจบรายการ (ครูขอให้แอดมินปิด/เปิดได้เอง เช่น อยากเก็บ
-- เป็นความลับจนถึงพิธีปิด) ออกแบบเป็น key/value เผื่อมีสวิตช์อื่นในอนาคต
create table if not exists app_settings (
  key text primary key,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references user_profiles(id)
);

alter table app_settings enable row level security;

-- ทุกคนที่ล็อกอินแล้วอ่านค่าได้ (หน้าสรุปผลต้องเช็คว่าจะโชว์บอร์ดไหม)
create policy app_settings_select_all on app_settings
  for select
  using (true);

-- แก้ไขได้เฉพาะ admin/teacher (เหมือน registration_windows)
create policy app_settings_update_admin_or_teacher on app_settings
  for update
  using (auth_role() = any (array['admin'::user_role, 'teacher'::user_role]))
  with check (auth_role() = any (array['admin'::user_role, 'teacher'::user_role]));

create policy app_settings_insert_admin_or_teacher on app_settings
  for insert
  with check (auth_role() = any (array['admin'::user_role, 'teacher'::user_role]));

insert into app_settings (key, enabled) values ('points_leaderboard', true)
  on conflict (key) do nothing;
