/**
 * useReportReview Hook
 * Fetch และ state management สำหรับหน้า Review Detail
 */

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";

import { GetAdvisorLogByID } from "@/src/services/http/advisorlog";
import { GetProgressReportByLogID, ReviewProgressReport } from "@/src/services/http/progressreport";
import { apiClient } from "@/src/services/http/apiclient";
import { pick, toNum } from "@/src/utils/formatters";

// Types
export type ReviewStatus = "Completed" | "Need Revision";

export interface ReviewLog {
    id: number;
    title: string;
    body: string;
    createdAt: string;
    fileName?: string;
    filePath?: string;
}

export interface ReviewReport {
    id: number;
    status: string;
    body: string;
    fileName?: string;
    filePath?: string;
    createdAt: string;
    feedbacks: Feedback[];
}

export interface Feedback {
    id: number;
    body: string;
    createdAt: string;
}

export interface StatusConfig {
    color: string;
    label: string;
    tone: "success" | "error" | "info" | "warn";
}

// API Base URL
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

// Helpers
export function getFileUrl(path?: string): string {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    const cleanPath = path.replace(/\\/g, "/").replace(/^\//, "");
    return `${API_BASE.replace(/\/$/, "")}/${cleanPath}`;
}

export function getStatusConfig(status?: string): StatusConfig {
    const s = status || "";
    if (s === "Completed") {
        return { color: "text-green-600 bg-green-50 border-green-200", label: "อนุมัติแล้ว", tone: "success" };
    }
    if (s === "Need Revision") {
        return { color: "text-red-600 bg-red-50 border-red-200", label: "รอแก้ไข", tone: "error" };
    }
    if (["Submitted", "Waiting for Review", "PendingReport"].includes(s)) {
        return { color: "text-blue-600 bg-blue-50 border-blue-200", label: "รอตรวจ", tone: "info" };
    }
    return { color: "text-orange-600 bg-orange-50 border-orange-200", label: "รอนักศึกษาส่งงาน", tone: "warn" };
}

// Normalizers
function normalizeLog(raw: any): ReviewLog | null {
    if (!raw) return null;
    let data = raw?.data?.data || raw?.data || raw;

    return {
        id: toNum(pick(data, ["id", "ID"], 0)),
        title: String(pick(data, ["title", "Title", "topic", "TopicName"], "-")),
        body: String(pick(data, ["body", "Body", "description"], "-")),
        createdAt: String(pick(data, ["created_at", "createdAt", "CreatedAt"], "")),
        fileName: pick(data, ["file_name", "fileName", "FileName"], undefined),
        filePath: pick(data, ["file_path", "filePath", "FilePath"], undefined),
    };
}

function normalizeReport(raw: any): ReviewReport | null {
    if (!raw) return null;
    const data = Array.isArray(raw) ? raw[0] : raw;
    if (!data) return null;

    return {
        id: toNum(pick(data, ["id", "ID"], 0)),
        status: String(pick(data, ["status", "Status"], "Pending")),
        body: String(pick(data, ["body", "Body", "description"], "")),
        fileName: pick(data, ["file_name", "fileName", "FileName"], undefined),
        filePath: pick(data, ["file_path", "filePath", "FilePath"], undefined),
        createdAt: String(pick(data, ["created_at", "createdAt", "CreatedAt", "submitted_at"], "")),
        feedbacks: (data.feedbacks || data.Feedbacks || []).map((fb: any) => ({
            id: fb.ID || fb.id || 0,
            body: fb.Body || fb.body || "",
            createdAt: fb.CreatedAt || fb.created_at || "",
        })),
    };
}

// Hook
export function useReportReview(logId: number) {
    const router = useRouter();
    const [log, setLog] = useState<ReviewLog | null>(null);
    const [report, setReport] = useState<ReviewReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState("");

    // Fetch data
    const fetchData = useCallback(async () => {
        if (!Number.isFinite(logId) || logId <= 0) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const logRes = await GetAdvisorLogByID(logId);
            if (logRes.success) setLog(normalizeLog(logRes.data));

            const reportRes = await GetProgressReportByLogID(logId);
            if (reportRes.success && reportRes.data) {
                setReport(normalizeReport(reportRes.data));
            } else {
                setReport(null);
            }
        } catch (e: any) {
            console.error("Fetch Error:", e);
        } finally {
            setLoading(false);
        }
    }, [logId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Download file
    const downloadFile = async (filePathStr: string, fileNameStr: string) => {
        try {
            // Handle CSV (multiple files) - though currently UI might trigger for specific one or all?
            // Assuming the UI might pass the whole string, let's try to handle the first one if multiple, 
            // OR if the UI passed a specific path from a split loop (not the case here yet).
            // But since AssignmentCard passes raw strings, let's treat them as potentially single or first.
            // Best effort: Split and take the first one if it looks like there are multiple, or just use as is.

            // Actually, let's just clean the path. 
            // If the user uploads multiple files, `filePathStr` will be "url1,url2".
            // Since we don't have an index here, let's assume we download the first one for now, 
            // or if the UI logic requires improvement for multiple files, that's a separate task.
            // For now, let's split and use the first component to be safe against CSV strings.
            const path = filePathStr.split(",")[0].trim();
            const name = fileNameStr.split(",")[0].trim();

            //console.log("Downloading:", { path, name });

            if (path.startsWith("http://") || path.startsWith("https://")) {
                // FIX: แก้ URL ถ้ามันเป็น /raw/upload/ ให้เปลี่ยนเป็น /image/upload/
                let fixedPath = path;
                if (fixedPath.includes("/raw/upload/")) {
                    fixedPath = fixedPath.replace("/raw/upload/", "/image/upload/");
                }
                // Cloudinary URL -> Open directly (Browser handles download/view)
                window.open(fixedPath, "_blank");
            } else {
                // Legacy Local File -> API Proxy
                //console.log("🏠 Legacy Download");
                const url = getFileUrl(path);
                // getFileUrl logic handles local path construction
                const resp = await apiClient.get(url, { responseType: "blob", baseURL: "" });

                const blobUrl = window.URL.createObjectURL(resp.data);
                const link = document.createElement("a");
                link.href = blobUrl;
                link.download = name;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100);
            }
        } catch (e) {
            console.error("Download Error:", e);
            // Fallback
            const path = filePathStr.split(",")[0].trim();
            window.open(path.startsWith("http") ? path : getFileUrl(path), "_blank");
        }
    };

    // Submit review
    const submitReview = async (status: ReviewStatus) => {
        if (!report) return;
        if (status === "Need Revision" && !feedback.trim()) {
            Swal.fire("แจ้งเตือน", "กรุณาระบุสิ่งที่ต้องแก้ไขในช่องความคิดเห็น", "warning");
            return;
        }

        const confirm = await Swal.fire({
            title: status === "Completed" ? "ยืนยันอนุมัติ?" : "ยืนยันส่งกลับแก้ไข?",
            text: status === "Completed"
                ? "รายการนี้จะถูกปิดงานและถือว่าเสร็จสิ้น"
                : "",
            icon: status === "Completed" ? "success" : "warning",
            showCancelButton: true,
            confirmButtonText: "ยืนยัน",
            cancelButtonText: "ยกเลิก",
            confirmButtonColor: status === "Completed" ? "#16A34A" : "#DC2626",
        });

        if (!confirm.isConfirmed) return;

        setSaving(true);
        try {
            const res = await ReviewProgressReport(report.id, status, feedback.trim());
            if (!res.success) throw new Error(res.message || "บันทึกไม่สำเร็จ");

            await Swal.fire({
                title: "สำเร็จ!",
                text: "บันทึกผลการตรวจสอบเรียบร้อยแล้ว",
                icon: "success",
                timer: 1500,
                showConfirmButton: false,
            });

            router.push("/advisor/progressreports");
        } catch (e: any) {
            Swal.fire("Error", e?.message || "บันทึกไม่สำเร็จ", "error");
            setSaving(false);
        }
    };

    const canReview = report && report.status !== "Completed";
    const statusConfig = getStatusConfig(report?.status);

    return {
        log,
        report,
        loading,
        saving,
        feedback,
        setFeedback,
        downloadFile,
        submitReview,
        canReview,
        statusConfig,
        goBack: () => router.push("/advisor/progressreports"),
    };
}
