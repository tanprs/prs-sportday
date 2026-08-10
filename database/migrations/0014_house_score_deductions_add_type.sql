-- ============================================================
-- 0014: house_score_deductions gains a `type` column so the same
-- table/page can record both bonus (+) and deduction (-) house
-- score entries, not just deductions.
--
-- Tan asked: "นอกจากหักคะแนนสีแล้วเพิ่มให้มีการเพิ่มคะแนนสีด้วยใน
-- ระบบ แยกคะแนนเชิงบวกและเชิงลบ แล้วก็มีคะแนนรวม ในเมนูเดียวกัน"
-- — extend the existing deduction system to also support adding
-- points, in the same page/menu, with positive/negative shown
-- separately plus a net total.
--
-- Chose an additive `type` column over renaming the table or
-- adding a parallel table: RLS policies attach to the table by
-- OID (not name), and auth_can_manage_deductions() / the
-- DeductionAccessManager permission flag are unaffected either
-- way, so this is the lowest-churn option. `points` stays a
-- positive integer regardless of `type` — sign is derived from
-- `type` in the application layer, not stored as a signed value.
-- ============================================================

alter table house_score_deductions
  add column type text not null default 'deduction' check (type in ('bonus', 'deduction'));

comment on table house_score_deductions is
  'บันทึกการปรับคะแนนสี (เพิ่ม/หัก) แยกจากคะแนนกีฬา — points เก็บเป็นค่าบวกเสมอ (ขนาดคะแนน) ส่วน type บอกว่าเป็น bonus (บวกเข้า) หรือ deduction (หักออก)';

comment on column house_score_deductions.type is
  'bonus = เพิ่มคะแนน, deduction = หักคะแนน — points เป็นค่าบวกเสมอไม่ว่า type ไหน';
