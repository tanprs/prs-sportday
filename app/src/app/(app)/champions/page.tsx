import { createClient } from "@/lib/supabase/server";
import { HOUSE_LABELS_TH } from "@/lib/auth";
import { GENDER_TYPE_LABELS_TH, SPORT_CATEGORY_LABELS_TH } from "@/lib/labels";
import { ChampionsCategoryTabs } from "@/components/ChampionsCategoryTabs";

// สรุปผลจบรายการ — โชว์อันดับ 1-4 (หรือผล e-sport) เฉพาะชนิดกีฬาที่แข่งจบ
// รอบชิงแล้วเท่านั้น (ครูขอ "ทำหน้าสรุปผลการแข่งขัน ในแต่ละชนิดกีฬาที่ชิง
// เสร็จเรียบร้อยแล้ว") อัปเดตอัตโนมัติทุกครั้งที่มีคนบันทึกผลรอบชิงในหน้า
// ตารางแข่ง/ผลการแข่ง ไม่ต้องมาคีย์ซ้ำที่นี่

const CATEGORY_ORDER = ["team_sport", "individual", "esport"];

const HOUSE_HEX: Record<string, string> = {
  red: "#CC2222", yellow: "#E8A000", green: "#1A5C2A", blue: "#1A3A8F",
};

const MEDAL_EMOJI: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉", 4: "4️⃣" };

const HOUSE_ORDER = ["red", "yellow", "green", "blue"];

// คะแนนต่ออันดับ — ครูตั้นกำหนดเอง (อันดับ1=5, 2=3, 3=2, 4=1) ยังไม่มีเกณฑ์
// อย่างเป็นทางการในสูจิบัตร/คู่มือ ปรับตัวเลขตรงนี้ได้ถ้าครูเปลี่ยนใจทีหลัง
const POINTS_BY_PLACE: Record<number, number> = { 1: 5, 2: 3, 3: 2, 4: 1 };

// ระดับชั้น — ป.4/ป.5/ป.6 = ประถม, ที่เหลือ (ม.1-2...ม.5-6, ม.ต้น, ม.ปลาย,
// รวม) = มัธยม เพราะ e-sport ทั้งหมดเป็นระดับมัธยมเท่านั้น (ดูสูจิบัตรหน้า
// ประเภทกีฬา — ไม่มีชนิดกีฬาไหนที่นักเรียนประถมเล่น e-sport)
function levelOf(gradeGroup: string): "ประถม" | "มัธยม" {
  return gradeGroup.startsWith("ป.") ? "ประถม" : "มัธยม";
}

// ─── types ───────────────────────────────────────────────────────────────────

type SportRow = {
  id: string;
  name: string;
  grade_group: string;
  gender_type: string;
  category: string;
  sort_order: number | null;
};

type MatchRow = {
  id: string;
  sport_id: string;
  round: string;
  match_no: string | null;
  status: string | null;
  winner_id: string | null;
  team_a_id: string | null;
  team_b_id: string | null;
  esport_result: string | null;
  score_red: number | null;
  score_yellow: number | null;
  score_green: number | null;
  score_blue: number | null;
};

type TeamRow = { id: string; team_name: string | null; house_color: string };

type RankEntry = {
  place: number;
  houseColor: string | null;
  teamName: string | null;
  scoreLabel?: string;
};

type SportSummary =
  | { kind: "bracket" | "combined"; finished: boolean; entries: RankEntry[] }
  | { kind: "esport"; finished: boolean; resultText: string | null };

// ─── helpers ─────────────────────────────────────────────────────────────────

function sportLabel(s: SportRow): string {
  const gender = GENDER_TYPE_LABELS_TH[s.gender_type] ?? s.gender_type;
  return `${s.name} ${s.grade_group} (${gender})`;
}

function teamInfo(teamId: string | null, teamsById: Map<string, TeamRow>): { houseColor: string | null; teamName: string | null } {
  if (!teamId) return { houseColor: null, teamName: null };
  const t = teamsById.get(teamId);
  if (!t) return { houseColor: null, teamName: null };
  return { houseColor: t.house_color, teamName: t.team_name ?? HOUSE_LABELS_TH[t.house_color] ?? t.house_color };
}

