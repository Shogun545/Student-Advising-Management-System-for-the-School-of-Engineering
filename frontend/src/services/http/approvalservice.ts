import { apiClient } from "./apiclient";

// ==============================
// Types
// ==============================
export type AppointmentStatus = "PENDING" | "APPROVED" | "RESCHEDULE";
export type ViewMode = "PENDING" | "DONE" | "ALL";

export type AppointmentListRow = {
  id: number;
  studentName: string;
  sutId: string;
  topic: string;
  submittedAt: string;
  status: AppointmentStatus;
};

export type AppointmentDetail = {
  id: number;
  studentName: string;
  sutId: string;
  topic: string;
  submittedAt: string;
  description: string;
  status: AppointmentStatus;
};

export type ReschedulePayload = {
  new_date: string; // YYYY-MM-DD
  new_start_time: string; // HH:mm
  new_end_time: string; // HH:mm
  reason?: string;
};

// ==============================
// Helpers
// ==============================
const normalizeAppointmentStatus = (raw: unknown): AppointmentStatus => {
  // ---- รองรับ id (1/2/3) ----
  if (raw === 1 || String(raw) === "1") return "PENDING";
  if (raw === 2 || String(raw) === "2") return "APPROVED";
  if (raw === 3 || String(raw) === "3") return "RESCHEDULE";

  const s = String(raw ?? "").trim().toUpperCase();

  // ---- รองรับ status_code ----
  if (s === "PENDING") return "PENDING";
  if (s === "APPROVED") return "APPROVED";
  if (s === "RESCHEDULE" || s === "RESCHEDULED") return "RESCHEDULE";

  // ---- รองรับชื่อไทย (status_name) ----
  if (s.includes("รอพิจารณา")) return "PENDING";
  if (s.includes("อนุมัติแล้ว")) return "APPROVED";
  if (s.includes("เสนอเวลาใหม่")) return "RESCHEDULE";

  return "PENDING";
};

const str = (v: any, fallback = "-") => {
  const x = String(v ?? "").trim();
  return x.length ? x : fallback;
};

const pick = (...vals: any[]) => {
  for (const v of vals) {
    if (v !== undefined && v !== null && String(v).trim() !== "") return v;
  }
  return undefined;
};

const formatThaiDate = (raw: unknown) => {
  if (!raw) return "-";
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("th-TH");
};

// ==============================
// APIs (ตาม backend route ของส้มๆ)
// ==============================

// /**
//  * GET /api/advisor/appointments
//  * - backend ส่ง shape ใกล้ ๆ dto.AdvisorIncomingAppointmentResponse:
//  *   {
//  *     appointment_id, sut_id, student_name, topic, date, status, ...
//  *   }
//  */
// export async function listIncomingAppointments(): Promise<AppointmentListRow[]> {
//   try {
//     const res = await apiClient.get("/api/advisor/appointments");
//     const data = (res.data || []) as any[];

//     return data.map((a) => ({
//       id: Number(pick(a?.appointment_id, a?.AppointmentID, a?.id, a?.ID) ?? 0),
//       studentName: str(pick(a?.student_name, a?.StudentName)),
//       sutId: str(pick(a?.sut_id, a?.SutID, a?.sutId)),
//       topic: str(pick(a?.topic, a?.Topic)),
//       // date ที่ backend ส่งมาเป็น "YYYY-MM-DD" อยู่แล้ว (หรือบางทีเป็น created_at)
//       submittedAt: str(pick(a?.date, a?.Date, a?.created_at, a?.CreatedAt)),
//       status: normalizeAppointmentStatus(pick(a?.status, a?.Status)),
//     }));
//   } catch (err: any) {
//     throw new Error(
//       err.response?.data?.message || "โหลดรายการคำขอนัดหมายของอาจารย์ล้มเหลว"
//     );
//   }
// }

// /**
//  * helper: filter ตามแท็บ (ให้ตรง logic UI ของส้มๆ)
//  * - DONE = status !== PENDING
//  */
// export async function fetchAdvisorAppointments(
//   mode: ViewMode
// ): Promise<AppointmentListRow[]> {
//   const all = await listIncomingAppointments();
//   if (mode === "PENDING") return all.filter((x) => x.status === "PENDING");
//   if (mode === "DONE") return all.filter((x) => x.status !== "PENDING");
//   return all;
// }

