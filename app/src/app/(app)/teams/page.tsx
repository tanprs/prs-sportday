import { createClient } from "@/lib/supabase/server";
import { HOUSE_LABELS_TH, getCurrentProfile } from "@/lib/auth";
import { GENDER_TYPE_LABELS_TH, SPORT_CATEGORY_LABELS_TH } from "@/lib/labels";
import { TeamRegistration } from "@/components/TeamRegistration";
import { TeamsViewTabs } from "@/components/TeamsViewTabs";
import { SportRegistrationSummary } from "@/components/SportRegistrationSummary";

const STATUS_LABELS_TH: Record<string, string> = {
  draft: "ฉบับร่าง",
  submitted: "ส่งแล้ว รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ถูกตีกลับ",
  locked: "ปิดรายชื่อ",
};

const CAN_REGISTER_ROLES = ["admin", "teacher", "house_teacher", "sport_captain", "house_captain"];

const CATEGORY_ORDER = ["team_sport", "individual", "esport"];

export default async function TeamsPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();

  const { data: teams } = await supabase
    .from("teams")
    .select("id, team_name, house_color, status, sport_id")
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: sports } = await supabase
    .from("sport_types")
    .select("id, name, category, grade_group, gender_type, team_size, sub_grade_quota, is_active, sort_order");

  const sportName = new Map((sports ?? []).map((s) => [s.id, s.name]));
  // gender_type ของแต่ละกีฬา ใช้โชว์คอลัมน์ "ประเภท" ในตาราง เพราะชื่อกีฬา
  // ซ้ำกันได้ระหว่างชาย/หญิง (ดูคอมเมนต์ GENDER_TYPE_LABELS_TH ใน lib/labels.ts)
  const sportGender = new Map((sports ?? []).map((s) => [s.id, s.gender_type]));

  // ส่งรายชื่อกีฬาที่ active (เรียงตาม sort_order) ลงไปให้ TeamRegistration ใช้ได้
  // ตั้งแต่ render แรก — ไม่ต้องให้ client component ไป fetch เองตอน mount
  const initialSports = (sports ?? [])
    .filter((s) => s.is_active)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      grade_group: s.grade_group,
      gender_type: s.gender_type,
      team_size: s.team_size,
      sub_grade_quota: s.sub_grade_quota as Record<string, number> | null,
    }));

  // ── สรุปตามชนิดกีฬา: สีไหนลงทะเบียนกีฬาอะไรไปแล้วบ้าง + ใครลงบ้าง ──
  // ดึง id/house_color/sport_id/status ของ "ทุก" ทีม (ไม่จำกัด 50 แถวแบบ
  // รายการล่าสุดด้านบน) — เก็บ team id ไว้ด้วยเพื่อให้กดดูรายชื่อนักกีฬา
  // (team_members) ต่อได้จากฝั่ง client โดยไม่ต้อง fetch ทีมทั้งหมดซ้ำ
  const { data: allTeamRows } = await supabase
    .from("teams")
    .select("id, house_color, status, sport_id");

  // ระบบสร้างแถว teams สถานะ draft ไว้ล่วงหน้า 1 แถวต่อสี/ชนิดกีฬาเป็น
  // scaffold ให้หัวหน้าทีมมากรอกทีหลัง — หลายแถวยังไม่มีใครแตะเลย (0 สมาชิก)
  // ถ้านับรวมแถวพวกนี้เป็น "ลงทะเบียนแล้ว" หน้าสรุปจะขึ้น ✓ ทั้งที่กดดูแล้ว
  // ไม่มีรายชื่อใครเลย (ตามที่ครูแจ้ง) จึงต้องกรองทีมที่ยังไม่มีสมาชิกออกก่อน
  const { data: memberTeamIdRows } = await supabase.from("team_members").select("team_id");
  const teamIdsWithMembers = new Set((memberTeamIdRows ?? []).map((r) => r.team_id));

  // จัดกลุ่มเป็น sport_id -> house_color -> { count, status, teamIds }
  // ใช้ plain object แทน Map/Set เพราะต้องส่งเป็น prop ข้าม server/client
  // boundary ไปให้ SportRegistrationSummary (client component)
  type CellData = { count: number; status: string; teamIds: string[] };
  const bySport: Record<string, Record<string, CellData>> = {};
  const statusesBySport: Record<string, Record<string, Set<string>>> = {};
  for (const row of allTeamRows ?? []) {
    if (!row.house_color) continue;
    if (!teamIdsWithMembers.has(row.id)) continue; // ทีมยังไม่มีสมาชิก — ไม่นับว่า "ลงทะเบียนแล้ว"
    bySport[row.sport_id] ??= {};
    statusesBySport[row.sport_id] ??= {};
    bySport[row.sport_id][row.house_color] ??= { count: 0, status: "draft", teamIds: [] };
    statusesBySport[row.sport_id][row.house_color] ??= new Set();
    const cell = bySport[row.sport_id][row.house_color];
    cell.count += 1;
    cell.teamIds.push(row.id);
    if (row.status) statusesBySport[row.sport_id][row.house_color].add(row.status);
  }
  // สถานะเด่นสุดต่อช่อง — เขียว = มีทีมอนุมัติแล้วอย่างน้อย 1, เหลือง = ส่งแล้ว
  // รออนุมัติ, เทา = ยังเป็นฉบับร่างทั้งหมด, แดง = ตีกลับหมดทุกทีม
  for (const sportId of Object.keys(bySport)) {
    for (const houseColor of Object.keys(bySport[sportId])) {
      const statuses = statusesBySport[sportId][houseColor];
      const cell = bySport[sportId][houseColor];
      if (statuses.has("approved") || statuses.has("locked")) cell.status = "approved";
      else if (statuses.has("submitted")) cell.status = "submitted";
      else if (statuses.has("draft")) cell.status = "draft";
      else cell.status = "rejected";
    }
  }

  type SportRow = NonNullable<typeof sports>[number];
  const sportsByCategory = new Map<string, SportRow[]>();
  for (const s of (sports ?? []).slice().sort((a, b) => {
    if ((a.sort_order ?? 0) !== (b.sort_order ?? 0)) return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    if (a.grade_group !== b.grade_group) return a.grade_group.localeCompare(b.grade_group);
    return (a.gender_type ?? "").localeCompare(b.gender_type ?? "");
  })) {
    if (!sportsByCategory.has(s.category)) sportsByCategory.set(s.category, []);
    sportsByCategory.get(s.category)!.push(s);
  }

  const summaryCategories = CATEGORY_ORDER.filter((cat) => sportsByCategory.has(cat)).map((cat) => ({
    category: cat,
    categoryLabel: SPORT_CATEGORY_LABELS_TH[cat] ?? cat,
    sports: (sportsByCategory.get(cat) ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      grade_group: s.grade_group,
      gender_type: s.gender_type,
    })),
  }));

  const listView = (
    <>
      {/* ── Mobile card view ── */}
      <div className="sm:hidden space-y-2">
        {teams && teams.length > 0 ? (
          teams.map((team) => {
            const gender = sportGender.get(team.sport_id);
            const genderLabel = gender ? GENDER_TYPE_LABELS_TH[gender] ?? gender : null;
            const statusLabel = team.status ? STATUS_LABELS_TH[team.status] : "-";
            const statusColor: Record<string, string> = {
              draft: "bg-slate-100 text-slate-500",
              submitted: "bg-amber-100 text-amber-700",
              approved: "bg-green-100 text-green-700",
              rejected: "bg-red-100 text-red-700",
              locked: "bg-blue-100 text-blue-700",
            };
            const houseColor: Record<string, string> = {
              red: "bg-red-100 text-red-700",
              blue: "bg-blue-100 text-blue-700",
              green: "bg-green-100 text-green-700",
              yellow: "bg-yellow-100 text-yellow-700",
            };
            return (
              <div key={team.id} className="rounded-xl border border-slate-200 bg-white px-4 py-3 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900 text-sm leading-snug">
                      {sportName.get(team.sport_id) ?? "-"}
                      {genderLabel && (
                        <span className="ml-1 text-slate-400 font-normal">({genderLabel})</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{team.team_name ?? "ไม่มีชื่อทีม"}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor[team.status ?? ""] ?? "bg-slate-100 text-slate-500"}`}>
                    {statusLabel}
                  </span>
                </div>
                {team.house_color && (
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${houseColor[team.house_color] ?? "bg-slate-100 text-slate-500"}`}>
                    {HOUSE_LABELS_TH[team.house_color] ?? team.house_color}
                  </span>
                )}
              </div>
            );
          })
        ) : (
          <p className="text-center text-sm text-slate-400 py-8">ยังไม่มีทีมในระบบ</p>
        )}
      </div>

      {/* ── Desktop table ── */}
      <div className="hidden sm:block overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-2">ชนิดกีฬา</th>
              <th className="px-4 py-2">ประเภท</th>
              <th className="px-4 py-2">สี</th>
              <th className="px-4 py-2">ชื่อทีม</th>
              <th className="px-4 py-2">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {teams && teams.length > 0 ? (
              teams.map((team) => (
                <tr key={team.id} className="border-t border-slate-100">
                  <td className="px-4 py-2">
                    {sportName.get(team.sport_id) ?? "-"}
                  </td>
                  <td className="px-4 py-2">
                    {(() => {
                      const g = sportGender.get(team.sport_id);
                      return g ? GENDER_TYPE_LABELS_TH[g] ?? g : "-";
                    })()}
                  </td>
                  <td className="px-4 py-2">
                    {team.house_color
                      ? HOUSE_LABELS_TH[team.house_color] ?? team.house_color
                      : "-"}
                  </td>
                  <td className="px-4 py-2">{team.team_name ?? "-"}</td>
                  <td className="px-4 py-2">
                    {team.status ? STATUS_LABELS_TH[team.status] : "-"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  ยังไม่มีทีมในระบบ
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );

  const summaryView = (
    <SportRegistrationSummary
      categories={summaryCategories}
      cells={bySport}
      viewerRole={profile?.role ?? ""}
      viewerHouseColor={profile?.house_color ?? null}
    />
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          ทีม / การลงทะเบียน
        </h1>
        <p className="text-sm text-slate-500">
          แสดงรายการทีมล่าสุด {!profile || !CAN_REGISTER_ROLES.includes(profile.role) ? "" : "— เลื่อนลงเพื่อลงทะเบียนทีมด้วยการสแกน QR"}
        </p>
      </div>

      {profile && CAN_REGISTER_ROLES.includes(profile.role) && (
        <TeamRegistration
          currentUserId={profile.id}
          role={profile.role}
          houseColor={profile.house_color}
          initialSports={initialSports}
        />
      )}

      <TeamsViewTabs listView={listView} summaryView={summaryView} />
    </div>
  );
}
