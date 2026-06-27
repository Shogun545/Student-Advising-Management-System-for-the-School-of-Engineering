"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";

import { CreateAdvisorLog } from "@/src/services/http/advisorlog";
import type { AdvisorLogInterface } from "@/src/interfaces/advisorlog";

import { TextField, TextArea } from "@/src/components/form";
import { Alert } from "@/src/components/ui";
import {
  FileUploadSection,
  ReportToggle,
  CreateFormActions,
  SavingIndicator,
} from "@/src/components/advisorlog";

/**
 * AdvisorLog Create Page
 * สร้างบันทึกการให้คำปรึกษาใหม่
 */
export default function AdvisorLogCreatePage() {
  const router = useRouter();
  const search = useSearchParams();
  const appointmentIdFromQuery = search?.get("appointmentId");

  // Form state
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [requiresReport, setRequiresReport] = useState<boolean | null>(null);
  const [files, setFiles] = useState<File[]>([]);

  // UI state
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [savingMsg, setSavingMsg] = useState<string | null>(null);
  const [uploadPercent, setUploadPercent] = useState(0);

  const appointmentId = useMemo(() => {
    const n = Number(appointmentIdFromQuery);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [appointmentIdFromQuery]);

  // File handlers
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    setFiles((prev) => [...prev, ...Array.from(list)]);
    e.target.value = "";
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const goBack = () => router.push("/advisor/advisorlog");

  // Submit handler
  const handleSubmit = async (isDraft = false) => {
    if (loading) return;

    // Validation (only for publish)
    if (!isDraft) {
      if (!title.trim()) {
        setFormError("กรุณากรอกหัวข้อ");
        return;
      }
      if (!body.trim()) {
        setFormError("กรุณากรอกเนื้อหาสรุป");
        return;
      }
      if (requiresReport === null) {
        setFormError("กรุณาเลือกว่า ต้องส่งรายงานหรือไม่");
        return;
      }
    }

    setFormError(null);
    setSuccessMsg(null);
    setLoading(true);
    setUploadPercent(0);
    setSavingMsg(isDraft ? "กำลังบันทึกฉบับร่าง..." : "กำลังบันทึก...");

    const payload: AdvisorLogInterface = {
      AppointmentID: appointmentId || 0,
      Title: title.trim(),
      Body: body.trim(),
      RequiresReport: requiresReport === true,
    };

    const res = await CreateAdvisorLog(payload, {
      files,
      isDraft,
      onUploadProgress: (p) => setUploadPercent(p),
    });

    if (res.success) {
      setSavingMsg(null);
      setSuccessMsg(isDraft ? "บันทึกฉบับร่างแล้ว" : "เผยแพร่สำเร็จ");
      setTimeout(() => router.push("/advisor/advisorlog"), 2000);
      return;
    }

    setSavingMsg(null);
    setFormError(res.message || "เกิดข้อผิดพลาดในการบันทึก");
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            <span className="bg-gradient-to-r from-orange-500 to-red-500 text-transparent bg-clip-text">
              สร้างบันทึกใหม่
            </span>
          </h1>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            สำหรับการนัดหมายรหัส{" "}
            <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-gray-700">
              #{appointmentId || "-"}
            </span>
          </p>
        </div>
        <button
          onClick={goBack}
          disabled={loading}
          className="
            flex items-center gap-2 
            bg-gray-50 border border-gray-200 
            text-gray-600 hover:text-red-500 hover:border-red-200
            font-semibold px-4 py-2 rounded-xl
            transition-all
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          <ArrowLeft className="w-4 h-4" />
          กลับ
        </button>
      </div>

      {/* Alerts */}
      {formError && <Alert type="error" message={formError} />}
      {successMsg && <Alert type="success" message={successMsg} />}
      {savingMsg && (
        <SavingIndicator
          message={savingMsg}
          progress={uploadPercent}
          showProgress={files.length > 0}
        />
      )}

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Title */}
        <TextField
          label="หัวข้อการปรึกษา *"
          value={title}
          onChange={(v) => {
            setTitle(v);
            if (formError) setFormError(null);
          }}
          placeholder="ระบุหัวข้อการให้คำปรึกษา..."
          disabled={loading}
        />

        {/* Body */}
        <TextArea
          label="ข้อสรุป / สิ่งที่ต้องทำ *"
          value={body}
          onChange={(v) => {
            setBody(v);
            if (formError) setFormError(null);
          }}
          placeholder="พิมพ์รายละเอียดการพูดคุย หรือสิ่งที่นักศึกษาต้องกลับไปทำ..."
          disabled={loading}
          maxLength={2000}
          minRows={6}
        />

        {/* File Upload */}
        <FileUploadSection
          existingFiles={[]}
          newFiles={files}
          onFileChange={handleFileChange}
          onRemoveNewFile={handleRemoveFile}
          disabled={loading}
        />

        {/* Report Toggle */}
        <ReportToggle
          value={requiresReport}
          onChange={setRequiresReport}
          disabled={loading}
        />

        {/* Actions */}
        <CreateFormActions
          loading={loading}
          onCancel={goBack}
          onSaveDraft={() => handleSubmit(true)}
          onPublish={() => handleSubmit(false)}
        />
      </div>
    </div>
  );
}
