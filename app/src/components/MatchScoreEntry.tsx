"use client";

// MatchScoreEntry — ฟอร์มกรอกคะแนนและสถานะการแข่ง
// ใช้ใน matches/page.tsx สำหรับแถวที่ผู้ใช้มีสิทธิ์แก้ไข:
//   - admin / teacher  → ทุกนัด
//   - referee          → เฉพาะนัดที่ assigned_sports ตรงกัน

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { HOUSE_LABELS_TH } from "@/lib/labels";

type MatchStatus = "scheduled" | "ongoing" | "completed" | "cancelled";

const STATUS_OPTIONS: { value: MatchStatus; label: string }[] = [
  { value: "scheduled", label: "รอแข่ง" },
  { value: "ongoing", label: "กำลังแข่ง" },
  { value: "completed", label: "จบแล้ว" },
  { value: "cancelled", label: "ยกเลิก" },
];

const HOUSE_COLORS = ["red", "yellow", "green", "blue"];
// prefix ของ value ใน select เมื่อเลือกสีที่ยังไม่มีทีมลงทะเบียนไว้ในกีฬานี้
// เลย (เช่น สีเขียวไม่ได้ลงทะเบียนแต่มีคนลงแข่งจริง) — ครูขอให้เลือกสีนั้นได้
// จากในฟอร์มนี้เลย ไม่ต้องไปสร้างทีมที่หน้าลงทะเบียนก่อน
const CREATE_TEAM_PREFIX = "create:";