function buildSummary(sport: SportRow, sportMatches: MatchRow[], teamsById: Map<string, TeamRow>): SportSummary {
  const isEsport = sport.category === "esport";
  const isCombined = isEsport && sport.grade_group === "รวม";
  const finals = sportMatches.filter((m) => m.round === "final");
  const qualifiers = sportMatches.filter((m) => m.round === "qualifier");

  // รายการ "รวม" (Valorant, Free Fire) — คะแนนแยกรายสี ไม่ใช่ตัวต่อตัว
  if (isCombined) {
    const row = finals[0];
    if (!row || row.status !== "completed") return { kind: "combined", finished: false, entries: [] };
    const scores: { color: string; score: number | null }[] = [
      { color: "red", score: row.score_red },
      { color: "yellow", score: row.score_yellow },
      { color: "green", score: row.score_green },
      { color: "blue", score: row.score_blue },
    ];
    const sorted = [...scores].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    const entries: RankEntry[] = sorted.map((s, i) => ({
      place: i + 1,
      houseColor: s.color,
      teamName: HOUSE_LABELS_TH[s.color] ?? s.color,
      scoreLabel: s.score !== null ? String(s.score) : "-",
    }));
    return { kind: "combined", finished: true, entries };
  }

  // e-sport ทั่วไป (ม.ต้น/ม.ปลาย แบบไม่ผูกทีม) — ข้อความผลอิสระ ไม่มีอันดับ
  if (isEsport) {
    const row = finals[0];
    if (!row || row.status !== "completed") return { kind: "esport", finished: false, resultText: null };
    return { kind: "esport", finished: true, resultText: row.esport_result };
  }

  // กีฬาทั่วไป — อันดับ 1/2 จากคู่ชิงชนะเลิศ, อันดับ 3/4 จากคู่ชิงที่ 3 (ถ้ามี
  // — บางรุ่นเช่น ป.4 ไม่มีคู่ชิงที่ 3 เพราะมีแค่ 3 สี)
  const gold = finals.find((m) => m.match_no === "ชิงชนะเลิศ");
  const bronze = finals.find((m) => m.match_no === "ชิงที่ 3");
  if (!gold || gold.status !== "completed" || !gold.winner_id) {
    return { kind: "bracket", finished: false, entries: [] };
  }

  const entries: RankEntry[] = [];
  const goldLoserId = gold.winner_id === gold.team_a_id ? gold.team_b_id : gold.team_a_id;
  const w1 = teamInfo(gold.winner_id, teamsById);
  entries.push({ place: 1, houseColor: w1.houseColor, teamName: w1.teamName });
  if (goldLoserId) {
    const l1 = teamInfo(goldLoserId, teamsById);
    entries.push({ place: 2, houseColor: l1.houseColor, teamName: l1.teamName });
  }
  if (bronze?.status === "completed" && bronze.winner_id) {
    const bronzeLoserId = bronze.winner_id === bronze.team_a_id ? bronze.team_b_id : bronze.team_a_id;
    const w3 = teamInfo(bronze.winner_id, teamsById);
    entries.push({ place: 3, houseColor: w3.houseColor, teamName: w3.teamName });
    if (bronzeLoserId) {
      const l3 = teamInfo(bronzeLoserId, teamsById);
      entries.push({ place: 4, houseColor: l3.houseColor, teamName: l3.teamName });
    }
  } else if (!bronze && qualifiers.length === 1 && qualifiers[0].status === "completed" && qualifiers[0].winner_id) {
    // รูปแบบ "บาย" (เช่น ป.4 ที่ไม่มีสีแดง เหลือแค่ 3 สี) — ไม่มีคู่ชิงที่ 3
    // จริงเพราะทีมที่แพ้รอบคัดเลือกได้อันดับ 3 ไปเลยตามสูจิบัตร ("อันดับ 3
    // คือ ... ไม่มีการแข่งขัน") ไม่มีอันดับ 4 เพราะมีแค่ 3 ทีมทั้งหมด
    const q = qualifiers[0];
    const qLoserId = q.winner_id === q.team_a_id ? q.team_b_id : q.team_a_id;
    if (qLoserId) {
      const l3 = teamInfo(qLoserId, teamsById);
      entries.push({ place: 3, houseColor: l3.houseColor, teamName: l3.teamName });
    }
  }
  return { kind: "bracket", finished: true, entries };
}

