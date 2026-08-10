-- ============================================================
-- 0012: house_score_deductions
--
-- ระบบหักคะแนนสี (ความประพฤติ/ระเบียบวินัย) — แยกจากคะแนนกีฬาที่นับจาก
-- matches.winner_id โดยสิ้นเชิง ไม่ผสมกันในตารางเดียว: /scoreboard
-- (public) ยังคงนับเฉพาะผลแข่งขันเหมือนเดิม ส่วนคะแนนหักตรงนี้ดู/หักได้
-- เฉพาะแอดมินและครูที่แอดมินให้สิทธิ์ผ่านคอลัมน์ can_manage_deductions
-- (ตั้งใจไม่ผูกกับ role ใด role หนึ่งเพราะสิทธิ์นี้เจาะจงเป็นรายคน — ตอน
-- นี้เจาะจงให้ครูภานุมาศ ดูใน UPDATE ท้ายไฟล์)
-- ============================================================

alter table user_profiles
  add column can_manage_deductions boolean not null default false;

comment on column user_profiles.can_manage_deductions is
  'สิทธิ์พิเศษ (นอกเหนือจาก role) ให้หัก/ดูคะแนนหักสีได้ — แอดมินมีสิทธิ์นี้เสมอโดยไม่ต้องตั้งค่า ใช้สำหรับมอบสิทธิ์ให้ครูเฉพาะคนที่รับผิดชอบงานนี้';

create table house_score_deductions (
  id           uuid primary key default gen_random_uuid(),
  house_color  text not null references houses(house_color),
  points       integer not null check (points > 0),
  reason       text not null,
  created_by   uuid references user_profiles(id),
  created_at   timestamptz not null default now()
);

comment on table house_score_deductions is
  'บันทึกการหักคะแนนสี (ความประพฤติ) แยกจากคะแนนกีฬา — points เก็บเป็นค่าบวกเสมอ (จำนวนที่หัก) ไม่ใช่ค่าติดลบ';

create index house_deductions_house_color_idx on house_score_deductions (house_color);
create index house_deductions_created_at_idx on house_score_deductions (created_at desc);

-- ------------------------------------------------------------
-- auth helper: อ่าน can_manage_deductions ของผู้ใช้ปัจจุบัน (security
-- definer เหมือน auth_role()/auth_house_color() เพื่อเลี่ยง recursive
-- policy กับ user_profiles ที่เปิด RLS)
-- ------------------------------------------------------------
create or replace function auth_can_manage_deductions()
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(can_manage_deductions, false) from user_profiles where id = auth.uid();
$$;

alter table house_score_deductions enable row level security;

create policy "deductions_select_authorized" on house_score_deductions
  for select to authenticated
  using (auth_role() = 'admin' or auth_can_manage_deductions());

create policy "deductions_insert_authorized" on house_score_deductions
  for insert to authenticated
  with check (auth_role() = 'admin' or auth_can_manage_deductions());

create policy "deductions_delete_authorized" on house_score_deductions
  for delete to authenticated
  using (auth_role() = 'admin' or auth_can_manage_deductions());

-- ไม่มี policy update โดยตั้งใจ — แก้ไขรายการ = ลบแล้วสร้างใหม่ (เหมือน
-- แพทเทิร์น student_login_invites) เพื่อให้ประวัติ created_at/created_by
-- ตรงกับความจริงเสมอ

-- ------------------------------------------------------------
-- มอบสิทธิ์ให้ครูภานุมาศ (คนที่แอดมินระบุ) — ถ้ามีคนอื่นต้องการสิทธิ์นี้
-- เพิ่มทีหลัง แอดมินตั้งค่าได้เองผ่านหน้า /admin/users
-- ------------------------------------------------------------
update user_profiles
  set can_manage_deductions = true
  where full_name = 'นายภานุมาศ  สังเกตุ';
