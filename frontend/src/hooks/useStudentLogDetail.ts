/**
 * useStudentLogDetail Hook
 * จัดการ data fetching, state, และ form submission สำหรับหน้า Student Log Detail
 */

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { GetAdvisorLogByID } from "@/src/services/http/advisorlog";
import {
    GetProgressReportByLogID,
    CreateProgressReport,
    UpdateProgressReport
} from "@/src/services/http/progressreport";
import { apiClient } from "@/src/services/http/apiclient";
import { pick } from "@/src/utils/formatters";

// Types
export interface StudentLogDetail {
    id: number;
    title: string;
    body: string;
    status: string;
    requiresReport: boolean;
    createdAt?: string;
    fileName?: string;
    filePath?: string; // Cloudinary URL or local path
}

export interface StudentReportDetail {
    id: number;
    status: string;
    body: string;
    feedbacks: FeedbackItem[];
    createdAt?: string;
    fileName?: string;
}

export interface FeedbackItem {
    body: string;
    createdAt?: string;
}

export interface StatusFlags {
    isCompleted: boolean;
    isSubmitted: boolean;
    isRevision: boolean;
}

// Normalizers
function normalizeLog(raw: any): StudentLogDetail | null {
    if (!raw) return null;
    let data = raw.data || raw;
    if (data.data) data = data.data;

    return {
        id: Number(pick(data, ["id", "ID"], 0)),
        title: pick(data, ["title", "Title", "topic"], "-"),
        body: pick(data, ["body", "Body"], "-"),
        status: pick(data, ["status", "Status"], "Pending"),
        requiresReport: Boolean(pick(data, ["requiresReport", "RequiresReport", "requires_report"], false)),
        createdAt: pick(data, ["created_at", "createdAt", "CreatedAt"], undefined),
        fileName: pick(data, ["file_name", "fileName", "FileName"], undefined),
        filePath: pick(data, ["file_path", "filePath", "FilePath"], undefined),
    };
}

function normalizeReport(raw: any): StudentReportDetail | null {
    if (!raw) return null;
    let data = raw;
    if (data.data) data = data.data;
    if (Array.isArray(data)) {
        if (data.length === 0) return null;
        data = data[0];
    }
    if (!data) return null;

    const feedbacks = (data.feedbacks || data.Feedbacks || []).map((fb: any) => ({
        body: fb.body || fb.Body || "",
        createdAt: fb.created_at || fb.CreatedAt || fb.createdAt,
    }));

    return {
        id: Number(pick(data, ["id", "ID"], 0)),
        status: pick(data, ["status", "Status"], "Pending"),
        body: pick(data, ["body", "Body"], ""),
        feedbacks,
        createdAt: pick(data, ["created_at", "createdAt", "CreatedAt"], undefined),
        fileName: pick(data, ["file_name", "fileName", "FileName"], undefined),
    };
}

// Helper: Deadline calculation (7 days)
export function getDeadline(startDateStr?: string): Date | null {
    if (!startDateStr) return null;
    const startDate = new Date(startDateStr);
    const deadline = new Date(startDate);
    deadline.setDate(startDate.getDate() + 7);
    return deadline;
}

