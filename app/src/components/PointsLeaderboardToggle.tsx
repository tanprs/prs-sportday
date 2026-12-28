"use client";

// PointsLeaderboardToggle — สวิตช์เปิด/ปิดบอร์ด "คะแนนรวมกีฬาสะสม" ในหน้า
// สรุปผลจบรายการ (/champions) ครูขอให้แอดมิน/ครูกีฬาสีคุมเองได้ เผื่ออยาก
// เก็บผลรวมเป็นความลับไว้ก่อน (เช่น รอเปิดเผยตอนพิธีปิด) ค่าอยู่ในตาราง
// app_settings key="points_leaderboard"

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

export function PointsLeaderboardToggle({ currentUserId }: { currentUserId: string }) {
  const supabase = createClient();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSetting = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("app_settings")
      .select("enabled")
      .eq("key", "points_leaderboard")
      .maybeSingle();
    setLoading(false);
    setEnabled(data?.enabled ?? true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchSetting(); }, [fetchSetting]);

  async function toggle() {
    if (enabled === null) return;
    setError(null);
    setSaving(true);
    const { error: err } = await supabase
      .from("app_settings")
      .update({ enabled: !enabled, updated_at: new Date().toISOString(), updated_by: currentUserId })
      .eq("key", "points_leaderboard");
    setSaving(false);
    if (err) { setError("บันทึกไม่สำเร็จ: " + err.message); return; }
    setEnabled(!enabled);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-800">บอร์ดคะแนนรวมกีฬาสะสม</p>
          <p className="mt-0.5 text-xs text-slate-500">
            เปิด/ปิดการแสดงคะแนนรวม (แยกประถม/มัธยม) ในหน้า &quot;สรุปผลจบรายการ&quot;
          </p>
        </div>
        {loading ? (
          <span className="text-xs text-slate-400">กำลังโหลด...</span>
        ) : (
          <button
            onClick={toggle}
            disabled={saving}
            className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
              enabled
                ? "bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100"
                : "bg-slate-100 text-slate-500 border border-slate-300 hover:bg-slate-200"
            }`}
          >
            {saving ? "..." : enabled ? "เปิดอยู่ — กดเพื่อปิด" : "ปิดอยู่ — กดเพื่อเปิด"}
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