/**
 * GET /api/appointments/:id  (หน้า detail)
 * backend service.go ส่ง shape แบบ:
 * {
 *   id, description, created_at,
 *   student_user: { first_name, last_name, sut_id, major },
 *   appointment_status: { status_code, status },
 *   appointment_date, start_time, end_time, appointment_status_id
 * }
 */
export async function getAppointmentById(
  id: number
): Promise<AppointmentDetail> {
  try {
    const res = await apiClient.get(`/api/appointments/${id}`);
    const appt = res.data;

    const apptId = Number(pick(appt?.id, appt?.ID) ?? 0);

    const firstName =
      pick(appt?.student_user?.first_name, appt?.student_user?.FirstName) ?? "";
    const lastName =
      pick(appt?.student_user?.last_name, appt?.student_user?.LastName) ?? "";
    const studentName =
      `${String(firstName)} ${String(lastName)}`.trim() || "-";

    const sutId = str(
      pick(appt?.student_user?.sut_id, appt?.student_user?.SutID)
    );

    const description = str(pick(appt?.description, appt?.Description));
    const submittedAt = formatThaiDate(pick(appt?.created_at, appt?.CreatedAt));

    const rawStatus =
      pick(
        appt?.appointment_status?.status_code,
        appt?.appointment_status?.StatusCode,
        appt?.appointment_status?.status,
        appt?.appointment_status?.Status
      ) ?? "PENDING";

    // NOTE: UI เดิมของส้มๆ ใช้ "topic" โชว์เป็นหัวข้อ
    // แต่ endpoint detail ตอนนี้ส่ง "description" ชัวร์สุด
    // เลยให้ topic = (ถ้ามี topic ส่งมา) ไม่งั้น fallback เป็น description
    const topic = str(pick(appt?.topic, appt?.Topic), description);

    return {
      id: apptId,
      studentName,
      sutId,
      topic,
      description,
      submittedAt,
      status: normalizeAppointmentStatus(rawStatus),
    };
  } catch (err: any) {
    throw new Error(
      err.response?.data?.message || "โหลดรายละเอียดคำขอนัดหมายล้มเหลว"
    );
  }
}

/**
 * ✅ backend ของส้มๆ คือ POST
 * POST /api/advisor/appointments/:id/approve
 */
export async function approveAppointment(id: number) {
  try {
    const res = await apiClient.post(`/api/advisor/appointments/${id}/approve`);
    return res.data;
  } catch (err: any) {
    throw new Error(err.response?.data?.message || "อนุมัติคำขอล้มเหลว");
  }
}

/**
 * ✅ backend ของส้มๆ คือ POST
 * POST /api/advisor/appointments/:id/reschedule
 * (กรณีอาจารย์เสนอวัน/เวลาใหม่ "พร้อม payload")
 */
export async function rescheduleAppointment(
  id: number,
  payload: ReschedulePayload
) {
  try {
    const res = await apiClient.post(
      `/api/advisor/appointments/${id}/reschedule`,
      payload
    );
    return res.data;
  } catch (err: any) {
    throw new Error(err.response?.data?.message || "เสนอเวลาใหม่ล้มเหลว");
  }
}

/**
 * ✅ แบบที่ 2 (ดีที่สุด): อาจารย์กดปุ่มเดียว "ขอให้นักศึกษาเสนอเวลาใหม่"
 * POST /api/advisor/appointments/:id/request-reschedule
 * - ไม่มี body
 * - backend จะ set status -> RESCHEDULE และยิง noti ไปหานักศึกษา
 */
export async function requestReschedule(id: number) {
  try {
    const res = await apiClient.post(
      `/api/advisor/appointments/${id}/request-reschedule`
    );
    return res.data;
  } catch (err: any) {
    throw new Error(err.response?.data?.message || "ส่งแจ้งเตือนล้มเหลว");
  }
}

