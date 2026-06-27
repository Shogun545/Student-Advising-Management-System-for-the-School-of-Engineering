/**
 * Normalizers for Advisor Log data
 * แปลง API response เป็น normalized format สำหรับ UI
 */

import { pick, toNum } from "../formatters";
import type { AdvisorLogNorm, AppointmentNorm, LogStatus } from "@/src/interfaces/advisorlog";

/**
 * Normalize raw appointment data จาก API
 */
export function normalizeAppointment(raw: any): AppointmentNorm {
    const id = toNum(pick(raw, ["ID", "id", "appointmentId", "appointment_id"], 0));

    const topic = String(
        pick(raw, ["TopicName", "topicName", "topic"], "") ||
        pick(raw?.Topic, ["Name", "name"], "") ||
        pick(raw?.topic, ["name"], "")
    ) || "ไม่ระบุหัวข้อ";

    // ดักจับทุก Field ที่เป็นไปได้จาก DB
    // Case 1: startAt มีอยู่แล้ว (เช่น จาก advisor_logs endpoint)
    let startAt = String(
        pick(raw, [
            "start_time", "startTime", "StartAt", "startAt", "start_at",
            "appointment_time", "appointmentTime"
        ], "")
    ) || undefined;

    // Case 2: ถ้าไม่มี startAt ให้รวม date + time_slot (เช่น จาก appointments endpoint)
    if (!startAt) {
        const dateVal = pick<string>(raw, ["date", "Date", "appointment_date", "AppointmentDate"], "");
        const timeSlot = pick<string>(raw, ["time_slot", "timeSlot", "TimeSlot"], "");

        if (dateVal && timeSlot) {
            // แยกเอาเวลาเริ่มจาก time_slot (เช่น "09:00 - 09:30" -> "09:00")
            const startTime = timeSlot.split("-")[0]?.trim() || "";
            if (startTime) {
                // รวมเป็น ISO format: "2026-01-10T09:00:00"
                startAt = `${dateVal}T${startTime}:00`;
            }
        }
    }

    const userObj = raw?.student_user || raw?.StudentUser || raw?.student || raw?.Student || {};

    const firstName = String(
        pick(userObj, ["FirstName", "first_name"], "") ||
        pick(raw, ["student_first_name", "first_name"], "")
    );
    const lastName = String(
        pick(userObj, ["LastName", "last_name"], "") ||
        pick(raw, ["student_last_name", "last_name"], "")
    );

    let fullName = firstName || lastName ? `${firstName} ${lastName}`.trim() : "";
    if (!fullName) {
        fullName = String(pick(raw, ["studentName", "fullName", "student_name"], "ไม่ระบุชื่อ"));
    }

    const sutId = String(
        pick(raw, ["sutId", "sut_id", "StudentSutID"], "") ||
        pick(userObj, ["SutID", "sutId", "sut_id"], "")
    );

    return { id, topic, startAt, student: { sutId, fullName } };
}

/**
 * Normalize raw advisor log data จาก API
 */
export function normalizeLog(raw: any): AdvisorLogNorm {
    const id = toNum(pick(raw, ["ID", "id"], 0));
    const appointmentId = toNum(pick(raw, ["AppointmentID", "appointmentId", "appointment_id"], 0));
    const status = pick<string>(raw, ["Status", "status"], "Draft") as LogStatus;
    const requiresReport = Boolean(pick(raw, ["RequiresReport", "requiresReport"], false));
    const fileName = pick<string>(raw, ["FileName", "fileName"], "");
    const createdAt = pick<string>(raw, ["CreatedAt", "createdAt"], "");

    return { id, appointmentId, status, requiresReport, fileName, createdAt };
}

/**
 * เช็คว่า Appointment เป็น Status Completed หรือไม่
 */
export function isCompletedAppointment(item: any): boolean {
    const statusId = item.appointment_status_id || item.appointmentStatusId || item.status_id || 0;
    const statusCode = item.status_code || item.AppointmentStatus?.status_code || "";
    return statusId === 5 || statusCode === "COMPLETED";
}
