import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { HouseDeductionManager } from "@/components/HouseDeductionManager";
import { DeductionAccessManager } from "@/components/DeductionAccessManager";

export default async function DeductionsPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  // สิทธิ์เข้าหน้านี้: แอดมินเสมอ + คนที่ถูกตั้ง can_manage_deductions ไว้
  // (ตอนนี้คือครูภานุมาศ — ดู 0012_house_score_deductions.sql) ไม่ผูกกับ
  // role ใด role หนึ่งเพราะเป็นสิทธิ์เฉพาะราย ไม่ใช่ตามตำแหน่งงาน
  const authorized = profile.role === "admin" || profile.can_manage_deductions;
  if (!authorized) redirect("/dashboard");

  const supabase = await createClient();

  const { data: housesRaw } = await supabase
    .from("houses")
    .select("house_color, name_th, primary_hex");

  // เรียงตามลำดับสีมาตรฐานของระบบ (แดง/เหลือง/เขียว/น้ำเงิน) แทน
  // alphabetical order ของ .order() ให้ตรงกับหน้าอื่น ๆ เช่น
  // /admin/users
  const HOUSE_ORDER = ["red", "yellow", "green", "blue"];
  const houses = (housesRaw ?? []).slice().sort(
    (a, b) => HOUSE_ORDER.indexOf(a.house_color) - HOUSE_ORDER.indexOf(b.house_color)
  );

  const { data: deductionRows } = await supabase
    .from("house_score_deductions")
    .select("id, house_color, points, reason, created_at, created_by, type")
    .order("created_at", { ascending: false });

  // เติมชื่อผู้บันทึกแต่ละรายการ — ใช้ admin client เฉพาะจุดนี้เพื่ออ่าน
  // full_name ของผู้ใช้ท่านอื่น เพราะ RLS ปกติของ user_profiles จำกัดให้
  // role ที่ไม่ใช่ admin/teacher เห็นได้แค่แถวของตัวเอง (ครูภานุมาศ role
  // เป็น referee) หน้านี้ผ่านการเช็คสิทธิ์ authorized ด้านบนแล้วเท่านั้นถึง
  // จะมาถึงจุดนี้ได้ จึงปลอดภัยที่จะ resolve ชื่อผู้บันทึกให้ครบ
  const creatorIds = [...new Set((deductionRows ?? []).map((d) => d.created_by).filter(Boolean))] as string[];
  let creatorNameById = new Map<string, string>();
  if (creatorIds.length > 0) {
    const admin = createAdminClient();
    const { data: creators } = await admin
      .from("user_profiles")
      .select("id, full_name")
      .in("id", creatorIds);
    creatorNameById = new Map((creators ?? []).map((c) => [c.id, c.full_name]));
  }

  const deductions = (deductionRows ?? []).map((d) => ({
    ...d,
    creatorName: d.created_by ? creatorNameById.get(d.created_by) ?? null : null,
  }));

  // เฉพาะแอดมินเท่านั้นที่มอบ/ถอดสิทธิ์คนอื่นได้ (ตรงกับ RLS
  // profiles_update_admin ของ user_profiles) — ครูที่ได้รับสิทธิ์แล้วดู/หัก
  // คะแนนได้ตามปกติ แต่มอบสิทธิ์ต่อให้คนอื่นไม่ได้
  let deductionManagers: { id: string; full_name: string; role: string; can_manage_deductions: boolean }[] = [];
  if (profile.role === "admin") {
    const { data } = await supabase
      .from("user_profiles")
      .select("id, full_name, role, can_manage_deductions")
      .neq("role", "admin")
      .order("full_name");
    deductionManagers = data ?? [];
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">คะแนนสี (เพิ่ม/หัก)</h1>
        <p className="mt-1 text-sm text-slate-500">
          บันทึกการเพิ่ม/หักคะแนนความประพฤติและกิจกรรมพิเศษ — แยกต่างหากจากคะแนนกีฬาที่นับจากผลการแข่งขัน
          หน้านี้และคะแนนดูได้เฉพาะแอดมินและผู้ที่ได้รับสิทธิ์เท่านั้น
        </p>
      </div>

      {profile.role === "admin" && (
        <DeductionAccessManager users={deductionManagers} />
      )}

      <HouseDeductionManager
        houses={houses ?? []}
        deductions={deductions}
        currentUserId={profile.id}
      />
    </div>
  );
}
