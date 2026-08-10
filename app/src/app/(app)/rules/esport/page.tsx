"use client";

import { useState } from "react";
import Link from "next/link";

// เนื้อหาถอดจากไฟล์ "กฎการเเข่งขัน esport กีฬาสี.pdf" ที่ครูอัปโหลด —
// จัดเป็นหมวดต่อเกมพร้อม accordion เพื่อให้อ่านง่ายขึ้น (ต้นฉบับยาวมาก)
// ถ้ากติกามีการแก้ไขจากผู้จัด ให้แก้ไขตรงนี้โดยตรง (ไม่ได้ดึงจากฐานข้อมูล)

type Section = {
  id: string;
  title: string;
  subtitle?: string;
  color: string; // accent bg color for header
  body: React.ReactNode;
};

function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function OrderedList({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-4 mb-2 text-sm font-semibold text-slate-900">{children}</h3>;
}

const SECTIONS: Section[] = [
  {
    id: "rov",
    title: "ROV (Realm of Valor)",
    subtitle: "5vs5 · Single Elimination",
    color: "bg-red-50 text-red-700",
    body: (
      <>
        <SubHeading>รูปแบบการแข่งขัน</SubHeading>
        <List
          items={[
            "On-site ทอยเหรียญเลือก First/Second pick",
            "แข่งขันประเภททีม 5 vs 5",
            "Single Elimination",
            "รอบ 16 – 4 ทีมสุดท้าย: Tournament Mode (Ban/Pick ทั่วไป)",
            "รอบชิงชนะเลิศอันดับ 1: Tournament Mode แบบ Global Ban/Pick (ห้ามใช้ฮีโร่ซ้ำกับเกมที่แล้ว)",
            "BO3 / FT2 (ชนะสองในสาม)",
          ]}
        />
        <SubHeading>กฎ ระเบียบและข้อบังคับการแข่งขัน</SubHeading>
        <OrderedList
          items={[
            "สร้างห้องต้องทอยเหรียญสลับฝั่ง ทีมที่ทายถูกเลือก First-pick หรือ Second-pick",
            "แข่ง Best of 3 รูปแบบ Ban/Pick ทั่วไป (ใช้ฮีโร่ซ้ำกับเกมที่แล้วได้) — รอบชิงชนะเลิศอันดับ 1 เปลี่ยนเป็น Global Ban/Pick (ห้ามใช้ฮีโร่ซ้ำกับเกมที่แล้ว)",
            "สร้างห้องแบบ 5vs5 หรือ Caldavar Valley: Tournament Mode เท่านั้น สมาชิกในทีมต้องมีฮีโร่ไม่ต่ำกว่า 20 ตัว มิฉะนั้นเข้าเล่น Tournament Mode ไม่ได้",
            "ห้ามใช้ประโยชน์จากบัคของระบบ (บัคแผนที่/พลังแฝง/ไอเทม) — ผู้จัดจะประกาศฮีโร่/สกินที่มีปัญหาก่อนแข่งทางเพจ Facebook",
            "ห้ามใช้สกินฮีโร่ทุกชนิดและ Effect นอกเหนือจาก Default หากพบว่าใช้ ต้องเริ่มเกมใหม่ (เลือกฮีโร่เดิม สร้างห้องแบบ 5vs5) ถ้าไม่มีการทักท้วงเกิน 2 นาที ถือว่ายอมรับและต้องแข่งต่อจนจบ",
            "ทุกทีมต้องรักษามารยาท ห้ามหยอกล้อหรือทำ Action ที่นำไปสู่การทะเลาะวิวาทกับทีมตรงข้าม",
            "ต้องมาตรงเวลา — สายเกิน 30 นาที ปรับแพ้ 1 แต้ม (ต้องมีหลักฐานเวลานัด+ภาพเวลาปัจจุบัน), สายเกิน 60 นาที ตกรอบทันที (แพ้ 2 แต้ม), สายทั้งคู่หรือไม่ส่งผลการแข่งขัน ตกรอบทั้งคู่",
            "หลุดจากเกมก่อนเกิด First Blood / Kill แรก / Tower แรก — รีสตาร์ทเกมได้ โดยทีมงานเป็นผู้พิจารณา",
            "หยุดเกมได้ทีมละ 2 ครั้งเท่านั้น (ไม่นับรวมหลุดเกม/ปัญหาเทคนิค) — จงใจหยุดเกินจะมีบทลงโทษตามสมควร",
            "หยุดเกมในจังหวะสำคัญ — ทีมงานพิจารณาบทลงโทษตามสมควร",
          ]}
        />
        <SubHeading>อุปกรณ์การแข่งขัน</SubHeading>
        <OrderedList
          items={[
            "ใช้โทรศัพท์ในการแข่งขันเท่านั้น ห้ามใช้ iPad/Tablet หรือต่อจอเสริม",
            "ทีมต้องนำอุปกรณ์ต่อพ่วงหรือแบตเตอรี่สำรองมาเอง",
            "ต้องซื้อแพ็กเกจอินเทอร์เน็ตของตัวเอง แม้จะมีการกระจายสัญญาณจากผู้สนับสนุนก็ตาม",
          ]}
        />
        <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          หมายเหตุ: ห้ามนำอาหารและเครื่องดื่มเข้าบริเวณสถานที่แข่งขันในทุกกรณี ฝ่าฝืนจะถูกปรับแพ้ และต้องรับผิดชอบความเสียหายที่เกิดขึ้นทั้งทางแพ่งและอาญา
        </div>
      </>
    ),
  },
  {
    id: "sf6",
    title: "Street Fighter 6",
    subtitle: "แข่งเดี่ยว · Offline (PS5)",
    color: "bg-orange-50 text-orange-700",
    body: (
      <>
        <SubHeading>รูปแบบการแข่งขัน</SubHeading>
        <List
          items={[
            "Offline Tournament (PlayStation 5)",
            "แข่งขันประเภทเดี่ยว",
            "Double Elimination (สายบน / สายล่าง)",
            "BO3 / FT2 (ชนะสองในสาม) — รอบชิงชนะเลิศ BO5 / FT3",
            "Game Setting: 3 Rounds / 60 วินาที / Random Stage / Tournament Mode",
          ]}
        />
        <SubHeading>กฎ ระเบียบและข้อบังคับการแข่งขัน</SubHeading>
        <OrderedList
          items={[
            "เลือก Stage แบบ Random เท่านั้น ผู้แพ้มีสิทธิ์เปลี่ยนตัวละครหรือเลือก Stage ได้ ส่วนผู้ชนะต้องใช้ตัวละครเดิม",
            "การเลือกฝั่งเล่นให้ตกลงกันเอง หากตกลงไม่ได้ทีมงานจะใช้วิธีสุ่มโยนเหรียญ",
            "ชุดตัวละครใช้ Costume Default เท่านั้น",
            "เตรียมอุปกรณ์ (Controller, Arcade, Hitbox) มาเองได้ ห้ามใช้อุปกรณ์ที่ดัดแปลงกด Macro หรือกด 2 คำสั่งในปุ่มเดียว",
            "ตรวจเช็คความพร้อม (ปุ่ม/ตัวละคร/ด่าน) ก่อนแข่ง — เริ่มเกมแล้วขอกลับไปแก้ไขไม่ได้จนกว่ารอบนั้นจะจบ",
            "มีปัญหาข้อขัดข้องระหว่างแข่ง แจ้งทีมงานผู้คุมการแข่งขันได้ทันที",
            "จงใจทำผิดกติกาหรือจงใจหยุดเกม จะถูกปรับแพ้ 1 ยกทันที",
            "ห้ามใช้คำพูดและแสดงกิริยาที่ไม่สุภาพ เสียดสี เยาะเย้ย ถากถางผู้อื่น",
            "คำตัดสินของกรรมการผู้คุมการแข่งขันถือเป็นที่สิ้นสุด",
          ]}
        />
      </>
    ),
  },
  {
    id: "efootball",
    title: "eFootball Mobile",
    subtitle: "แข่งเดี่ยว · On-site",
    color: "bg-emerald-50 text-emerald-700",
    body: (
      <>
        <SubHeading>รูปแบบการแข่งขัน</SubHeading>
        <List
          items={[
            "On-site ทอยเหรียญเลือกทีมเหย้า/ทีมเยือน",
            "แข่งขันประเภทเดี่ยว",
            "Single Elimination",
            "ใช้มือถือ — พาวเวอร์แบงก์ หูฟัง ถุงมือนิ้วใช้ได้ ห้ามใช้ iPad, Tablet หรืออุปกรณ์ดัดแปลงกด Macro (2 คำสั่งในปุ่มเดียว)",
            "เลือกได้ทุกสโมสรหรือทีมชาติที่เข้าร่วมบอลโลกได้ ยกเว้นสโมสรไทยลีก (เกลี่ยค่าพลังนักเตะให้เท่ากันก่อนแข่ง)",
            "แข่งขันเวลา 8 นาที",
            "BO3 / FT2 (ชนะสองในสาม) — มีการต่อเวลาและยิงจุดโทษ",
          ]}
        />
        <SubHeading>การตั้งค่าห้องแข่งขัน (Match Settings)</SubHeading>
        <List
          items={[
            "Match Type: Golden Goal (Off) — แข่งจนจบเวลาปกติ",
            "Injuries: Off",
            "Extra Time: On",
            "Penalty Shootout: On",
            "Substitutions: 5 คน",
            "Number of Substitution Intervals: 3 ครั้ง (ไม่นับช่วงพักครึ่ง)",
          ]}
        />
        <SubHeading>กฎ ระเบียบและข้อบังคับการแข่งขัน</SubHeading>
        <OrderedList
          items={[
            "หากตั้งค่าห้องแข่งขันผิด (เวลา/เลือกนักเตะผิด ฯลฯ) ให้ทำการแข่งขันใหม่เท่านั้น",
            "ทีมงานขอสงวนสิทธิ์เปลี่ยนระบบกติกาตามความจำเป็น โดยไม่ต้องแจ้งนักกีฬาล่วงหน้า",
            "หากมีการตัดสินผิดพลาดเนื่องจากเกมบัค ให้ใช้ดุลพินิจของกรรมการในสนามทันที",
          ]}
        />
      </>
    ),
  },
  {
    id: "fc26",
    title: "EA SPORTS FC™ 26",
    subtitle: "แข่งเดี่ยว · PlayStation 5",
    color: "bg-sky-50 text-sky-700",
    body: (
      <>
        <SubHeading>รูปแบบการแข่งขัน</SubHeading>
        <List
          items={[
            "On-site ทอยเหรียญเลือกทีมเหย้า/ทีมเยือน",
            "แข่งขันประเภทเดี่ยว",
            "Single Elimination — PlayStation 5",
            "แข่งขันเวลา 8 นาที",
            "BO3 / FT2 (ชนะสองในสาม) — มีการต่อเวลาและยิงจุดโทษ",
          ]}
        />
        <SubHeading>กฎ ระเบียบและข้อบังคับการแข่งขัน</SubHeading>
        <OrderedList
          items={[
            "หากตั้งค่าห้องแข่งขันผิด ให้ทำการแข่งขันใหม่เท่านั้น",
            "ทีมงานขอสงวนสิทธิ์เปลี่ยนระบบกติกาตามความจำเป็น โดยไม่ต้องแจ้งล่วงหน้า",
          ]}
        />
        <SubHeading>การตั้งค่าภายในเกม</SubHeading>
        <p className="mb-2 text-sm text-slate-700">
          <strong>1. สโมสรที่ใช้แข่งขัน</strong> — เลือกทีมจาก 5 ลีกใหญ่เท่านั้น: Premier League, LA Liga,
          Bundesliga, Serie A, Ligue 1 ถ้าเลือกทีมชาติ ผู้เล่นทั้งสองฝ่ายต้องเลือกทีมชาติเช่นกัน (เกลี่ยค่าพลังนักเตะเท่ากันทุกครั้ง)
        </p>
        <p className="mb-2 text-sm font-medium text-slate-700">2. การตั้งค่าตัวเกม</p>
        <List
          items={[
            "Match Type: Standard · Gameplay Preset: Competitive",
            "Match Time: Mobile 8 นาที · Game Speed: Normal",
            "Time of Day: Night · Weather: Clear",
            "Injuries: Off · Offsides: On · Bookings: On",
            "Handball: Off (ยกเว้นผู้รักษาประตู)",
            "Extra Time: On · Penalties: On · +1 Sub in Extra Time: On",
            "No. of Sub: 5 · No. of Sub. Intervals: 3 · Condition: Normal (Home & Away)",
          ]}
        />
        <p className="mt-3 mb-2 text-sm font-medium text-slate-700">3. Controller — ใช้จอย PlayStation 5 เท่านั้น ห้ามใช้ Macro</p>
        <List
          items={[
            "Auto Pass Assistance: Semi หรือ Manual",
            "Through Ball Assistance: Semi",
            "Shot Assistance: Assisted หรือ Precision",
            "Defending: Tactical Defending (ห้ามใช้ Legacy Defending)",
            "Timed Finishing: On",
          ]}
        />
        <p className="mt-3 mb-2 text-sm font-medium text-slate-700">4. การตั้งค่ากล้อง (Camera)</p>
        <List
          items={[
            "Camera Type: Tele Broadcast หรือ Co-op",
            "Height: 10–20 · Zoom: 0",
          ]}
        />
        <SubHeading>ข้อปฏิบัติ ข้อห้าม และบทลงโทษ</SubHeading>
        <OrderedList
          items={[
            "ผู้เข้าแข่งขันต้องใส่ชุดที่ใช้ในการแข่งขันเหมือนกันทั้งทีม",
            "ต้องมาถึงสถานที่แข่งขัน/เข้าร่วมแข่งขันตามเวลาที่กำหนด",
            "ห้ามแสดงพฤติกรรมหรือกิริยาที่ไม่เหมาะสม หรือไม่เห็นด้วยกับคำตัดสินบนพื้นฐานของกติกา",
            "ห้ามแสดงพฤติกรรมส่อหรือกิริยาดูถูก ยั่วยุ ผู้เข้าแข่งขันอื่น ทั้งระหว่างแข่งหรือนอกเวลาแข่ง",
            "ห้ามสร้างความสับสนในการระบุตัวตนของนักกีฬา (ชื่อปลอม/บิดเบือนตัวตน)",
            "ห้ามแสดงพฤติกรรมที่ไม่โปร่งใสหรือพยายามโกงไม่ว่ากรณีใด",
            "คณะกรรมการมีสิทธิ์สั่งเลื่อนหรืองดการแข่งขันได้หากมีเหตุจำเป็น ทีมที่เข้าร่วมต้องรับทราบและเรียกร้องใดๆ ไม่ได้",
            "ผู้ควบคุมทีม ผู้ฝึกสอน หัวหน้าทีมและนักกีฬาต้องยอมรับคำตัดสินของคณะกรรมการทุกกรณี",
            "ทีมขอถอนหรือบายโดยไม่มีเหตุผลอันสมควร จะถูกแบนและห้ามแข่งขันตลอดรายการ",
            "ตลอดการแข่งขันต้องประพฤติตนให้เหมาะสม — ทะเลาะวิวาทจะถูกตัดสิทธิ์บุคคลที่ก่อเรื่องและปรับทีมนั้นแพ้ พร้อมรับผิดชอบความเสียหายทั้งทางแพ่งและอาญา",
          ]}
        />
        <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          บทลงโทษ: ตักเตือนด้วยวาจา → ปรับแพ้ในรายการแข่งขัน → ห้ามส่งชื่อเข้าแข่งในรายการที่องค์การบริหารส่วนจังหวัดพิษณุโลกเป็นผู้จัดอีกต่อไป
        </div>
      </>
    ),
  },
  {
    id: "valorant",
    title: "Valorant",
    subtitle: "5vs5 · แข่งออนไลน์ที่บ้าน",
    color: "bg-rose-50 text-rose-700",
    body: (
      <>
        <p className="mb-3 text-sm text-slate-700">
          แข่งขันแบบออนไลน์ ที่บ้านตัวเอง สีละ 1 ทีม ทีมละ 5 คน
        </p>
        <SubHeading>รายละเอียดข้อห้ามระหว่างการแข่งขัน</SubHeading>
        <OrderedList
          items={[
            "รายงานตัวก่อนเวลาแข่งขัน 15 นาที — หากถูกเรียกแข่งแล้วสมาชิกในทีมไม่พร้อมภายใน 5 นาที จะถูกตัดสิทธิ์ทันที",
            <>
              อนุญาตให้นำอุปกรณ์ เช่น หูฟัง มาใช้เองได้ ต้องเซตอุปกรณ์ให้เสร็จภายใน 5 นาทีก่อนเริ่มแข่ง
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                <li>ห้ามใช้โปรแกรม Software ที่เอื้อประโยชน์ต่อการเล่นหรือโปรแกรมโกงเกม</li>
                <li>ห้ามใช้ Software Third-Party ที่เปลี่ยน ratio ของจอภาพหรือ shade สี</li>
                <li>
                  ห้ามใช้บัคของเกมที่เอื้อประโยชน์ต่อการเล่น (การต่อตัวกับเพื่อนร่วมทีม หรือใช้ระเบิด Raze
                  เพื่อขึ้นจุด ไม่นับว่าเป็นบัค) กรณีอื่นกรรมการจะตักเตือน 1 ครั้ง หากมีครั้งที่ 2 ปรับแพ้ทันที
                </li>
              </ul>
            </>,
            "ห้ามทำการใดๆ ที่หยามเกียรติทีมฝ่ายตรงข้าม (ท่าทาง คำพูด หรือการพิมพ์) — เตือนครั้งแรก หากมีครั้งที่ 2 ถือว่าทีมนั้นแพ้ Foul",
            "รอบ Offline ห้าม Live สดระหว่างแข่งขัน แต่บันทึกเป็นหลักฐานได้หากพบว่าอีกฝ่ายโกง — ขอความร่วมมือรักษามารยาทคำพูดและกิริยาต่อทุกคนในงาน",
            <>
              หากพบข้อผิดพลาดด้าน Hardware, Software, PING สูง หรือสภาพร่างกาย สามารถยกมือขอหยุดเกมต่อกรรมการได้
              กรรมการจะวินิจฉัยว่าควรเล่นต่อ หยุดพัก หรือ Restart เกม
              <div className="mt-1.5 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                กรณีหลุดออกจากเกม: ให้ทั้งสองทีมแคปภาพไว้เป็นหลักฐาน หากทีมใดหลุดเกิน 2 ครั้ง ต้องส่งหลักฐานเพื่อยืนยันสิทธิ์ชนะบาย 1 แต้ม
                (ยกเว้นหลุดก่อนเกิด First Blood/Kill แรก)
              </div>
            </>,
            "หยุดเกมได้ 2 ครั้งต่อทีมต่อแมตช์ ต้องไม่หยุดในจังหวะสำคัญ — หากกรรมการวินิจฉัยว่าเป็นการก่อกวน/ประวิงเวลา และมีครั้งที่ 2 ถือว่าทีมนั้นแพ้ Foul",
            "คำตัดสินของกรรมการผู้คุมการแข่งขันถือเป็นที่สิ้นสุดในทุกกรณี",
          ]}
        />
      </>
    ),
  },
  {
    id: "freefire",
    title: "Free Fire",
    subtitle: "Battle Royale 3 วัน · เก็บแต้มสะสม",
    color: "bg-amber-50 text-amber-700",
    body: (
      <>
        <p className="mb-3 text-sm text-slate-700">สีละ 3 ทีม ทีมละ 4 คน แข่งแบบ Battle Royale 3 วัน เก็บแต้มสะสม ที่ห้อง DEPA</p>
        <SubHeading>การตั้งค่าเกม (อ้างอิง Free Fire World Series Thailand 2025 Fall)</SubHeading>
        <List
          items={[
            "ปิดใช้งานค่าสถานะปืนจากสกินอาวุธ",
            "เปิดการใช้งานระบบชุบชีวิต",
            "เปิดใช้งานภารกิจภายในเกม (In-game Mission) / ปิดใช้งานภารกิจรวมของแผนที่ (In-match Quest)",
            "ปิดระบบสุ่มวงเกิดของระดับสูง (High Tier Loot Zone)",
            "เปิดใช้งานมุมกล้องหลังถูกกำจัด และมุมมองชุดตัวละครแบบเดียวกัน",
            "ปิดระบบแสดงชื่อตัวละครในเกม และปิดระบบแสดงรายงานการกำจัด (Kill Feed)",
            "เปิดระบบป้องกันการใช้งานเครื่องจำลองโปรแกรมเล่นผ่านคอมพิวเตอร์ (Emulator)",
          ]}
        />
        <SubHeading>แผนที่รอบคัดเลือก</SubHeading>
        <p className="text-sm text-slate-700">รอบคัดเลือก รอบที่ 1 แข่งขัน 5 แผนที่ — สุ่มแมพทั้งหมด</p>

        <SubHeading>กติกาการนับคะแนนและการจัดอันดับ</SubHeading>
        <p className="mb-2 text-sm text-slate-700">การกำจัดศัตรู 1 ตัว (Eliminated) ได้รับ 1 คะแนน</p>
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-3 py-2 text-left font-medium">อันดับที่ได้รับ</th>
                <th className="px-3 py-2 text-left font-medium">คะแนน</th>
                <th className="px-3 py-2 text-left font-medium">อันดับที่ได้รับ</th>
                <th className="px-3 py-2 text-left font-medium">คะแนน</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["อันดับ 1 (BOOYAH)", "12", "อันดับ 7", "4"],
                ["อันดับ 2", "9", "อันดับ 8", "3"],
                ["อันดับ 3", "8", "อันดับ 9", "2"],
                ["อันดับ 4", "7", "อันดับ 10", "1"],
                ["อันดับ 5", "6", "อันดับ 11", "0"],
                ["อันดับ 6", "5", "อันดับ 12", "0"],
              ].map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                  {row.map((cell, j) => (
                    <td key={j} className="px-3 py-1.5 text-slate-700">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-xs font-medium text-amber-800">
          ทีมสีที่กำจัดศัตรูได้มากที่สุดตลอด 3 วันการแข่งขัน ได้รับคะแนนพิเศษ +5 คะแนน
        </div>
      </>
    ),
  },
];

function AccordionItem({ section, isOpen, onToggle }: { section: Section; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
      >
        <div className="flex items-center gap-3">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${section.color}`}>
            {section.title}
          </span>
          {section.subtitle && (
            <span className="text-xs text-slate-400">{section.subtitle}</span>
          )}
        </div>
        <span className={`text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}>▾</span>
      </button>
      {isOpen && <div className="border-t border-slate-100 px-4 py-4">{section.body}</div>}
    </div>
  );
}

export default function EsportRulesPage() {
  const [openId, setOpenId] = useState<string | null>("rov");

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">กฎการแข่งขัน E-sport</h1>
        <p className="mt-1 text-sm text-slate-500">
          รวมกติกาการแข่งขันของแต่ละเกม — แตะที่ชื่อเกมเพื่อดูรายละเอียด
        </p>
      </div>

      <div className="space-y-3">
        {SECTIONS.map((s) => (
          <AccordionItem
            key={s.id}
            section={s}
            isOpen={openId === s.id}
            onToggle={() => setOpenId(openId === s.id ? null : s.id)}
          />
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-2 text-sm font-medium text-slate-900">สถานที่แข่งขัน</p>
        <p className="text-sm text-slate-700">
          ห้องอีสปอร์ต — ใช้แข่ง eFootball, FC 26, Street Fighter 6
          <br />
          ห้อง DEPA — ใช้แข่ง Free Fire และ ROV
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-2 text-sm font-medium text-slate-900">ติดตามผลการแข่งขัน (Challonge)</p>
        <div className="grid gap-1.5 text-sm sm:grid-cols-2">
          {[
            ["Valorant", "https://challonge.com/vyyjszqe"],
            ["FC 26 ชาย", "https://challonge.com/8nt8bsi2"],
            ["FC 26 หญิง", "https://challonge.com/i48t5yja"],
            ["Efootball ม.ต้น", "https://challonge.com/5mnaq3fx"],
            ["Efootball ม.ปลาย", "https://challonge.com/ppnz8q9l"],
            ["Street Fighter 6 ม.ต้น", "https://challonge.com/r9nws6cf"],
            ["Street Fighter 6 ม.ปลาย", "https://challonge.com/8kt3vudj"],
            ["Free Fire", "https://challonge.com/ll1k9m8f"],
            ["ROV ม.ต้น", "https://challonge.com/xdi70u2o"],
            ["ROV ม.ปลาย", "https://challonge.com/ppnz8q9l"],
          ].map(([label, url]) => (
            <Link
              key={label}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 underline hover:text-indigo-700"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