function renderCard(sport: SportRow, summary: SportSummary) {
  return (
    <div key={sport.id} className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-2 text-sm font-semibold text-slate-800">{sportLabel(sport)}</p>
      {summary.kind === "esport" ? (
        <p className="text-sm text-slate-700">{summary.resultText ?? "ยังไม่กรอกผล"}</p>
      ) : (
        <ul className="space-y-1.5">
          {summary.entries.map((e) => (
            <li key={e.place} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="w-5 shrink-0 text-center">{MEDAL_EMOJI[e.place] ?? e.place}</span>
                {e.houseColor && (
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: HOUSE_HEX[e.houseColor] ?? "#888" }}
                  />
                )}
                <span className="truncate font-medium text-slate-800">{e.teamName ?? "-"}</span>
              </span>
              {e.scoreLabel && (
                <span className="shrink-0 font-mono text-xs text-slate-500">{e.scoreLabel}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── page ────────────────────────────────────────────────────────────────────

export default async function ChampionsPage() {
  const supabase = await createClient();

  const [{ data: sports }, { data: allMatches }, { data: teams }, { data: pointsSetting }] = await Promise.all([
    supabase.from("sport_types").select("id, name, grade_group, gender_type, category, sort_order"),
    // ดึงทุกรอบ (ไม่ใช่แค่ final) เพราะบางรุ่น (เช่น ป.4 ที่ไม่มีสีแดง เหลือ
    // แค่ 3 ทีม) ไม่มีคู่ "ชิงที่ 3" จริง ต้องอนุมานอันดับ 3 จากผู้แพ้รอบ
    // คัดเลือกแทน — ดู buildSummary
    supabase
      .from("matches")
      .select(
        "id, sport_id, round, match_no, status, winner_id, team_a_id, team_b_id, esport_result, score_red, score_yellow, score_green, score_blue"
      ),
    supabase.from("teams").select("id, team_name, house_color"),
    // สวิตช์เปิด/ปิดบอร์ดคะแนนรวม — คุมได้จากหน้าผู้ดูแลระบบ (ครูขอไว้เผื่อ
    // อยากเก็บผลรวมเป็นความลับก่อนถึงเวลาประกาศ)
    supabase.from("app_settings").select("enabled").eq("key", "points_leaderboard").maybeSingle(),
  ]);
  const pointsLeaderboardEnabled = pointsSetting?.enabled ?? true;

  const teamsById = new Map((teams ?? []).map((t) => [t.id, t as TeamRow]));
  const matchesBySport = new Map<string, MatchRow[]>();
  for (const m of (allMatches ?? []) as MatchRow[]) {
    const arr = matchesBySport.get(m.sport_id) ?? [];
    arr.push(m);
    matchesBySport.set(m.sport_id, arr);
  }

  const bySport = ((sports ?? []) as SportRow[])
    .map((s) => ({ sport: s, summary: buildSummary(s, matchesBySport.get(s.id) ?? [], teamsById) }))
    .filter((x) => x.summary.finished);

  // ระดับ 1: แยกตามหมวด (ทีม/บุคคล/อีสปอร์ต) — ระดับ 2: แยกตามชนิดกีฬาในหมวด
  // นั้น (เช่น ฟุตซอล, บาสเกตบอล, วอลเลย์บอล) ครูขอเพิ่มให้เลือกดูทีละชนิด
  // กีฬาได้ ไม่ใช่แค่ทีละหมวดใหญ่
  const grouped = CATEGORY_ORDER.map((cat) => {
    const catItems = bySport.filter((x) => x.sport.category === cat);

    const byName = new Map<string, typeof catItems>();
    for (const item of catItems) {
      const arr = byName.get(item.sport.name) ?? [];
      arr.push(item);
      byName.set(item.sport.name, arr);
    }

    const sports = [...byName.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "th"))
      .map(([name, items]) => {
        const sorted = [...items].sort(
          (a, b) =>
            (a.sport.sort_order ?? 0) - (b.sport.sort_order ?? 0) ||
            a.sport.grade_group.localeCompare(b.sport.grade_group, "th")
        );
        return {
          name,
          count: sorted.length,
          content: (
            <div className="grid gap-3 sm:grid-cols-2">
              {sorted.map(({ sport, summary }) => renderCard(sport, summary))}
            </div>
          ),
        };
      });

    return {
      cat,
      label: SPORT_CATEGORY_LABELS_TH[cat] ?? cat,
      count: catItems.length,
      sports,
    };
  }).filter((g) => g.count > 0);

  const totalFinished = bySport.length;

  // รวมคะแนนกีฬาสะสมต่อสี แยกประถม/มัธยม — คิดคะแนนเฉพาะชนิดกีฬาที่มีอันดับ
  // จริง (bracket/รวม) ผลแบบ e-sport ทั่วไป (ข้อความอิสระ ไม่มีอันดับ) ไม่มี
  // คะแนนให้คิด
  const pointsByLevel: Record<"ประถม" | "มัธยม", Record<string, { total: number; medals: Record<number, number> }>> = {
    ประถม: Object.fromEntries(HOUSE_ORDER.map((c) => [c, { total: 0, medals: {} }])),
    มัธยม: Object.fromEntries(HOUSE_ORDER.map((c) => [c, { total: 0, medals: {} }])),
  };
  for (const { sport, summary } of bySport) {
    if (summary.kind === "esport") continue;
    const level = levelOf(sport.grade_group);
    for (const e of summary.entries) {
      if (!e.houseColor) continue;
      const bucket = pointsByLevel[level][e.houseColor];
      if (!bucket) continue;
      bucket.total += POINTS_BY_PLACE[e.place] ?? 0;
      bucket.medals[e.place] = (bucket.medals[e.place] ?? 0) + 1;
    }
  }
  const hasAnyPoints = (["ประถม", "มัธยม"] as const).some((lvl) =>
    HOUSE_ORDER.some((c) => pointsByLevel[lvl][c].total > 0)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">สรุปผลจบรายการ</h1>
        <p className="mt-1 text-sm text-slate-500">
          {totalFinished === 0
            ? "ยังไม่มีชนิดกีฬาใดแข่งจบรอบชิงชนะเลิศ"
            : `แข่งจบแล้ว ${totalFinished} รายการ`}
        </p>
      </div>

      {hasAnyPoints && pointsLeaderboardEnabled && (
        <div>
          <h2 className="mb-0.5 text-sm font-semibold text-slate-700">คะแนนรวมกีฬาสะสม</h2>
          <p className="mb-2 text-xs text-slate-400">อันดับ 1 = 5 คะแนน · อันดับ 2 = 3 · อันดับ 3 = 2 · อันดับ 4 = 1</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["ประถม", "มัธยม"] as const).map((level) => {
              const rows = HOUSE_ORDER
                .map((color) => ({ color, ...pointsByLevel[level][color] }))
                .sort((a, b) => b.total - a.total);
              return (
                <div key={level} className="rounded-xl border border-slate-200 bg-white p-4">
                  <h3 className="mb-2 text-sm font-semibold text-slate-800">{level}</h3>
                  <ul className="space-y-2">
                    {rows.map((r, i) => (
                      <li key={r.color} className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="w-4 shrink-0 text-center text-xs text-slate-400">{i + 1}</span>
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: HOUSE_HEX[r.color] ?? "#888" }}
                          />
                          <span className="truncate font-medium text-slate-800">
                            {HOUSE_LABELS_TH[r.color] ?? r.color}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="text-xs text-slate-400">
                            {[1, 2, 3, 4]
                              .filter((p) => r.medals[p])
                              .map((p) => `${MEDAL_EMOJI[p]}${r.medals[p]}`)
                              .join(" ")}
                          </span>
                          <span className="font-mono font-bold text-slate-900">{r.total}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {totalFinished === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
          เมื่อชนิดกีฬาไหนแข่งจบรอบชิงชนะเลิศ (และชิงที่ 3 ถ้ามี) แล้ว ผลจะขึ้นแสดงที่นี่โดยอัตโนมัติ
        </div>
      ) : (
        <ChampionsCategoryTabs groups={grouped} />
      )}
    </div>
  );
}
