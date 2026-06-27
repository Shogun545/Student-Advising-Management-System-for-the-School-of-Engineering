/**
 * SubmissionStatusCard Component
 * แสดงสถานะการส่งงาน: Overdue, Completed, Submitted, Revision
 */

"use client";

import {
    CheckCircle,
    Clock,
    AlertTriangle,
    Edit3
} from "lucide-react";
import { formatDate } from "@/src/utils/formatters";
import { StatusFlags, StudentReportDetail } from "@/src/hooks/useStudentLogDetail";

interface SubmissionStatusCardProps {
    statusFlags: StatusFlags;
    report: StudentReportDetail | null;
    deadline: Date | null;
    isOverdue: boolean;
    isLateSubmission: boolean;
    isEditing: boolean;
    onStartEdit: () => void;
}

export function SubmissionStatusCard({
    statusFlags,
    report,
    deadline,
    isOverdue,
    isLateSubmission,
    isEditing,
    onStartEdit
}: SubmissionStatusCardProps) {
    const { isCompleted, isSubmitted, isRevision } = statusFlags;

    // Overdue Warning
    if (isOverdue && !report) {
        return (
            <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-2xl p-6 text-center mb-6 animate-in zoom-in-95">
                <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-3">
                    <AlertTriangle className="w-7 h-7 text-orange-600" />
                </div>
                <h3 className="text-lg font-bold text-orange-800 mb-1">เกินกำหนดเวลาส่งงาน</h3>
                <p className="text-orange-600 text-sm">
                    งานนี้เลยกำหนดส่งมาแล้ว (Deadline: {deadline?.toLocaleDateString("th-TH")})
                </p>
                <p className="text-orange-500 text-xs mt-2 bg-white/60 inline-block px-3 py-1 rounded-full">
                    คุณยังสามารถส่งงานได้ แต่ระบบจะบันทึกว่า &quot;ส่งล่าช้า&quot;
                </p>
            </div>
        );
    }

    // Completed
    if (isCompleted) {
        return (
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6 text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-green-800 mb-1">งานผ่านแล้ว! ✓</h3>
                <p className="text-green-600 text-sm">อาจารย์อนุมัติรายงานนี้เรียบร้อยแล้ว</p>
                {isLateSubmission && (
                    <span className="text-xs text-orange-600 bg-orange-100 px-3 py-1 rounded-full mt-3 inline-block border border-orange-200">
                        ⚠ ส่งล่าช้ากว่ากำหนด
                    </span>
                )}
            </div>
        );
    }

    // Submitted (waiting for review)
    if (isSubmitted && !isEditing) {
        return (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 text-center mb-6">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-7 h-7 text-blue-600 animate-pulse" />
                </div>
                <h3 className="text-lg font-bold text-blue-800 mb-1">ส่งงานแล้ว (รอตรวจ)</h3>
                <p className="text-blue-600 text-sm mb-4">
                    ข้อมูลถูกส่งเข้าระบบแล้ว รออาจารย์ตรวจสอบความคืบหน้า
                </p>

                <div className="flex flex-col items-center gap-2">
                    <div className="inline-block bg-white/60 px-4 py-1.5 rounded-lg border border-blue-100 text-xs text-blue-500">
                        ส่งเมื่อ: {formatDate(report?.createdAt)}
                    </div>
                    {isLateSubmission && (
                        <span className="text-xs text-red-600 font-bold bg-red-100 px-3 py-1 rounded-full border border-red-200">
                            ⚠ ส่งล่าช้ากว่ากำหนด
                        </span>
                    )}
                </div>

                <button
                    onClick={onStartEdit}
                    className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-blue-200 text-blue-600 text-sm font-bold rounded-xl hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all shadow-sm"
                >
                    <Edit3 className="w-4 h-4" />
                    แก้ไขข้อมูลที่ส่ง
                </button>
            </div>
        );
    }

    // Revision needed
    if (isRevision) {
        return (
            <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-2xl p-6 mb-6">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-red-800 mb-1">งานถูกตีกลับ (ต้องแก้ไข)</h3>
                        <p className="text-red-600 text-sm">
                            กรุณาอ่านคอมเมนต์ด้านล่างและส่งงานใหม่อีกครั้ง
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}