export function MatchScoreEntry({
  matchId,
  initialScoreA,
  initialScoreB,
  initialStatus,
  teamAId,
  teamBId,
  teamAName,
  teamBName,
  initialCheckedInA,
  initialCheckedInB,
  isEsport,
  isCombined,
  initialEsportResult,
  initialScoreRed,
  initialScoreYellow,
  initialScoreGreen,
  initialScoreBlue,
  canEditTeams,
  sportTeams,
  sportId,
  currentUserId,
}: {
  matchId: string;
  initialScoreA: number | null;
  initialScoreB: number | null;
  initialStatus: MatchStatus;
  teamAId: string | null;
  teamBId: string | null;
  teamAName?: string;
  teamBName?: string;
  initialCheckedInA?: boolean;
  initialCheckedInB?: boolean;
  // e-sport (ม.ต้น/ม.ปลาย แบบไม่ผูกทีม) — ครูสั่งให้ข้ามระบบทีม/เช็คอิน/
  // walkover ไปเลย มีแค่ "ช่องใส่ผล" ข้อความสั้น ๆ พอ
  isEsport?: boolean;
  // รายการ "รวม" (Valorant, Free Fire) — ทุกสีแข่งพร้อมกัน ไม่ใช่ตัวต่อตัว
  // ต้องมีช่องคะแนนแยกรายสีแทน score_a/score_b
  isCombined?: boolean;
  initialEsportResult?: string | null;
  initialScoreRed?: number | null;
  initialScoreYellow?: number | null;
  initialScoreGreen?: number | null;
  initialScoreBlue?: number | null;
  // ครูแจ้งว่าบางสีไม่ลงทะเบียนแข่ง ทำให้ตอนสร้าง bracket อัตโนมัติ คู่ชิงบาง
  // คู่ผูกทีมผิด/ไม่มีทีมเลย จึงขอให้แอดมิน/ครูเลือกแก้ทีม A/B ของแมตช์นั้น
  // เองได้ตรงนี้ — canEditTeams=true เฉพาะ admin/teacher (ไม่ใช่ referee)
  canEditTeams?: boolean;
  sportTeams?: { id: string; team_name: string | null; house_color: string }[];
  // ใช้สร้างทีมใหม่ให้สีที่ไม่มีทีมลงทะเบียนไว้เลย (ดู CREATE_TEAM_PREFIX)
  sportId?: string;
  currentUserId?: string | null;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [editing, setEditing] = useState(false);
  const [scoreA, setScoreA] = useState(String(initialScoreA ?? 0));
  const [scoreB, setScoreB] = useState(String(initialScoreB ?? 0));
  const [status, setStatus] = useState<MatchStatus>(initialStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ช่องใส่ผลสำหรับ e-sport ทั่วไป (ข้อความอิสระ เช่น "สีแดงชนะ 2-1")
  const [esportResult, setEsportResult] = useState(initialEsportResult ?? "");
  // คะแนนแยกรายสีสำหรับรายการ "รวม"
  const [scoreRed, setScoreRed] = useState(String(initialScoreRed ?? ""));
  const [scoreYellow, setScoreYellow] = useState(String(initialScoreYellow ?? ""));
  const [scoreGreen, setScoreGreen] = useState(String(initialScoreGreen ?? ""));
  const [scoreBlue, setScoreBlue] = useState(String(initialScoreBlue ?? ""));

  // popup ยืนยันก่อนบันทึกจริง — ครูแจ้งว่าตอนนี้เปิดให้กรรมการแก้ผลที่
  // บันทึกไปแล้วได้ (ไม่ใช่แค่นัดที่ยังไม่จบ) จึงอยากมีหน้าต่างสรุปผลให้
  // เช็คอีกรอบก่อนกดยืนยันจริง กันกดพลาด/พิมพ์คะแนนผิด
  const [confirmAction, setConfirmAction] = useState<
    { type: "save" } | { type: "walkover"; loser: "a" | "b" } | null
  >(null);

  // check-in state
  const [checkedInA, setCheckedInA] = useState(initialCheckedInA ?? false);
  const [checkedInB, setCheckedInB] = useState(initialCheckedInB ?? false);
  const [savingCheckIn, setSavingCheckIn] = useState(false);

  // แก้ไขทีม A/B — สำหรับคู่ที่ผูกทีมผิด/ขาดทีม เพราะบางสีไม่ลงทะเบียน แก้ได้
  // ทีละฝั่ง (ครูขอ: "อยากแก้แค่ฝั่งเดียวไม่ต้องแก้ทั้งชุด") ไม่บังคับเลือก
  // ทั้งสองฝั่งพร้อมกัน
  const [editingTeamSlot, setEditingTeamSlot] = useState<"a" | "b" | null>(null);
  const [teamSlotSel, setTeamSlotSel] = useState("");
  const [savingTeamSlot, setSavingTeamSlot] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);

  function houseTeamLabel(t: { team_name: string | null; house_color: string }): string {
    const houseLabel = HOUSE_LABELS_TH[t.house_color] ?? t.house_color;
    return t.team_name ? `${houseLabel} — ${t.team_name}` : houseLabel;
  }

  function openTeamSlotEditor(slot: "a" | "b") {
    setEditingTeamSlot(slot);
    setTeamSlotSel((slot === "a" ? teamAId : teamBId) ?? "");
    setTeamError(null);
  }

  async function handleSaveTeamSlot() {
    if (!editingTeamSlot) return;
    setSavingTeamSlot(true);
    setTeamError(null);

    let newTeamId: string | null = teamSlotSel || null;

    // เลือกสีที่ยังไม่มีทีมลงทะเบียนไว้เลย (เช่น สีเขียวไม่ได้ลงทะเบียนแต่มีคน
    // ลงแข่งจริง) — สร้างทีมให้อัตโนมัติก่อน แล้วค่อยผูกเข้าแมตช์นี้
    if (newTeamId && newTeamId.startsWith(CREATE_TEAM_PREFIX)) {
      const houseColor = newTeamId.slice(CREATE_TEAM_PREFIX.length);
      if (!sportId) { setSavingTeamSlot(false); setTeamError("ไม่พบ sportId สำหรับสร้างทีม"); return; }
      const { data: newTeam, error: createErr } = await supabase
        .from("teams")
        .insert({ sport_id: sportId, house_color: houseColor, status: "approved", created_by: currentUserId ?? null })
        .select("id")
        .single();
      if (createErr || !newTeam) {
        setSavingTeamSlot(false);
        setTeamError(createErr?.message ?? "สร้างทีมไม่สำเร็จ");
        return;
      }
      newTeamId = newTeam.id;
    }

    const { error: err } = await supabase
      .from("matches")
      .update(editingTeamSlot === "a" ? { team_a_id: newTeamId } : { team_b_id: newTeamId })
      .eq("id", matchId);

    if (err) { setSavingTeamSlot(false); setTeamError(err.message); return; }

    // ถ้านัดนี้บันทึกผล "จบแล้ว" ไปแล้วก่อนหน้านี้ (ผูกทีมผิด/ขาดทีม) ให้คำนวณ
    // ผู้ชนะใหม่จากทีมที่แก้ไขแล้ว แล้วเลื่อนทีมที่ถูกต้องไปรอบถัดไป/ชิงที่ 3
    // ให้อัตโนมัติเลย ไม่ต้องกลับไปกด "บันทึกผล" ซ้ำเอง — แก้ปัญหาที่ครูแจ้งว่า
    // "ชื่อสีไม่ sync ไปการแข่งครั้งต่อไป"
    if (initialStatus === "completed") {
      const finalTeamAId = editingTeamSlot === "a" ? newTeamId : teamAId;
      const finalTeamBId = editingTeamSlot === "b" ? newTeamId : teamBId;
      const sa = Math.max(0, initialScoreA ?? 0);
      const sb = Math.max(0, initialScoreB ?? 0);
      let newWinnerId: string | null = null;
      if (sa > sb && finalTeamAId) newWinnerId = finalTeamAId;
      else if (sb > sa && finalTeamBId) newWinnerId = finalTeamBId;

      await supabase.from("matches").update({ winner_id: newWinnerId }).eq("id", matchId);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: cur } = await (supabase as any)
        .from("matches")
        .select("next_match_id, next_slot, loser_match_id, loser_slot")
        .eq("id", matchId)
        .single();

      const newLoserId =
        newWinnerId === finalTeamAId ? finalTeamBId :
        newWinnerId === finalTeamBId ? finalTeamAId : null;

      if (newWinnerId && cur?.next_match_id && cur?.next_slot) {
        const payload = cur.next_slot === "a" ? { team_a_id: newWinnerId } : { team_b_id: newWinnerId };
        await supabase.from("matches").update(payload).eq("id", cur.next_match_id);
      }
      if (newLoserId && cur?.loser_match_id && cur?.loser_slot) {
        const payload = cur.loser_slot === "a" ? { team_a_id: newLoserId } : { team_b_id: newLoserId };
        await supabase.from("matches").update(payload).eq("id", cur.loser_match_id);
      }
    }

    setSavingTeamSlot(false);
    setEditingTeamSlot(null);
    router.refresh();
  }

  const nameA = teamAName ?? "ทีม A";
  const nameB = teamBName ?? "ทีม B";

  async function handleCheckIn(team: "a" | "b") {
    setSavingCheckIn(true);
    const newVal = team === "a" ? !checkedInA : !checkedInB;
    const { error: err } = await supabase
      .from("matches")
      .update(
        team === "a"
          ? { team_a_checked_in: newVal }
          : { team_b_checked_in: newVal }
      )
      .eq("id", matchId);
    setSavingCheckIn(false);
    if (!err) {
      if (team === "a") setCheckedInA(newVal);
      else setCheckedInB(newVal);
    }
  }

  async function handleWalkover(loser: "a" | "b") {
    const winnerId = loser === "a" ? teamBId : teamAId;
    const loserName = loser === "a" ? nameA : nameB;
    if (!winnerId) return;

    setSaving(true);
    setError(null);

    const { error: err } = await supabase
      .from("matches")
      .update({
        score_a: 0,
        score_b: 0,
        status: "completed",
        winner_id: winnerId,
        notes: `Walkover — ${loserName} ไม่รายงานตัว`,
        recorded_at: new Date().toISOString(),
      })
      .eq("id", matchId);

    if (err) { setSaving(false); setError(err.message); return; }

    // เลื่อนผู้ชนะไปรอบถัดไป
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: cur } = await (supabase as any)
      .from("matches")
      .select("next_match_id, next_slot, loser_match_id, loser_slot")
      .eq("id", matchId)
      .single();

    const loserId = loser === "a" ? teamAId : teamBId;

    if (winnerId && cur?.next_match_id && cur?.next_slot) {
      const payload = cur.next_slot === "a" ? { team_a_id: winnerId } : { team_b_id: winnerId };
      await supabase.from("matches").update(payload).eq("id", cur.next_match_id);
    }
    if (loserId && cur?.loser_match_id && cur?.loser_slot) {
      const payload = cur.loser_slot === "a" ? { team_a_id: loserId } : { team_b_id: loserId };
      await supabase.from("matches").update(payload).eq("id", cur.loser_match_id);
    }

    setSaving(false);
    setEditing(false);
    router.refresh();
  }

  // บันทึกผลรายการ "รวม" — คะแนนแยกรายสี ไม่มีทีม/ผู้ชนะ/เลื่อนรอบถัดไป
  // (Valorant, Free Fire ไม่ใช่ระบบตัวต่อตัว)
  async function handleSaveCombined() {
    setSaving(true);
    setError(null);

    const toIntOrNull = (v: string) => (v.trim() === "" ? null : Math.max(0, parseInt(v) || 0));

    const { error: err } = await supabase
      .from("matches")
      .update({
        score_red: toIntOrNull(scoreRed),
        score_yellow: toIntOrNull(scoreYellow),
        score_green: toIntOrNull(scoreGreen),
        score_blue: toIntOrNull(scoreBlue),
        status,
        recorded_at: new Date().toISOString(),
      })
      .eq("id", matchId);

    setSaving(false);
    if (err) { setError(err.message); return; }
    setEditing(false);
    router.refresh();
  }

  // บันทึกผล e-sport ทั่วไป — ข้อความอิสระ ไม่มีทีม/ผู้ชนะ/เลื่อนรอบถัดไป
  // (ครูสั่งให้ข้ามระบบผูกทีมของ e-sport ไปเลย ใช้ระบบบันทึกผลของตัวเอง)
  async function handleSaveEsport() {
    setSaving(true);
    setError(null);

    const { error: err } = await supabase
      .from("matches")
      .update({
        esport_result: esportResult.trim() === "" ? null : esportResult.trim(),
        status,
        recorded_at: new Date().toISOString(),
      })
      .eq("id", matchId);

    setSaving(false);
    if (err) { setError(err.message); return; }
    setEditing(false);
    router.refresh();
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    const sa = Math.max(0, parseInt(scoreA) || 0);
    const sb = Math.max(0, parseInt(scoreB) || 0);

    // คำนวณ winner เฉพาะตอนจบแล้ว
    let winner_id: string | null = null;
    if (status === "completed") {
      if (sa > sb && teamAId) winner_id = teamAId;
      else if (sb > sa && teamBId) winner_id = teamBId;
      // เสมอ → winner_id = null
    }

    const { error: err } = await supabase
      .from("matches")
      .update({
        score_a: sa,
        score_b: sb,
        status,
        winner_id,
        recorded_at: new Date().toISOString(),
      })
      .eq("id", matchId);

    setSaving(false);
    if (err) { setError(err.message); return; }

    // เลื่อนผู้ชนะ/ผู้แพ้ไปรอบถัดไปอัตโนมัติ
    if (status === "completed") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: cur } = await (supabase as any)
        .from("matches")
        .select("next_match_id, next_slot, loser_match_id, loser_slot")
        .eq("id", matchId)
        .single();

      const loser_id =
        winner_id === teamAId ? teamBId :
        winner_id === teamBId ? teamAId : null;

      if (winner_id && cur?.next_match_id && cur?.next_slot) {
        const winPayload = cur.next_slot === "a"
          ? { team_a_id: winner_id }
          : { team_b_id: winner_id };
        await supabase.from("matches").update(winPayload).eq("id", cur.next_match_id);
      }

      if (loser_id && cur?.loser_match_id && cur?.loser_slot) {
        const losePayload = cur.loser_slot === "a"
          ? { team_a_id: loser_id }
          : { team_b_id: loser_id };
        await supabase.from("matches").update(losePayload).eq("id", cur.loser_match_id);
      }
    }

    setEditing(false);
    router.refresh();
  }

  // ── collapsed state ──────────────────────────────────────────────────────
  if (!editing) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* check-in badges/สแกน — มีความหมายเฉพาะกีฬาที่ผูกทีมจริง e-sport
              (ทั้งแบบรวมและแบบทั่วไป) ไม่มีทีม/roster ให้เช็คอิน จึงซ่อนไว้ */}
          {!isEsport && (
            <>
              <button
                onClick={() => handleCheckIn("a")}
                disabled={savingCheckIn}
                title={checkedInA ? `${nameA} รายงานตัวแล้ว (แตะเพื่อยกเลิก)` : `${nameA} ยังไม่รายงานตัว`}
                className={`rounded px-2 py-0.5 text-xs font-medium border transition ${
                  checkedInA
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"
                }`}
              >
                {checkedInA ? "✓" : "○"} A
              </button>
              <button
                onClick={() => handleCheckIn("b")}
                disabled={savingCheckIn}
                title={checkedInB ? `${nameB} รายงานตัวแล้ว (แตะเพื่อยกเลิก)` : `${nameB} ยังไม่รายงานตัว`}
                className={`rounded px-2 py-0.5 text-xs font-medium border transition ${
                  checkedInB
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"
                }`}
              >
                {checkedInB ? "✓" : "○"} B
              </button>
            </>
          )}
          <button
            onClick={() => setEditing(true)}
            className="rounded px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
          >
            {initialStatus === "completed" ? "แก้ไขผล" : "บันทึกผล"}
          </button>
          {!isEsport && (
            <Link
              href={`/checkin/${matchId}`}
              className="rounded px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50"
            >
              📷 สแกน
            </Link>
          )}
          {/* แก้ไขทีม A / ทีม B แยกฝั่งกันได้ — เฉพาะ admin/teacher, เฉพาะกีฬาที่
              ผูกทีมจริง (ไม่ใช่ e-sport) ใช้แก้ฝั่งที่ผูกทีมผิด/ไม่มีทีมเพราะ
              บางสีไม่ลงทะเบียน โดยไม่ต้องยุ่งกับอีกฝั่งที่ถูกอยู่แล้ว */}
          {canEditTeams && !isEsport && (
            <>
              <button
                onClick={() => openTeamSlotEditor("a")}
                className="rounded px-2 py-1 text-xs font-medium text-amber-600 hover:bg-amber-50"
              >
                🔧 แก้ A
              </button>
              <button
                onClick={() => openTeamSlotEditor("b")}
                className="rounded px-2 py-1 text-xs font-medium text-amber-600 hover:bg-amber-50"
              >
                🔧 แก้ B
              </button>
            </>
          )}
        </div>

        {editingTeamSlot && (
          <div className="rounded border border-amber-200 bg-amber-50 p-2 space-y-2">
            <p className="text-xs font-medium text-amber-700">
              แก้ไขทีม{editingTeamSlot === "a" ? " A" : " B"} ของคู่นี้ (อีกฝั่งไม่เปลี่ยน)
            </p>
            <p className="text-[11px] text-amber-600">
              ถ้านัดนี้จบแล้ว ระบบจะคำนวณผู้ชนะใหม่และเลื่อนทีมที่ถูกต้องไปรอบถัดไปให้อัตโนมัติ
            </p>
            <select
              value={teamSlotSel}
              onChange={(e) => setTeamSlotSel(e.target.value)}
              className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-400"
            >
              <option value="">— ไม่ระบุทีม (บาย) —</option>
              {(sportTeams ?? []).map((t) => (
                <option key={t.id} value={t.id}>{houseTeamLabel(t)}</option>
              ))}
              {HOUSE_COLORS.filter((c) => !(sportTeams ?? []).some((t) => t.house_color === c)).map((c) => (
                <option key={c} value={`${CREATE_TEAM_PREFIX}${c}`}>
                  {HOUSE_LABELS_TH[c] ?? c} (ยังไม่ลงทะเบียน — เลือกเพื่อสร้างทีมให้)
                </option>
              ))}
            </select>
            {teamError && <p className="text-xs text-red-600">{teamError}</p>}
            <div className="flex gap-1">
              <button
                onClick={handleSaveTeamSlot}
                disabled={savingTeamSlot}
                className="rounded bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-500 disabled:opacity-50"
              >
                {savingTeamSlot ? "..." : "บันทึก"}
              </button>
              <button
                onClick={() => { setEditingTeamSlot(null); setTeamError(null); }}
                className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-white"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── expanded state ───────────────────────────────────────────────────────
  return (
    <div className="space-y-2.5 py-1">

      {isCombined ? (
        /* ── คะแนนแยกรายสี (Valorant, Free Fire ฯลฯ) ── */
        <div>
          <p className="mb-1 text-xs font-medium text-slate-500">คะแนนแต่ละสี</p>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="flex items-center gap-1">
              <span className="w-12 shrink-0 text-xs text-red-600">แดง</span>
              <input
                type="number" min={0} value={scoreRed}
                onChange={(e) => setScoreRed(e.target.value)}
                className="w-full rounded border border-slate-300 px-1.5 py-1 text-center text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="w-12 shrink-0 text-xs text-amber-600">เหลือง</span>
              <input
                type="number" min={0} value={scoreYellow}
                onChange={(e) => setScoreYellow(e.target.value)}
                className="w-full rounded border border-slate-300 px-1.5 py-1 text-center text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="w-12 shrink-0 text-xs text-emerald-700">เขียว</span>
              <input
                type="number" min={0} value={scoreGreen}
                onChange={(e) => setScoreGreen(e.target.value)}
                className="w-full rounded border border-slate-300 px-1.5 py-1 text-center text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="w-12 shrink-0 text-xs text-blue-700">น้ำเงิน</span>
              <input
                type="number" min={0} value={scoreBlue}
                onChange={(e) => setScoreBlue(e.target.value)}
                className="w-full rounded border border-slate-300 px-1.5 py-1 text-center text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              />
            </div>
          </div>
        </div>
      ) : isEsport ? (
        /* ── ผลการแข่งขัน e-sport (ข้อความอิสระ — ใช้ระบบบันทึกผลของตัวเอง) ── */
        <div>
          <p className="mb-1 text-xs font-medium text-slate-500">ผลการแข่งขัน</p>
          <input
            type="text"
            value={esportResult}
            onChange={(e) => setEsportResult(e.target.value)}
            placeholder="เช่น สีแดงชนะ 2-1"
            className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
      ) : (
        <>
          {/* ── รายงานตัว ── */}
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">รายงานตัว</p>
            <div className="flex gap-1.5">
              <button
                onClick={() => handleCheckIn("a")}
                disabled={savingCheckIn}
                className={`flex-1 rounded border px-2 py-1.5 text-xs font-medium transition ${
                  checkedInA
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {checkedInA ? "✓ " : "○ "}{nameA}
              </button>
              <button
                onClick={() => handleCheckIn("b")}
                disabled={savingCheckIn}
                className={`flex-1 rounded border px-2 py-1.5 text-xs font-medium transition ${
                  checkedInB
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {checkedInB ? "✓ " : "○ "}{nameB}
              </button>
            </div>
          </div>

          {/* ── คะแนน ── */}
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">คะแนน</p>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={0}
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                className="w-14 rounded border border-slate-300 px-1.5 py-1 text-center text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              />
              <span className="text-xs text-slate-400">vs</span>
              <input
                type="number"
                min={0}
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                className="w-14 rounded border border-slate-300 px-1.5 py-1 text-center text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
              />
            </div>
          </div>
        </>
      )}

      {/* ── สถานะ ── */}
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as MatchStatus)}
        className="w-full rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-400"
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {/* ── Walkover ── (ไม่เกี่ยวกับ e-sport เพราะไม่มีทีม/roster ผูกไว้) */}
      {!isEsport && (teamAId || teamBId) && (
        <div className="rounded border border-red-100 bg-red-50 p-2 space-y-1">
          <p className="text-xs font-medium text-red-600">🚩 Walkover (ทีมไม่รายงานตัว)</p>
          <div className="flex gap-1.5">
            {teamBId && (
              <button
                onClick={() => setConfirmAction({ type: "walkover", loser: "a" })}
                disabled={saving}
                className="flex-1 rounded border border-red-200 bg-white px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {nameA} ไม่มา → {nameB} ชนะ
              </button>
            )}
            {teamAId && (
              <button
                onClick={() => setConfirmAction({ type: "walkover", loser: "b" })}
                disabled={saving}
                className="flex-1 rounded border border-red-200 bg-white px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {nameB} ไม่มา → {nameA} ชนะ
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── ปุ่ม ── */}
      <div className="flex gap-1">
        <button
          onClick={() => setConfirmAction({ type: "save" })}
          disabled={saving}
          className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? "..." : "บันทึก"}
        </button>
        <button
          onClick={() => {
            setEditing(false);
            setError(null);
            setScoreA(String(initialScoreA ?? 0));
            setScoreB(String(initialScoreB ?? 0));
            setStatus(initialStatus);
            setEsportResult(initialEsportResult ?? "");
            setScoreRed(String(initialScoreRed ?? ""));
            setScoreYellow(String(initialScoreYellow ?? ""));
            setScoreGreen(String(initialScoreGreen ?? ""));
            setScoreBlue(String(initialScoreBlue ?? ""));
          }}
          className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
        >
          ยกเลิก
        </button>
      </div>

      {/* ── popup ยืนยันก่อนบันทึกจริง ── */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={(e) => e.target === e.currentTarget && !saving && setConfirmAction(null)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-900">ยืนยันการบันทึกผล</h3>
            <p className="mt-1 text-xs text-slate-500">ตรวจสอบข้อมูลให้ถูกต้องก่อนกดยืนยัน — แก้ไขภายหลังได้ แต่ถ้ามีการเลื่อนทีมเข้ารอบถัดไปแล้ว การแก้จะไม่ย้อนอัตโนมัติ</p>

            {confirmAction.type === "save" && isCombined ? (
              <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-red-600">แดง</span><span className="font-mono font-semibold">{scoreRed || "-"}</span></div>
                  <div className="flex justify-between"><span className="text-amber-600">เหลือง</span><span className="font-mono font-semibold">{scoreYellow || "-"}</span></div>
                  <div className="flex justify-between"><span className="text-emerald-700">เขียว</span><span className="font-mono font-semibold">{scoreGreen || "-"}</span></div>
                  <div className="flex justify-between"><span className="text-blue-700">น้ำเงิน</span><span className="font-mono font-semibold">{scoreBlue || "-"}</span></div>
                </div>
                <p className="text-xs text-slate-500">สถานะ: {STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status}</p>
              </div>
            ) : confirmAction.type === "save" && isEsport ? (
              <div className="mt-4 space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm text-slate-800">{esportResult.trim() || "(ยังไม่ได้กรอกผล)"}</p>
                <p className="text-xs text-slate-500">สถานะ: {STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status}</p>
              </div>
            ) : confirmAction.type === "save" ? (
              <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{nameA}</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {Math.max(0, parseInt(scoreA) || 0)} - {Math.max(0, parseInt(scoreB) || 0)}
                  </span>
                  <span className="font-medium text-slate-800">{nameB}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>สถานะ: {STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status}</span>
                  {status === "completed" && (
                    <span className="font-medium text-emerald-700">
                      {(() => {
                        const sa = Math.max(0, parseInt(scoreA) || 0);
                        const sb = Math.max(0, parseInt(scoreB) || 0);
                        if (sa > sb) return `ผู้ชนะ: ${nameA}`;
                        if (sb > sa) return `ผู้ชนะ: ${nameB}`;
                        return "เสมอ — ไม่มีผู้ชนะ";
                      })()}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {confirmAction.loser === "a"
                  ? `${nameA} ไม่รายงานตัว (walkover) → ${nameB} ชนะทันที 0-0`
                  : `${nameB} ไม่รายงานตัว (walkover) → ${nameA} ชนะทันที 0-0`}
              </div>
            )}

            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

            <div className="mt-4 flex gap-2">
              <button
                onClick={async () => {
                  if (confirmAction.type === "save") {
                    if (isCombined) await handleSaveCombined();
                    else if (isEsport) await handleSaveEsport();
                    else await handleSave();
                  } else {
                    await handleWalkover(confirmAction.loser);
                  }
                  setConfirmAction(null);
                }}
                disabled={saving}
                className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {saving ? "กำลังบันทึก..." : "ยืนยันบันทึกผล"}
              </button>
              <button
                onClick={() => setConfirmAction(null)}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
