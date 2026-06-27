"use client";

import { useParams } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { Alert } from "@/src/components/ui";
import { useStudentLogDetail } from "@/src/hooks/useStudentLogDetail";
import {
  StudentDetailSkeleton,
  AssignmentSection,
  SubmissionStatusCard,
  FeedbackHistory,
  SubmissionForm
} from "@/src/components/student";

export default function StudentAdvisorLogDetailPage() {
  const params = useParams();
  const rawId = params?.id;
  const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
  const logId = Number(idStr);

  const detail = useStudentLogDetail(logId);

  // Loading state
  if (detail.loading) return <StudentDetailSkeleton />;

  // Error state
  if (!detail.log) {
    return (
      <div className="w-full max-w-4xl mx-auto py-10 px-4">
        <Alert type="error" message="ไม่พบข้อมูลบันทึกการปรึกษา" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto py-10 px-4 space-y-6">
      {/* Gradient Header */}
      <div className="rounded-2xl bg-gradient-to-r from-orange-500 to-orange-400 p-8 text-white shadow-lg shadow-orange-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/80 text-sm font-medium mb-1">รายละเอียดการปรึกษา</p>
            <h1 className="text-2xl font-bold">รายละเอียด & ส่งงาน</h1>
          </div>
          <button
            onClick={detail.goBack}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-xl text-sm font-bold text-white hover:bg-white/30 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            กลับ
          </button>
        </div>
      </div>

      {/* Assignment Section */}
      <AssignmentSection
        log={detail.log}
        deadline={detail.deadline}
        isOverdue={detail.isOverdue}
        isSubmitted={detail.statusFlags.isSubmitted}
        isCompleted={detail.statusFlags.isCompleted}
        onOpenFile={detail.openFile}
        openingFileIndex={detail.openingFileIndex}
      />

      {/* Submission Section */}
      {detail.log.requiresReport && (
        <div className="bg-white rounded-2xl p-8 shadow-lg shadow-gray-100 border border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center">
              <Send className="w-5 h-5 text-orange-600" />
            </div>
            การส่งงานของคุณ
          </h2>

          {/* Status Card */}
          <SubmissionStatusCard
            statusFlags={detail.statusFlags}
            report={detail.report}
            deadline={detail.deadline}
            isOverdue={detail.isOverdue}
            isLateSubmission={detail.isLateSubmission}
            isEditing={detail.isEditing}
            onStartEdit={detail.startEditing}
          />

          {/* Feedback History */}
          {detail.report?.feedbacks && detail.report.feedbacks.length > 0 && (
            <FeedbackHistory feedbacks={detail.report.feedbacks} />
          )}

          {/* Submission Form */}
          {detail.showForm && (
            <SubmissionForm
              body={detail.formBody}
              onBodyChange={detail.setFormBody}
              file={detail.formFile}
              onFileChange={detail.setFormFile}
              error={detail.formError}
              isSubmitting={detail.isSubmitting}
              isEditing={detail.isEditing}
              isOverdue={detail.isOverdue}
              currentFileName={detail.report?.fileName}
              onCancelEdit={detail.cancelEditing}
              onSubmit={detail.submitReport}
            />
          )}
        </div>
      )}
    </div>
  );
}