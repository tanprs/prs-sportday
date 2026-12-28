"use client";

// ChampionsCategoryTabs — เลือกดูผลจบรายการทีละหมวด (ทีม/บุคคล/อีสปอร์ต)
// แล้วภายในหมวดเลือกดูทีละชนิดกีฬาได้อีกชั้น (เช่น ฟุตซอล, บาสเกตบอล,
// วอลเลย์บอล) ครูขอเพิ่มให้แยกได้ละเอียดขึ้น ไม่ใช่แค่ทีละหมวดใหญ่
// เนื้อหาแต่ละแท็บ render มาจาก server component (champions/page.tsx) แล้ว
// ส่งเข้ามาเป็น ReactNode ตรง ๆ ไม่ต้อง fetch ซ้ำฝั่ง client

import { useState, type ReactNode } from "react";

type SportTab = { name: string; count: number; content: ReactNode };
type CategoryGroup = { cat: string; label: string; count: number; sports: SportTab[] };

function PillTabs({
  items,
  value,
  onChange,
}: {
  items: { key: string; label: ReactNode }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1 text-sm">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => onChange(it.key)}
          className={`rounded-md px-3 py-1.5 font-medium transition ${
            value === it.key ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

function SportTabs({ sports }: { sports: SportTab[] }) {
  const [active, setActive] = useState(sports[0]?.name ?? "");

  return (
    <div className="space-y-3">
      <PillTabs
        items={sports.map((s) => ({
          key: s.name,
          label: (
            <>
              {s.name} <span className="text-xs opacity-75">({s.count})</span>
            </>
          ),
        }))}
        value={active}
        onChange={setActive}
      />
      {sports.map((s) => (
        <div key={s.name} className={active === s.name ? "" : "hidden"}>
          {s.content}
        </div>
      ))}
    </div>
  );
}

export function ChampionsCategoryTabs({ groups }: { groups: CategoryGroup[] }) {
  const [active, setActive] = useState(groups[0]?.cat ?? "");

  if (groups.length === 0) return null;

  return (
    <div className="space-y-4">
      <PillTabs
        items={groups.map((g) => ({
          key: g.cat,
          label: (
            <>
              {g.label} <span className="text-xs opacity-75">({g.count})</span>
            </>
          ),
        }))}
        value={active}
        onChange={setActive}
      />
      {groups.map((g) => (
        <div key={g.cat} className={active === g.cat ? "" : "hidden"}>
          <SportTabs sports={g.sports} />
        </div>
      ))}
    </div>
  );
}
