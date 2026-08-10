"use client";

// TeamsViewTabs — สลับมุมมองระหว่าง "รายการทีมล่าสุด" กับ "สรุปตามชนิดกีฬา"
// ในหน้า /teams เดียวกัน ไม่ใช่เมนูแยกหน้า เพราะข้อมูลทั้งสองมุมมอง fetch
// มาจากฝั่ง server แล้วครั้งเดียว — component นี้แค่ toggle การแสดงผล
// (ไม่ fetch เพิ่ม) เพื่อความเร็วและลดความซับซ้อน

import { useState, type ReactNode } from "react";

export function TeamsViewTabs({
  listView,
  summaryView,
}: {
  listView: ReactNode;
  summaryView: ReactNode;
}) {
  const [tab, setTab] = useState<"list" | "summary">("list");

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-sm">
        <button
          onClick={() => setTab("list")}
          className={`rounded-md px-3 py-1.5 font-medium transition ${
            tab === "list" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          รายการทีมล่าสุด
        </button>
        <button
          onClick={() => setTab("summary")}
          className={`rounded-md px-3 py-1.5 font-medium transition ${
            tab === "summary" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          สรุปตามชนิดกีฬา
        </button>
      </div>

      <div className={tab === "list" ? "" : "hidden"}>{listView}</div>
      <div className={tab === "summary" ? "" : "hidden"}>{summaryView}</div>
    </div>
  );
}
