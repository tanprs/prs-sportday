-- 0015_esport_result_and_combined_scores.sql
-- E-sport (ม.ต้น/ม.ปลาย แบบไม่ผูกทีม) ต้องการแค่ "ช่องใส่ผล" ข้อความสั้น ๆ
-- ไม่ต้องมีกลไกทีม/สกอร์ 2 ฝั่งแบบกีฬาทั่วไป (ครูสั่งให้ข้ามระบบผูกทีมของ e-sport ไปเลย)
alter table matches add column if not exists esport_result text;

-- การแข่งแบบ "รวม" (grade_group = 'รวม' เช่น Valorant, Free Fire) ทุกสีแข่งพร้อมกัน
-- ไม่ใช่ตัวต่อตัว ต้องมีช่องคะแนนแยกรายสี แทนที่ score_a/score_b
alter table matches add column if not exists score_red integer;
alter table matches add column if not exists score_yellow integer;
alter table matches add column if not exists score_green integer;
alter table matches add column if not exists score_blue integer;