// Hook
export function useStudentLogDetail(logId: number) {
    const router = useRouter();

    // Data state
    const [loading, setLoading] = useState(true);
    const [log, setLog] = useState<StudentLogDetail | null>(null);
    const [report, setReport] = useState<StudentReportDetail | null>(null);
    const [openingFileIndex, setOpeningFileIndex] = useState<number | null>(null);

    // Form state
    const [formBody, setFormBody] = useState("");
    const [formFile, setFormFile] = useState<File | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    // Fetch data
    const fetchData = useCallback(async () => {
        if (!logId) return;
        setLoading(true);

        try {
            const [logRes, repRes] = await Promise.all([
                GetAdvisorLogByID(logId),
                GetProgressReportByLogID(logId)
            ]);

            if (logRes.success) {
                setLog(normalizeLog(logRes.data));
            }

            if (repRes.success && repRes.data) {
                const r = normalizeReport(repRes.data);
                setReport(r);
                // Pre-fill form if revision needed
                if (r && r.status === "Need Revision") {
                    setFormBody(r.body);
                }
            } else {
                setReport(null);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, [logId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Open file - รองรับทั้ง Cloudinary URL (Direct) และ Local Path (Legacy API)
    const openFile = useCallback(async (index: number) => {
        // Validation
        if (!log?.fileName) {
            console.error("Missing log or fileName", log);
            Swal.fire("ข้อผิดพลาด", "ข้อมูลไฟล์ไม่สมบูรณ์", "error");
            return;
        }

        const paths = log.filePath?.split(",") || [];
        const names = log.fileName.split(",");

        // ถ้า filePath ไม่มีค่า (กรณีเก่ามากๆ) ให้ใช้ fallback ไปที่ API โดยตรง
        // แต่จริงๆ ตอนนี้เราแก้ Backend ให้ส่ง filePath มาตลอดแล้ว (แม้อาจจะเป็น local path)
        let fileUrl = paths[index]?.trim();
        const fileName = names[index]?.trim() || `file-${index}`;

        console.log("📂 Opening file:", { index, fileName, fileUrl });

        // CASE 1: เป็น Cloudinary URL (http/https)
        if (fileUrl && (fileUrl.startsWith("http://") || fileUrl.startsWith("https://"))) {
            // FIX: แก้ URL ถ้ามันเป็น /raw/upload/ ให้เปลี่ยนเป็น /image/upload/
            // เพราะ Cloudinary เก็บไฟล์เป็น image แต่ URL ที่บันทึกไว้อาจจะผิด
            if (fileUrl.includes("/raw/upload/")) {
                fileUrl = fileUrl.replace("/raw/upload/", "/image/upload/");
                console.log("🔧 Fixed URL: /raw/upload/ -> /image/upload/");
            }
            console.log("☁️ Opening Cloudinary URL...", fileUrl);
            window.open(fileUrl, "_blank");
            return;
        }

        // CASE 2: เป็น Local Path OR หา Path ไม่เจอ -> ใช้ Legacy API endpoint
        // Endpoint นี้จะไปเรียก GetFileForLog ซึ่งจะ handle ทั้ง local file และ redirect URL ให้
        console.log("🏠 Downloading via Legacy API...");
        try {
            const resp = await apiClient.get(`/api/advisor_logs/${log.id}/files/${index}`, {
                responseType: "blob"
            });

            // ตรวจสอบว่าได้ Blob จริงไหม (ไม่ใช่ HTML Login page ฯลฯ)
            if (resp.headers["content-type"]?.includes("application/json")) {
                // ถ้า API ตอบกลับเป็น JSON Error (Blob request ปกติจะไม่ parse json auto)
                console.error("Start download failed (JSON response)");
                throw new Error("Download failed");
            }

            const blobUrl = URL.createObjectURL(resp.data);
            const link = document.createElement("a");
            link.href = blobUrl;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 100);

        } catch (err) {
            console.error("❌ Legacy API download failed:", err);
            Swal.fire("ข้อผิดพลาด", "ไม่สามารถดาวน์โหลดไฟล์ได้", "error");
        }
    }, [log?.id, log?.filePath, log?.fileName]);

    // Submit report
    const submitReport = useCallback(async (): Promise<boolean> => {
        if (!formBody.trim()) {
            setFormError("กรุณากรอกรายละเอียดการทำงานก่อนส่งครับ");
            return false;
        }

        setIsSubmitting(true);
        setFormError(null);

        try {
            let res;

            // ถ้ามี Report อยู่แล้ว และสถานะไม่ใช่ "Need Revision" (เช่น รอตรวจอยู่) -> ใช้ Update (PUT)
            // แต่ถ้า "Need Revision" -> ถือเป็นการส่งงานใหม่ (Resubmit) -> ใช้ Create (POST) เพื่อเปลี่ยนสถานะ
            if (report?.id && report.status !== "Need Revision") {
                // Update existing
                const formData = new FormData();
                formData.append("advisor_logs_id", String(logId));
                formData.append("body", formBody);
                if (formFile) formData.append("file", formFile);
                res = await UpdateProgressReport(report.id, formData);
            } else {
                // Create new
                res = await CreateProgressReport({
                    advisor_logs_id: logId,
                    body: formBody,
                    file: formFile,
                    status: "Waiting for Review"
                });
            }

            if (res.success) {
                await Swal.fire({
                    icon: "success",
                    title: isEditing ? "แก้ไขเรียบร้อย" : "ส่งงานสำเร็จ",
                    text: "ระบบได้บันทึกข้อมูลของคุณแล้ว",
                    timer: 2000,
                    showConfirmButton: false
                });
                setFormFile(null);
                setIsEditing(false);
                setFormError(null);
                fetchData();
                return true;
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            Swal.fire("ผิดพลาด", error.message || "ส่งข้อมูลไม่สำเร็จ", "error");
            return false;
        } finally {
            setIsSubmitting(false);
        }
    }, [formBody, formFile, report?.id, logId, isEditing, fetchData]);

    // Start editing mode
    const startEditing = useCallback(() => {
        setIsEditing(true);
        setFormError(null);
        setFormBody(report?.body || "");
        setFormFile(null);
    }, [report?.body]);

    const cancelEditing = useCallback(() => {
        setIsEditing(false);
        setFormFile(null);
        setFormError(null);
    }, []);

    // Computed values
    const deadline = getDeadline(log?.createdAt);
    const now = new Date();
    const reportStatus = report?.status || "NotSubmitted";

    const isOverdue = deadline && now > deadline && reportStatus === "NotSubmitted";
    const isLateSubmission = report && deadline && new Date(report.createdAt || "") > deadline;

    const statusFlags: StatusFlags = {
        isCompleted: ["Completed", "Approved"].includes(reportStatus),
        isSubmitted: ["Submitted", "Waiting for Review", "Pending", "PendingReport"].includes(reportStatus),
        isRevision: reportStatus === "Need Revision",
    };

    const showForm = !statusFlags.isCompleted &&
        (!statusFlags.isSubmitted || statusFlags.isRevision || isEditing);

    return {
        // Data
        loading,
        log,
        report,
        deadline,
        isOverdue: !!isOverdue,
        isLateSubmission: !!isLateSubmission,
        statusFlags,
        showForm,
        openingFileIndex,

        // Actions
        openFile,
        submitReport,
        goBack: () => router.back(),

        // Form state
        formBody,
        setFormBody: (v: string) => {
            setFormBody(v);
            if (v.trim()) setFormError(null);
        },
        formFile,
        setFormFile,
        formError,
        isSubmitting,
        isEditing,
        startEditing,
        cancelEditing,
    };
}
