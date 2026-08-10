"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type House = { house_color: string; name_th: string; primary_hex: string };

type EntryType = "bonus" | "deduction";

type ScoreEntryRow = {
  id: string;
  house_color: string;
  points: number;
  reason: string;
  created_at: string;
  created_by: string | null;
  creatorName: string | null;
  type: string; // "bonus" | "deduction"
};

type Props = {
  houses: House[];
  deductions: ScoreEntryRow[]; // ชื่อ prop เดิมคงไว้ (ตอนนี้เก็บทั้งบวกและลบ)
  currentUserId: string;
};

function fmtDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function HouseDeductionManager({ houses, deductions: entries, currentUserId }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [houseColor, setHouseColor] = useState(houses[0]?.house_color ?? "");
  const [entryType, setEntryType] = useState<EntryType>("deduction");
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | EntryType>("all");

  const houseByColor = new Map(houses.map((h) => [h.house_color, h]));

  const totals = houses.map((h) => {
    const rows = entries.filter((e) => e.house_color === h.house_color);
    const bonus = rows.filter((e) => e.type === "bonus").reduce((sum, e) => sum + e.points, 0);
    const deduction = rows.filter((e) => e.type === "deduction").reduce((sum, e) => sum + e.points, 0);
    return { ...h, bonus, deduction, net: bonus - deduction, count: rows.length };
  });

  const filteredEntries = entries.filter((e) => filter === "all" || e.type === filter);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const pointsNum = parseInt(points, 10);
    if (!houseColor) { setError("กรุณาเลือกสี"); return; }
    if (!pointsNum || pointsNum <= 0) { setError("กรุณากรอกคะแนนเป็นจำนวนมากกว่า 0"); return; }
    if (!reason.trim()) { setError("กรุณากรอกเหตุผล"); return; }

    setSaving(true);
    const { error: err } = await supabase.from("house_score_deductions").insert({
      house_color: houseColor,
      points: pointsNum,
      reason: reason.trim(),
      type: entryType,
      created_by: currentUserId,
    });
    setSaving(false);

    if (err) { setError(err.message); return; }
    setPoints("");
    setReason("");
    router.refresh();
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    await supabase.from("house_score_deductions").delete().eq("id", id);
    setDeletingId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* ── สรุปคะแนนแยกตามสี: บวก / ลบ / รวม ── */}
      <div className="grid gap-3 sm:grid-cols-4">
        {totals.map((h) => (
          <div key={h.house_color} className="rounded-xl border border-slate-200 bg-white p-4 text-center">
            <div className="flex items-center justify-center gap-1.5">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: h.primary_hex }} />
              <p className="text-xs font-medium text-slate-500">{h.name_th}</p>
            </div>
            <p className={`mt-1 text-2xl font-semibold ${h.net > 0 ? "text-emerald-600" : h.net < 0 ? "text-red-600" : "text-slate-700"}`}>
              {h.net > 0 ? `+${h.net}` : h.net}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">คะแนนรวม</p>
            <div className="mt-2 flex items-center justify-center gap-2 text-xs">
              <span className="text-emerald-600 font-medium">+{h.bonus}</span>
              <span className="text-slate-300">·</span>
              <span className="text-red-600 font-medium">-{h.deduction}</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{h.count} รายการ</p>
          </div>
        ))}
      </div>

      {/* ── ฟอร์มเพิ่ม/หักคะแนน ── */}
      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEntryType("bonus")}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              entryType === "bonus"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            + เพิ่มคะแนน
          </button>
          <button
            type="button"
            onClick={() => setEntryType("deduction")}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              entryType === "deduction"
                ? "bg-red-600 text-white"
                : "bg-red-50 text-red-700 hover:bg-red-100"
            }`}
          >
            − หักคะแนน
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">สี</label>
            <select
              value={houseColor}
              onChange={(e) => setHouseColor(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            >
              {houses.map((h) => (
                <option key={h.house_color} value={h.house_color}>{h.name_th}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">คะแนน</label>
            <input
              type="number"
              min={1}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              placeholder="เช่น 5"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">เหตุผล</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={entryType === "bonus" ? "เช่น ร่วมกิจกรรมเดินขบวนพาเหรด" : "เช่น ส่งเสียงดังรบกวนระหว่างพิธีเปิด"}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
            entryType === "bonus" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {saving ? "กำลังบันทึก…" : entryType === "bonus" ? "เพิ่มคะแนน" : "หักคะแนน"}
        </button>
      </form>

      {/* ── รายการทั้งหมด ── */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
            ประวัติ ({filteredEntries.length} รายการ)
          </p>
          <div className="flex gap-1">
            {([
              ["all", "ทั้งหมด"],
              ["bonus", "เพิ่ม"],
              ["deduction", "หัก"],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilter(val)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  filter === val ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {filteredEntries.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
            ยังไม่มีรายการ
          </p>
        ) : (
          <div className="space-y-2">
            {filteredEntries.map((e) => {
              const h = houseByColor.get(e.house_color);
              const isBonus = e.type === "bonus";
              return (
                <div key={e.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: h?.primary_hex ?? "#999" }}
                    />
                    <div>
                      <p className="text-sm text-slate-900">
                        <span className="font-medium">{h?.name_th ?? e.house_color}</span>
                        <span className={`ml-2 font-semibold ${isBonus ? "text-emerald-600" : "text-red-600"}`}>
                          {isBonus ? "+" : "-"}{e.points}
                        </span>
                      </p>
                      <p className="text-sm text-slate-600 mt-0.5">{e.reason}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {fmtDateTime(e.created_at)}
                        {e.creatorName ? ` · ${e.creatorName}` : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(e.id)}
                    disabled={deletingId === e.id}
                    className="shrink-0 rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === e.id ? "กำลังลบ…" : "ลบ"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
