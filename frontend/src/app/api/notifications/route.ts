// frontend/src/app/api/notifications/route.ts
import { NextResponse } from "next/server";

// ✅ Mock API สำหรับ Selenium IDE + UI Notification
// - มีทั้ง inbox และตัวอย่างที่อยู่ "ถังขยะ" (ให้ Topbar ไปจัดการด้วย localStorage ได้)
// - ใส่ created_at แบบคงที่ (เพื่อ assert ได้ง่าย ไม่เปลี่ยนทุกครั้งที่ refresh)

export async function GET(request: Request) {
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "50");

  const data = [
    {
      id: 1,
      topic: "อนุมัติการนัดหมาย",
      message: "อาจารย์อนุมัติการนัดหมายแล้ว",
      is_read: false,
      appointment_id: 101,
      created_at: "2026-01-08T14:20:00.000Z",
      reminder_at: null,
    },
    {
      id: 2,
      topic: "ประกาศมหาวิทยาลัย",
      message: "วันหยุดพิเศษประจำปี",
      is_read: true,
      appointment_id: null,
      created_at: "2026-01-08T13:05:00.000Z",
      reminder_at: null,
    },
    // ✅ เพิ่มตัวอย่าง noti นัดหมายอีกอัน เพื่อทดสอบตั้งเตือนหลายรายการ
    {
      id: 3,
      topic: "เสนอเวลาใหม่",
      message: "อาจารย์ขอให้เสนอเวลานัดใหม่ กรุณาเลือกเวลาที่สะดวก",
      is_read: false,
      appointment_id: 102,
      created_at: "2026-01-07T10:10:00.000Z",
      reminder_at: null,
    },
  ].slice(0, Number.isFinite(limit) ? limit : 50);

  // กัน cache เพื่อให้แก้โค้ดแล้วเห็นทันที
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
