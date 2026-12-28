import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { MatchesTable } from "@/components/MatchesTable";
import { GENDER_TYPE_LABELS_TH } from "@/lib/labels";

export default async function MatchesPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();

  const canEditAny = !!profile && ["admin", "teacher"].includes(profile.role);
  const isReferee = profile?.role === "referee";
  const assignedSports: string[] = profile?.assigned_sports ?? [];
  const showActions = canEditAny || isReferee;

  const { data: matches } = await supabase
    .from("matches")
    .select(
      "id, round, match_no, score_a, score_b, status, match_date, venue, notes, sport_id, team_a_id, team_b_id, team_a_checked_in, team_b_checked_in, esport_result, score_red, score_yellow, score_green, score_blue"
    )
    .order("match_date", { ascending: true })
    .limit(200);

  const { data: sports } = await supabase
    .from("sport_types")
    .select("id, name, grade_group, gender_type, category");
  const { data: teams } = await supabase
    .from("teams")
    .select("id, team_name, house_color, sport_id");

  // sport_id → full label (ฟุตซอล ม.1-2 (ชาย)) — เดิมไม่มีรุ่น/ระดับชั้น
  // (grade_group) ต่อท้าย ทำให้แยกไม่ออกว่าคู่ไหนของรุ่นไหนตอนมีหลายรุ่น
  // แข่งวันเดียวกัน (ครูแจ้งว่าดูสับสน)
  const sportLabel: Record<string, string> = {};
  // sport_id → name only (ฟุตซอล) — for filter grouping
  const sportName: Record<string, string> = {};
  // sport_id → true ถ้าเป็น e-sport — ครูสั่งว่าไม่ต้องมีระบบผูกทีม/สกอร์ 2 ฝั่ง
  // แบบกีฬาทั่วไป ให้มีแค่ "ช่องใส่ผล" ข้อความสั้น ๆ พอ
  const sportIsEsport: Record<string, boolean> = {};
  // sport_id → true ถ้าเป็นรายการ "รวม" (เช่น Valorant, Free Fire) ที่ทุกสีแข่ง
  // พร้อมกันไม่ใช่ตัวต่อตัว ต้องมีช่องคะแนนแยกรายสีแทน
  const sportIsCombined: Record<string, boolean> = {};
  for (const s of sports ?? []) {
    const gender = s.gender_type ? ` (${GENDER_TYPE_LABELS_TH[s.gender_type] ?? s.gender_type})` : "";
    sportLabel[s.id] = `${s.name} ${s.grade_group}${gender}`;
    sportName[s.id] = s.name;
    sportIsEsport[s.id] = s.category === "esport";
    sportIsCombined[s.id] = s.category === "esport" && s.grade_group === "รวม";
  }

  const teamLabel: Record<string, string> = {};
  // sport_id → รายชื่อทีมที่ลงทะเบียนไว้ของกีฬานั้น ใช้ให้แอดมิน/ครูเลือกแก้
  // คู่แข่งของแมตช์ที่ผูกทีมผิด/ไม่มีทีม (เช่น บางสีไม่ลงทะเบียนแข่ง ทำให้คู่
  // ชิงลิงก์ทีมผิดตอนสร้าง bracket อัตโนมัติ — ครูแจ้งปัญหานี้)
  const teamsBySport: Record<string, { id: string; team_name: string | null; house_color: string }[]> = {};
  for (const t of teams ?? []) {
    teamLabel[t.id] = t.team_name ?? t.house_color ?? "-";
    const arr = teamsBySport[t.sport_id] ?? [];
    arr.push({ id: t.id, team_name: t.team_name, house_color: t.house_color });
    teamsBySport[t.sport_id] = arr;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          ตารางแข่ง / ผลการแข่ง
        </h1>
        {showActions && (
          <p className="mt-1 text-sm text-slate-500">
            {canEditAny
              ? "กดปุ่ม 'บันทึกผล' เพื่อบันทึกคะแนนและสถานะ"
              : "กดปุ่ม 'บันทึกผล' สำหรับกีฬาที่ได้รับมอบหมาย"}
          </p>
        )}
      </div>

      <MatchesTable
        matches={matches ?? []}
        sportLabel={sportLabel}
        sportName={sportName}
        sportIsEsport={sportIsEsport}
        sportIsCombined={sportIsCombined}
        teamLabel={teamLabel}
        teamsBySport={teamsBySport}
        canEditAny={canEditAny}
        showActions={showActions}
        assignedSports={assignedSports}
        isReferee={isReferee}
        currentUserId={profile?.id ?? null}
      />
    </div>
  );
}
