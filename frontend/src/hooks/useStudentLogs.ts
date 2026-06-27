/**
 * useStudentLogs Hook
 * Fetch และ state management สำหรับหน้า Student Advisor Logs
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListAdvisorLogsByStudent } from "@/src/services/http/advisorlog";
import { pick, decodeJwtPayload } from "@/src/utils/formatters";

// Types
export type StudentLogStatus =
    | "PendingReport"
    | "Submitted"
    | "Waiting for Review"
    | "Need Revision"
    | "Completed"
    | "Approved"
    | "Draft";;

export type StudentLogTab = "ALL" | "PENDING" | "COMPLETED";

export interface StudentLogItem {
    id: number;
    appointmentId?: number;
    title: string;
    body: string;
    status: StudentLogStatus;
    requiresReport: boolean;
    fileName?: string;
    createdAt?: string;
    advisorName: string;
}

export interface StudentLogBadgeConfig {
    color: string;
    text: string;
}

// Helpers
export function getDeadline(startDateStr?: string): Date | null {
    if (!startDateStr) return null;
    const startDate = new Date(startDateStr);
    const deadline = new Date(startDate);
    deadline.setDate(startDate.getDate() + 7);
    return deadline;
}

export function getLogBadgeConfig(
    status: string,
    isOverdue: boolean
): StudentLogBadgeConfig {
    const isCompleted = ["Completed", "Approved"].includes(status);
    const isRevision = status === "Need Revision";
    const isSubmitted = ["Submitted", "Waiting for Review"].includes(status);

    if (isCompleted) {
        return { color: "bg-green-100 text-green-700 border-green-200", text: "เสร็จสิ้น" };
    }
    if (isRevision) {
        return { color: "bg-red-100 text-red-700 border-red-200", text: "แก้ไขงาน" };
    }
    if (isSubmitted) {
        return { color: "bg-blue-100 text-blue-700 border-blue-200", text: "รอตรวจ" };
    }
    if (isOverdue) {
        return { color: "bg-orange-100 text-orange-700 border-orange-200", text: "เลยกำหนดส่ง" };
    }
    if (status === "PendingReport") {
        return { color: "bg-yellow-100 text-yellow-700 border-yellow-200", text: "รอส่งรายงาน" };
    }
    return { color: "bg-gray-100 text-gray-600 border-gray-200", text: status || "-" };
}

// Normalizer
function normalizeStudentLog(it: any): StudentLogItem {
    const appt = it.Appointment || it.appointment || {};
    const advUser = appt.AdvisorUser || appt.advisor_user || appt.advisorUser || {};

    let advName = "";
    if (advUser.FirstName || advUser.first_name) {
        const f = advUser.FirstName || advUser.first_name || "";
        const l = advUser.LastName || advUser.last_name || "";
        advName = `${f} ${l}`.trim();
    } else {
        advName = advUser.FullName || advUser.fullName || advUser.Name || advUser.name || "";
    }
    if (!advName) {
        advName = appt.AdvisorName || appt.advisorName || appt.advisor_name || "ไม่ระบุชื่ออาจารย์";
    }

    return {
        id: Number(pick(it, ["ID", "id"], 0)) || 0,
        appointmentId: pick(it, ["AppointmentID", "appointmentId"], undefined),
        title: pick(it, ["Title", "title"], ""),
        body: pick(it, ["Body", "body"], ""),
        status: pick(it, ["Status", "status"], "PendingReport") as StudentLogStatus,
        requiresReport: Boolean(pick(it, ["RequiresReport", "requiresReport"], false)),
        fileName: pick(it, ["FileName", "fileName"], "") || undefined,
        createdAt: pick(it, ["CreatedAt", "createdAt"], "") || undefined,
        advisorName: advName,
    };
}

// Hook
export function useStudentLogs() {
    const router = useRouter();
    const [logs, setLogs] = useState<StudentLogItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<StudentLogTab>("PENDING");

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const token = typeof window !== "undefined"
                ? localStorage.getItem("token") || localStorage.getItem("access_token")
                : null;

            if (!token) {
                router.push("/login");
                return;
            }

            const payload = decodeJwtPayload(token);
            const userId = Number(payload?.user_id ?? payload?.userId ?? payload?.uid ?? 0);
            if (!userId) throw new Error("Invalid Token: user_id not found");

            const res = await ListAdvisorLogsByStudent(userId);
            if (!res.success) throw new Error(res.message || "โหลดบันทึกไม่สำเร็จ");

            let arr: any[] = res.data?.data ?? res.data ?? [];
            if (!Array.isArray(arr)) arr = arr ? [arr] : [];

            const mapped = arr
                .map(normalizeStudentLog)
                .filter((x) => x.id > 0 && x.status !== "Draft")
                .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

            setLogs(mapped);

            // Auto-switch to ALL if no pending
            const hasPending = mapped.some(
                (l) => l.status === "PendingReport" || l.status === "Need Revision" ||
                    (l.requiresReport && !["Completed", "Approved"].includes(l.status))
            );
            if (!hasPending) setActiveTab("ALL");

        } catch (e: any) {
            setError(e?.message ?? "เกิดข้อผิดพลาด");
            setLogs([]);
        } finally {
            setLoading(false);
        }
    }, [router]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    // Filter by tab
    const filteredLogs = useMemo(() => {
        return logs.filter((log) => {
            const isDone = ["Completed", "Approved"].includes(log.status);
            if (activeTab === "PENDING") return !isDone && log.requiresReport;
            if (activeTab === "COMPLETED") return isDone;
            return true; // ALL
        });
    }, [logs, activeTab]);

    // Counts
    const pendingCount = logs.filter(
        (l) => l.requiresReport && !["Completed", "Approved"].includes(l.status)
    ).length;

    return {
        logs: filteredLogs,
        loading,
        error,
        activeTab,
        setActiveTab,
        pendingCount,
        reload: fetchLogs,
    };
}
