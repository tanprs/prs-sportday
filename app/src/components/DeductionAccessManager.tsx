"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ROLE_LABELS_TH } from "@/lib/labels";

type UserRow = {
  id: string;
  full_name: string;
  role: string;
  can_manage_deductions: boolean;
};

type Props = {
  users: UserRow[]; // ไม่รวม role admin — แอดมินมีสิทธิ์นี้เสมออยู่แล้ว
};

export function DeductionAccessManager({ users }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const granted = users.filter((u) => u.can_manage_deductions);
  const q = query.trim().toLowerCase();
  const searchResults = q
    ? users.filter(
        (u) => !u.can_manage_deductions && u.full_name.toLowerCase().includes(q)
      )
    : [];

  async function toggle(userId: string, next: boolean) {
    setBusyId(userId);
    setError(null);
    const { error: err } = await supabase
      .from("user_profiles")
      .update({ can_manage_deductions: next })
      .eq("id", userId);
    setBusyId(null);
    if (err) { setError(err.message); return; }
    setQuery("");
    router.refresh();
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div>
        <p className="text-sm font-medium text-slate-900">ผู้มีสิทธิ์หัก/ดูคะแนนหักสี</p>
        <p className="mt-0.5 text-xs text-slate-500">
          นอกเหนือจากแอดมิน (มีสิทธิ์นี้เสมอ) — เพิ่ม/ถอดครูที่ให้ดูแลงานนี้ได้ที่นี่
        </p>
      </div>

      {/* รายชื่อที่มีสิทธิ์อยู่แล้ว */}
      {granted.length === 0 ? (
        <p className="text-xs text-slate-400">ยังไม่มีครูท่านอื่นที่ได้รับสิทธิ์</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {granted.map((u) => (
            <li key={u.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span>
                <span className="font-medium text-slate-900">{u.full_name}</span>{" "}
                <span className="text-slate-400">({ROLE_LABELS_TH[u.role] ?? u.role})</span>
              </span>
              <button
                onClick={() => toggle(u.id, false)}
                disabled={busyId === u.id}
                className="shrink-0 rounded-md border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {busyId === u.id ? "กำลังถอด…" : "ถอดสิทธิ์"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* ค้นหาเพื่อเพิ่มสิทธิ์ */}
      <div className="border-t border-slate-100 pt-3">
        <label className="mb-1 block text-xs font-medium text-slate-600">เพิ่มผู้มีสิทธิ์ใหม่</label>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหาด้วยชื่อครู/กรรมการ"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
        {query && (
          <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {searchResults.length === 0 ? (
              <li className="px-3 py-2 text-xs text-slate-400">ไม่พบชื่อที่ตรงกัน</li>
            ) : (
              searchResults.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span>
                    <span className="font-medium text-slate-900">{u.full_name}</span>{" "}
                    <span className="text-slate-400">({ROLE_LABELS_TH[u.role] ?? u.role})</span>
                  </span>
                  <button
                    onClick={() => toggle(u.id, true)}
                    disabled={busyId === u.id}
                    className="shrink-0 rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {busyId === u.id ? "กำลังให้สิทธิ์…" : "ให้สิทธิ์"}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
