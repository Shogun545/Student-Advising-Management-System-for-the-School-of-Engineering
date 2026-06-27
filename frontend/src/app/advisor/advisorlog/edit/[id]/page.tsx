"use client";

import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useAdvisorLogForm } from "@/src/hooks/useAdvisorLogForm";
import { TextField, TextArea } from "@/src/components/form";
import { Alert } from "@/src/components/ui";
import {
  StatusBadge,
  FileUploadSection,
  ReportToggle,
  FormActions,
  FormSkeleton,
} from "@/src/components/advisorlog";

/**
 * Edit AdvisorLog Page
 * แก้ไขบันทึกการให้คำปรึกษา
 */
export default function EditAdvisorLogPage() {
  const params = useParams();

  const {
    form,
    loading,
    saving,
    error,
    formError,
    successMsg,
    setTitle,
    setBody,
    setRequiresReport,
    handleFileChange,
    removeNewFile,
    saveDraft,
    publish,
    goBack,
  } = useAdvisorLogForm({ id: params?.id });

  // Skeleton Loading
  if (loading) {
    return <FormSkeleton />;
  }

  // Error State
  if (error) {
    return (
      <div className="text-center py-10">
        <p className="text-orange-600 text-lg">{error}</p>
        <button
          onClick={goBack}
          className="mt-4 text-blue-500 hover:underline"
        >
          กลับไปหน้ารายการ
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            <span className="bg-gradient-to-r from-orange-500 to-red-500 text-transparent bg-clip-text">
              แก้ไขบันทึก
            </span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            อัปเดตรายละเอียดและจัดการไฟล์แนบ
          </p>
        </div>
        <button
          onClick={goBack}
          disabled={saving}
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

      {/* Status Badge */}
      <StatusBadge status={form.status} />

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Title */}
        <TextField
          label="หัวข้อ"
          value={form.title}
          onChange={setTitle}
          placeholder="ระบุหัวข้อการปรึกษา"
          disabled={saving}
        />

        {/* Body */}
        <TextArea
          label="ข้อสรุป / สิ่งที่ต้องทำ"
          value={form.body}
          onChange={setBody}
          placeholder="เขียนสรุปเนื้อหาการปรึกษา..."
          disabled={saving}
          maxLength={2000}
          minRows={6}
        />

        {/* File Upload */}
        <FileUploadSection
          existingFiles={form.existingFileNames}
          newFiles={form.newFiles}
          onFileChange={handleFileChange}
          onRemoveNewFile={removeNewFile}
          disabled={saving}
        />

        {/* Report Toggle */}
        <ReportToggle
          value={form.requiresReport}
          onChange={setRequiresReport}
          disabled={saving}
        />

        {/* Actions */}
        <FormActions
          saving={saving}
          onSaveDraft={saveDraft}
          onPublish={publish}
        />
      </div>
    </div>
  );
}