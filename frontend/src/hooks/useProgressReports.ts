/**
 * useProgressReports Hook
 * Fetch และ state management สำหรับหน้า Progress Reports
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/src/services/http/apiclient";
import { pick, toNum } from "@/src/utils/formatters";

// Types
export type ReportStatus =
    | "Draft"
    | "Pending"
    | "PendingReport"
    | "Submitted"
    | "Reported"
    | "Pending Revision"
    | "Completed"
    | "In Progress";

export type ReportTone = "gray" | "info" | "warn" | "error" | "success";

export interface ProgressReportItem {
    id: number;
    appointmentId: number;
    title: string;
    body: string;
    status: ReportStatus;
    requiresReport: boolean;
    createdAt: string;
    studentName: string;
    topic: string;
    startAt: string;
}

export interface ProgressStats {
    total: number;
    waiting: number;
    revision: number;
    pending: number;
}

// Helpers
export function getReportTone(status: ReportStatus): ReportTone {
    switch (status) {
        case "Submitted":
        case "Reported":
            return "info";
        case "Pending Revision":
            return "error";
        case "Completed":
            return "success";
        case "Pending":
        case "Draft":
        case "PendingReport":
            return "warn";
        default:
            return "gray";
    }
}

export function getReportStatusLabel(status: ReportStatus, requiresReport: boolean): string {
    if (!requiresReport) return "ไม่ต้องส่งรายงาน";
    switch (status) {
        case "Pending":
        case "Draft":
        case "PendingReport":
            return "รอนักศึกษาส่งงาน";
        case "Submitted":
        case "Reported":
            return "รออาจารย์ตรวจสอบ";
        case "Pending Revision":
            return "ตีกลับให้แก้ไข";
        case "Completed":
            return "ตรวจสอบเรียบร้อย";
        default:
            return "กำลังดำเนินการ";
    }
}

export function isReportActionable(status: ReportStatus): boolean {
    return ["Submitted", "Reported", "Completed"].includes(status);
}

// Normalizer
function normalizeReport(raw: any): ProgressReportItem {
    const id = toNum(pick(raw, ["id", "ID", "log_id"], 0));
    const appointmentId = toNum(pick(raw, ["appointment_id", "AppointmentID", "appointmentId"], 0));
    const status = pick<ReportStatus>(raw, ["status", "Status"], "Pending");
    const requiresReport = Boolean(pick(raw, ["requires_report", "RequiresReport", "requiresReport"], false));
    const title = String(pick(raw, ["title", "Title"], "บันทึกการให้คำปรึกษา"));
    const body = String(pick(raw, ["body", "Body"], ""));
    const createdAt = String(pick(raw, ["created_at", "CreatedAt", "createdAt"], ""));

    const startAt = String(
        raw?.appointment?.start_at ||
        raw?.Appointment?.StartAt ||
        raw?.start_at ||
        createdAt
    );

    let studentName = "-";
    if (raw?.appointment?.studentName) studentName = raw.appointment.studentName;
    else if (raw?.student_name) studentName = raw.student_name;
    else if (raw?.student?.first_name) studentName = `${raw.student.first_name} ${raw.student.last_name || ""}`;

    let topic = pick<string>(raw, ["topic", "TopicName"], "-");
    if (topic === "-" && raw?.appointment?.topic) topic = raw.appointment.topic;

    return {
        id,
        appointmentId,
        title,
        body,
        status,
        requiresReport,
        createdAt,
        studentName: studentName.trim(),
        topic: String(topic),
        startAt,
    };
}

// Hook
export function useProgressReports() {
    const [rows, setRows] = useState<ProgressReportItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await apiClient.get("/api/advisor_logs");
            const rawData = Array.isArray(res.data) ? res.data : (res.data?.data || []);

            const normalized = rawData
                .map(normalizeReport)
                .filter((x: ProgressReportItem) => x.id > 0 && x.requiresReport);

            setRows(normalized);
        } catch (e: any) {
            console.error("Load Error:", e);
            setError("ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่ภายหลัง");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    // Sort by priority
    const sortedRows = useMemo(() => {
        return [...rows].sort((a, b) => {
            const score = (s: ReportStatus) => {
                if (s === "Submitted" || s === "Reported") return 4;
                if (s === "Pending Revision") return 3;
                if (s === "Pending" || s === "Draft" || s === "PendingReport") return 2;
                return 1;
            };
            const diff = score(b.status) - score(a.status);
            if (diff !== 0) return diff;
            return new Date(b.startAt).getTime() - new Date(a.startAt).getTime();
        });
    }, [rows]);

    // Stats
    const stats: ProgressStats = useMemo(() => ({
        total: rows.length,
        waiting: rows.filter((r) => r.status === "Submitted" || r.status === "Reported").length,
        revision: rows.filter((r) => r.status === "Pending Revision").length,
        pending: rows.filter((r) => ["Pending", "Draft", "PendingReport"].includes(r.status)).length,
    }), [rows]);

    return {
        rows: sortedRows,
        loading,
        error,
        stats,
        reload: load,
    };
}
