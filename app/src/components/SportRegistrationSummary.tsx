"use client";

// SportRegistrationSummary — ตารางสรุปว่าแต่ละสีลงทะเบียนกีฬาชนิดไหนไปแล้ว
// บ้าง (จัดกลุ่มตามหมวด: ทีม / บุคคล / อีสปอร์ต) กดที่ช่องที่มีทีมแล้วเพื่อ
// ดูรายชื่อนักกีฬาในทีมนั้น ๆ (fetch team_members + students เฉพาะตอนกด
// ไม่ fetch ล่วงหน้าทั้งหมด เพื่อลดจำนวน request ตอนโหลดหน้าแรก)

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { HOUSE_LABELS_TH, GENDER_TYPE_LABELS_TH } from "@/lib/labels";

const HOUSE_ORDER = ["red", "yellow", "green", "blue"];
const HOUSE_COLOR_HEX: Record<string, string> = {
  red: "#CC2222",
  yellow: "#E8A000",
  green: "#1A5C2A",
  blue: "#1A3A8F",
};

const STATUS_LABELS_TH: Record<string, string> = {
  draft: "ฉบับร่าง",
  submitted: "ส่งแล้ว รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ถูกตีกลับ",
  locked: "ปิดรายชื่อ",
};

const DOT_COLOR: Record<string, string> = {
  approved: "bg-emerald-500",
  submitted: "bg-amber-500",
  draft: "bg-slate-400",
  rejected: "bg-red-400",
};

type SportInfo = { id: string; name: string; grade_group: string; gender_type: string | null };
type CategoryGroup = { category: string; categoryLabel: string; sports: SportInfo[] };
type CellData = { count: number; status: string; teamIds: string[] };

type RosterTeam = {
  teamId: string;
  teamName: string | null;
  status: string;
  members: { id: string; full_name: string; grade_level: string | null; classroom: string | null }[];
};

// role ที่เห็นรายชื่อนักกีฬาได้ทุกสี — admin/teacher/referee ล้วนต้องดูแล
// หรือตัดสินข้ามสีเป็นงานปกติ ส่วน house_teacher/sport_captain/house_captain
// ดูได้เฉพาะรายชื่อของสีตัวเอง (ตัวเลข/สถานะในตารางยังเห็นครบทุกสีเหมือนเดิม
// — จำกัดแค่การกดดู "รายชื่อ" เท่านั้น)
const CAN_VIEW_ALL_ROSTERS_ROLES = ["admin", "teacher", "referee"];

