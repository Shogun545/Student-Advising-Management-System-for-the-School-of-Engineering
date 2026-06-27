"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, User, CheckCircle, AlertCircle } from "lucide-react";

import { useReportReview, getStatusConfig } from "@/src/hooks/useReportReview";
import {
  AssignmentCard,
  SubmissionCard,
  ReviewConsole,
  ReviewSkeleton,
} from "@/src/components/progressreports";

/**
 * Advisor Review Page
 * หน้าตรวจรายงานความคืบหน้า
 */
export default function AdvisorReviewPage({
  params,
}: {
  params: Promise<{ log_id: string }>;
}) {
  const resolvedParams = use(params);
  const logId = Number(resolvedParams.log_id);

  const {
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
  } = useReportReview(logId);

  const StatusIcon = statusConfig.tone === "success" ? CheckCircle : AlertCircle;

  // Loading
  if (loading) {
    return <ReviewSkeleton />;
  }

  // Not Found
  if (!log) {
    return (
      <div className="text-center py-20 space-y-4">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <p className="text-lg font-medium text-gray-600">
          ไม่พบข้อมูลบันทึกการให้คำปรึกษา (Log ID: {logId})
        </p>
        <Link
          href="/advisor/progressreports"
          className="inline-block px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors text-sm"
        >
          กลับไปหน้ารายการ
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <nav className="flex items-center justify-between">
        <Link
          href="/advisor/progressreports"
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-500 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          กลับไปหน้ารายการ
        </Link>
        <div className="text-xs text-gray-400 font-mono">Log ID: {logId}</div>
      </nav>

      {/* Header */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 mb-1">
            <span className="bg-gradient-to-r from-orange-500 to-red-500 text-transparent bg-clip-text">
              ตรวจรายงานความคืบหน้า
            </span>
          </h1>
          <p className="text-sm text-gray-500 flex items-center gap-2">
            <User className="w-4 h-4" />
            โจทย์: <span className="font-bold text-gray-800">{log.title}</span>
          </p>
        </div>
        <div
          className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 uppercase tracking-wide ${statusConfig.color}`}
        >
          <StatusIcon className="w-4 h-4" />
          {statusConfig.label}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Assignment */}
        <div className="md:col-span-1">
          <AssignmentCard log={log} onDownload={downloadFile} />
        </div>

        {/* Right: Submission + Review */}
        <div className="md:col-span-2 space-y-6">
          <SubmissionCard report={report} onDownload={downloadFile} />

          {canReview && (
            <ReviewConsole
              feedback={feedback}
              onFeedbackChange={setFeedback}
              onSubmit={submitReview}
              saving={saving}
            />
          )}

          {report?.status === "Completed" && (
            <div className="p-6 bg-green-50 border border-green-200 rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 shrink-0">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-green-800 font-bold">ตรวจเรียบร้อยแล้ว</h3>
                <p className="text-green-600 text-xs mt-1">
                  รายงานนี้ได้รับการอนุมัติแล้ว
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}