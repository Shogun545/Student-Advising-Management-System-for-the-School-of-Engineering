/**
 * useAdvisorLogs Hook
 * Fetch และจัดการข้อมูล Advisor Logs + Appointments
 */

"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { apiClient } from "@/src/services/http/apiclient";
import { ListAdvisorLogs, ListAdvisorLogsByStudent } from "@/src/services/http/advisorlog";
import { getAdvisorIdFromToken } from "@/src/utils/auth";
import { normalizeAppointment, normalizeLog, isCompletedAppointment } from "@/src/utils/normalizers/advisorlog";
import type { CardData, AdvisorLogNorm } from "@/src/interfaces/advisorlog";

type TabType = "todo" | "history";

/**
 * Fetch appointments ที่ Done แล้ว
 */
async function fetchDoneAppointments(studentId?: string) {
    const advisorId = getAdvisorIdFromToken();
    const candidates = [
        "/api/advisor/me/appointments",
        "/api/appointments",
        "/api/advisor/appointments",
    ];

    const params: Record<string, any> = {};
    if (advisorId) params.advisor_id = advisorId;
    if (studentId) params.studentId = studentId;

    for (const url of candidates) {
        try {
            const resp = await apiClient.get(url, { params });
            const payload = resp.data?.data ?? resp.data ?? [];
            return Array.isArray(payload) ? payload : [payload];
        } catch {
            continue;
        }
    }
    return [];
}

interface UseAdvisorLogsOptions {
    studentId?: string;
}

interface UseAdvisorLogsReturn {
    allItems: CardData[];
    displayItems: CardData[];
    loading: boolean;
    error: string | null;
    activeTab: TabType;
    setActiveTab: (tab: TabType) => void;
    todoCount: number;
    refetch: () => void;
}

export function useAdvisorLogs(options: UseAdvisorLogsOptions = {}): UseAdvisorLogsReturn {
    const { studentId } = options;

    const [allItems, setAllItems] = useState<CardData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<TabType>("todo");

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // 1. Fetch Appointments
            const apptsRaw = await fetchDoneAppointments(studentId || undefined);

            // กรองเฉพาะ Completed (Status ID 5)
            const apptsArr = apptsRaw
                .filter(isCompletedAppointment)
                .map(normalizeAppointment)
                .filter((a) => a.id > 0);

            // 2. Fetch Logs
            let logsRaw: any[] = [];
            const logRes = studentId
                ? await ListAdvisorLogsByStudent(studentId)
                : await ListAdvisorLogs();

            if (logRes.success) {
                logsRaw = logRes.data?.data ?? logRes.data ?? [];
            }
            if (!Array.isArray(logsRaw)) logsRaw = [];

            const logByAppt = new Map<number, AdvisorLogNorm>();
            logsRaw.forEach((l) => {
                const nl = normalizeLog(l);
                if (nl.appointmentId) logByAppt.set(nl.appointmentId, nl);
            });

            // 3. Merge
            const merged: CardData[] = apptsArr.map((appt) => ({
                appointment: appt,
                advisorLog: logByAppt.get(appt.id) ?? null,
            }));

            // 4. Sort by Date Descending
            merged.sort((a, b) => {
                const safeA = (a.appointment.startAt || "").replace(" ", "T");
                const safeB = (b.appointment.startAt || "").replace(" ", "T");
                const tA = safeA ? new Date(safeA).getTime() : 0;
                const tB = safeB ? new Date(safeB).getTime() : 0;
                return tB - tA;
            });

            setAllItems(merged);
        } catch (e) {
            console.error(e);
            setError("ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่อีกครั้ง");
        } finally {
            setLoading(false);
        }
    }, [studentId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // แยกข้อมูลตาม Tab
    const displayItems = useMemo(() => {
        if (activeTab === "todo") {
            return allItems.filter((i) => !i.advisorLog || i.advisorLog.status === "Draft");
        } else {
            return allItems.filter((i) => i.advisorLog && i.advisorLog.status !== "Draft");
        }
    }, [allItems, activeTab]);

    const todoCount = useMemo(
        () => allItems.filter((i) => !i.advisorLog || i.advisorLog.status === "Draft").length,
        [allItems]
    );

    return {
        allItems,
        displayItems,
        loading,
        error,
        activeTab,
        setActiveTab,
        todoCount,
        refetch: fetchData,
    };
}