export function SportRegistrationSummary({
  categories,
  cells,
  viewerRole,
  viewerHouseColor,
}: {
  categories: CategoryGroup[];
  cells: Record<string, Record<string, CellData>>;
  viewerRole: string;
  viewerHouseColor: string | null;
}) {
  const supabase = createClient();
  const canViewAllRosters = CAN_VIEW_ALL_ROSTERS_ROLES.includes(viewerRole);

  const [selected, setSelected] = useState<{ sportName: string; houseColor: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rosterTeams, setRosterTeams] = useState<RosterTeam[]>([]);

  async function openCell(sportName: string, houseColor: string, teamIds: string[]) {
    setSelected({ sportName, houseColor });
    setError(null);
    setRosterTeams([]);
    if (teamIds.length === 0) return;

    setLoading(true);
    const [{ data: teamRows }, { data: memberRows }] = await Promise.all([
      supabase.from("teams").select("id, team_name, status").in("id", teamIds),
      supabase
        .from("team_members")
        .select("id, team_id, students(id, full_name, grade_level, classroom)")
        .in("team_id", teamIds),
    ]);
    setLoading(false);

    if (!teamRows) {
      setError("โหลดรายชื่อนักกีฬาไม่สำเร็จ");
      return;
    }

    const membersByTeam = new Map<string, RosterTeam["members"]>();
    for (const m of memberRows ?? []) {
      const student = Array.isArray(m.students) ? m.students[0] : m.students;
      if (!student) continue;
      if (!membersByTeam.has(m.team_id)) membersByTeam.set(m.team_id, []);
      membersByTeam.get(m.team_id)!.push({
        id: student.id,
        full_name: student.full_name,
        grade_level: student.grade_level,
        classroom: student.classroom,
      });
    }

    setRosterTeams(
      teamRows.map((t) => ({
        teamId: t.id,
        teamName: t.team_name,
        status: t.status ?? "draft",
        members: membersByTeam.get(t.id) ?? [],
      }))
    );
  }

  return (
    <div className="space-y-5">
      {categories.map((group) => (
        <div key={group.category}>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">{group.categoryLabel}</h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-2">ชนิดกีฬา</th>
                  <th className="px-4 py-2">รุ่น/ประเภท</th>
                  {HOUSE_ORDER.map((hc) => (
                    <th key={hc} className="px-3 py-2 text-center">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: HOUSE_COLOR_HEX[hc] }} />
                        {HOUSE_LABELS_TH[hc]}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.sports.map((s) => {
                  const byHouse = cells[s.id];
                  const genderLabel = s.gender_type ? GENDER_TYPE_LABELS_TH[s.gender_type] ?? s.gender_type : null;
                  return (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className="px-4 py-2 text-slate-900">{s.name}</td>
                      <td className="px-4 py-2 text-slate-500">
                        {s.grade_group}
                        {genderLabel ? ` · ${genderLabel}` : ""}
                      </td>
                      {HOUSE_ORDER.map((hc) => {
                        const cell = byHouse?.[hc];
                        if (!cell) {
                          return (
                            <td key={hc} className="px-3 py-2 text-center text-slate-300">
                              -
                            </td>
                          );
                        }
                        const canViewThisRoster = canViewAllRosters || viewerHouseColor === hc;
                        return (
                          <td key={hc} className="px-3 py-2 text-center">
                            {canViewThisRoster ? (
                              <button
                                onClick={() => openCell(s.name, hc, cell.teamIds)}
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-slate-700 transition hover:bg-slate-100"
                                title="ดูรายชื่อนักกีฬา"
                              >
                                <span className={`h-2 w-2 rounded-full ${DOT_COLOR[cell.status] ?? "bg-slate-400"}`} />
                                {cell.count > 1 ? `×${cell.count}` : "✓"}
                              </button>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-slate-700"
                                title="ดูรายชื่อได้เฉพาะสีของคุณ"
                              >
                                <span className={`h-2 w-2 rounded-full ${DOT_COLOR[cell.status] ?? "bg-slate-400"}`} />
                                {cell.count > 1 ? `×${cell.count}` : "✓"}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-400">
        ● เขียว = มีทีมอนุมัติแล้ว · ● เหลือง = ส่งแล้วรออนุมัติ · ● เทา = ยังเป็นฉบับร่าง · ● แดง = ถูกตีกลับทั้งหมด
        {canViewAllRosters ? " — กดที่ช่องเพื่อดูรายชื่อนักกีฬา" : " — กดดูรายชื่อนักกีฬาได้เฉพาะสีของคุณ"}
      </p>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={(e) => e.target === e.currentTarget && setSelected(null)}
        >
          <div className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{selected.sportName}</h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: HOUSE_COLOR_HEX[selected.houseColor] }}
                  />
                  {HOUSE_LABELS_TH[selected.houseColor]}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-md px-2 py-1 text-sm text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ปิด
              </button>
            </div>

            {loading ? (
              <p className="py-6 text-center text-sm text-slate-400">กำลังโหลด...</p>
            ) : error ? (
              <p className="py-6 text-center text-sm text-red-600">{error}</p>
            ) : rosterTeams.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">ไม่พบรายชื่อนักกีฬา</p>
            ) : (
              <div className="space-y-4">
                {rosterTeams.map((team) => (
                  <div key={team.teamId}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">
                        {team.teamName ?? "(ไม่มีชื่อทีม)"}
                      </p>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {STATUS_LABELS_TH[team.status] ?? team.status}
                      </span>
                    </div>
                    {team.members.length === 0 ? (
                      <p className="text-xs text-slate-400">ยังไม่มีรายชื่อนักกีฬาในทีมนี้</p>
                    ) : (
                      <ul className="space-y-1">
                        {team.members.map((m) => (
                          <li key={m.id} className="flex items-center justify-between gap-2 text-sm text-slate-700">
                            <span>{m.full_name}</span>
                            <span className="text-xs text-slate-400">
                              {[m.grade_level, m.classroom].filter(Boolean).join("/")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
