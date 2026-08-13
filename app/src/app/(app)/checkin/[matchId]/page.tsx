import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CheckinScanner } from "@/components/CheckinScanner";

export default async function CheckinPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const profile = await getCurrentProfile();
  if (!profile || !["admin", "teacher", "referee"].includes(profile.role)) {
    redirect("/dashboard");
  }

  const supabase = await createClient();

  const { data: match } = await supabase
    .from("matches")
    .select("id, sport_id, round, match_no, team_a_id, team_b_id, team_a_checked_in, team_b_checked_in, match_date, venue")
    .eq("id", matchId)
    .maybeSingle();

  if (!match) redirect("/matches");

  const { data: sport } = await supabase
    .from("sport_types")
    .select("name, grade_group, gender_type, team_size")
    .eq("id", match.sport_id)
    .maybeSingle();

  const { data: teams } = await supabase
    .from("teams")
    .select("id, team_name, house_color")
    .in("id", [match.team_a_id, match.team_b_id].filter(Boolean) as string[]);

  // รายชื่อสมาชิกทีมทั้งหมด (ไม่ใช่แค่คนที่สแกนแล้ว) — ให้กรรมการเห็นว่าใคร
  // อยู่ในทีมบ้างตั้งแต่เปิดหน้า แล้วขึ้นเครื่องหมายถูกทีละคนตอนสแกน
  const teamIds = [match.team_a_id, match.team_b_id].filter(Boolean) as string[];
  const { data: memberRows } = await supabase
    .from("team_members")
    .select("team_id, students(id, full_name)")
    .in("team_id", teamIds);

  // นับ check-in ปัจจุบัน — ใช้แค่ student_id/team_id มาจับคู่กับ roster
  // ด้านบนเพื่อขึ้นเครื่องหมายถูก ไม่ต้อง join ชื่อซ้ำอีกรอบ
  const { data: checkins } = await supabase
    .from("match_checkins")
    .select("student_id, team_id")
    .eq("match_id", matchId);

  const teamMap = Object.fromEntries((teams ?? []).map((t) => [t.id, t]));

  const teamA = match.team_a_id ? teamMap[match.team_a_id] : null;
  const teamB = match.team_b_id ? teamMap[match.team_b_id] : null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const toStudent = (row: any) => (Array.isArray(row.students) ? row.students[0] : row.students);

  const rosterA = (memberRows ?? [])
    .filter((m) => m.team_id === match.team_a_id)
    .map((m) => toStudent(m))
    .filter(Boolean)
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "th"));
  const rosterB = (memberRows ?? [])
    .filter((m) => m.team_id === match.team_b_id)
    .map((m) => toStudent(m))
    .filter(Boolean)
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "th"));

  const checkinsA = (checkins ?? []).filter((c) => c.team_id === match.team_a_id);
  const checkinsB = (checkins ?? []).filter((c) => c.team_id === match.team_b_id);

  const sportLabel = sport
    ? `${sport.name} ${sport.grade_group}${sport.gender_type === "male" ? " (ชาย)" : sport.gender_type === "female" ? " (หญิง)" : ""}`
    : "–";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">📋 รายงานตัวก่อนแข่ง</h1>
        <p className="mt-0.5 text-sm text-slate-500">{sportLabel} · {match.match_date ?? "–"} · {match.venue ?? "–"}</p>
      </div>

      <CheckinScanner
        matchId={matchId}
        teamAId={match.team_a_id}
        teamBId={match.team_b_id}
        teamAName={teamA?.team_name ?? teamA?.house_color ?? "ทีม A"}
        teamBName={teamB?.team_name ?? teamB?.house_color ?? "ทีม B"}
        teamACheckedIn={match.team_a_checked_in}
        teamBCheckedIn={match.team_b_checked_in}
        required={sport?.team_size ?? null}
        rosterA={rosterA}
        rosterB={rosterB}
        initialCheckedIdsA={checkinsA.map((c) => c.student_id)}
        initialCheckedIdsB={checkinsB.map((c) => c.student_id)}
      />
    </div>
  );
}
