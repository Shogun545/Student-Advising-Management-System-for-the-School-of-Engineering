/**
 * useAdvisorLogForm Hook
 * จัดการ form state + API calls สำหรับ Edit Advisor Log
 */

"use client";

import { useState, useEffect, useMemo, useCallback, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
    GetAdvisorLogByID,
    UpdateAdvisorLog,
    UpdateAdvisorLogStatus,
} from "@/src/services/http/advisorlog";
import type { LogStatus } from "@/src/interfaces/advisorlog";

interface FormState {
    title: string;
    body: string;
    requiresReport: boolean | null;
    status: LogStatus;
    existingFileNames: string[];
    newFiles: File[];
}

interface UseAdvisorLogFormOptions {
    id: string | string[] | undefined;
}

interface UseAdvisorLogFormReturn {
    // State
    form: FormState;
    loading: boolean;
    saving: boolean;
    error: string | null;
    formError: string | null;
    successMsg: string | null;
    numericId: number | null;

    // Actions
    setTitle: (v: string) => void;
    setBody: (v: string) => void;
    setRequiresReport: (v: boolean) => void;
    handleFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
    removeNewFile: (idx: number) => void;
    saveDraft: () => Promise<void>;
    publish: () => Promise<void>;
    goBack: () => void;
}

export function useAdvisorLogForm({ id }: UseAdvisorLogFormOptions): UseAdvisorLogFormReturn {
    const router = useRouter();

    const numericId = useMemo(() => {
        const v = Array.isArray(id) ? id[0] : id;
        const n = Number(v);
        return Number.isFinite(n) && n > 0 ? n : null;
    }, [id]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    // Form state
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [requiresReport, setRequiresReport] = useState<boolean | null>(null);
    const [status, setStatus] = useState<LogStatus>("");
    const [existingFileNames, setExistingFileNames] = useState<string[]>([]);
    const [newFiles, setNewFiles] = useState<File[]>([]);

    const goBack = useCallback(() => router.push("/advisor/advisorlog"), [router]);

    // Load data
    useEffect(() => {
        let mounted = true;

        (async () => {
            if (!numericId) {
                setError("ไม่พบรหัสเอกสาร (Invalid ID)");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            const res = await GetAdvisorLogByID(numericId);
            if (!mounted) return;

            if (!res.success) {
                setError(res.message || "โหลดข้อมูลไม่สำเร็จ");
                setLoading(false);
                return;
            }

            const payload = res.data?.data ?? res.data ?? {};

            setTitle(String(payload?.Title ?? payload?.title ?? ""));
            setBody(String(payload?.Body ?? payload?.body ?? ""));

            const rr = payload?.RequiresReport ?? payload?.requiresReport ?? payload?.requires_report;
            setRequiresReport(rr === true || rr === "true");

            setStatus(payload?.Status ?? payload?.status ?? "");

            const fn = payload?.FileName ?? payload?.fileName ?? payload?.file_name ?? "";
            setExistingFileNames(fn ? fn.split(",").map((s: string) => s.trim()).filter(Boolean) : []);

            setLoading(false);
        })();

        return () => { mounted = false; };
    }, [numericId]);

    // File handlers
    const handleFileChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        const list = e.target.files;
        if (!list || list.length === 0) return;
        setNewFiles(prev => [...prev, ...Array.from(list)]);
        e.target.value = "";
    }, []);

    const removeNewFile = useCallback((idx: number) => {
        setNewFiles(prev => prev.filter((_, i) => i !== idx));
    }, []);

    // Validation
    const validateForm = useCallback(() => {
        if (!title.trim()) return "กรุณากรอกหัวข้อ";
        if (!body.trim()) return "กรุณากรอกเนื้อหาสรุป";
        if (requiresReport === null) return "กรุณาเลือก ต้องส่ง / ไม่ต้องส่ง รายงาน";
        return null;
    }, [title, body, requiresReport]);

    // Save draft
    const saveDraft = useCallback(async () => {
        if (!numericId || saving) return;

        const err = validateForm();
        if (err) {
            setFormError(err);
            return;
        }

        setFormError(null);
        setSaving(true);

        const res = await UpdateAdvisorLog(
            numericId,
            {
                Title: title.trim(),
                Body: body.trim(),
                RequiresReport: requiresReport === true,
            } as any,
            { files: newFiles }
        );

        if (res.success) {
            setSuccessMsg("บันทึกการแก้ไขแล้ว");
            setNewFiles([]);
            setTimeout(() => router.push("/advisor/advisorlog"), 1500);
            return;
        }

        setFormError(res.message || "บันทึกไม่สำเร็จ");
        setSaving(false);
    }, [numericId, saving, validateForm, title, body, requiresReport, newFiles, router]);

    // Publish
    const publish = useCallback(async () => {
        if (!numericId || saving) return;

        const err = validateForm();
        if (err) {
            setFormError(err);
            return;
        }

        setFormError(null);
        setSaving(true);

        // Step 1: Save content
        const saveRes = await UpdateAdvisorLog(
            numericId,
            {
                Title: title.trim(),
                Body: body.trim(),
                RequiresReport: requiresReport === true,
            } as any,
            { files: newFiles }
        );

        if (!saveRes.success) {
            setFormError(saveRes.message || "บันทึกข้อมูลไม่สำเร็จ (ขั้นตอนที่ 1/2)");
            setSaving(false);
            return;
        }

        // Step 2: Update status
        const nextStatus = requiresReport ? "PendingReport" : "Completed";
        const statusRes = await UpdateAdvisorLogStatus(numericId, nextStatus);

        if (statusRes.success) {
            setSuccessMsg("เผยแพร่สำเร็จ");
            setTimeout(() => router.push("/advisor/advisorlog"), 1500);
            return;
        }

        setFormError(statusRes.message || "เปลี่ยนสถานะไม่สำเร็จ (ขั้นตอนที่ 2/2)");
        setSaving(false);
    }, [numericId, saving, validateForm, title, body, requiresReport, newFiles, router]);

    return {
        form: { title, body, requiresReport, status, existingFileNames, newFiles },
        loading,
        saving,
        error,
        formError,
        successMsg,
        numericId,
        setTitle,
        setBody,
        setRequiresReport,
        handleFileChange,
        removeNewFile,
        saveDraft,
        publish,
        goBack,
    };
}
