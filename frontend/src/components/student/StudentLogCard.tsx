/**
 * StudentLogCard Component
 * Card สำหรับแสดง AdvisorLog ในมุมมองนักศึกษา
 */

"use client";

import { useRouter } from "next/navigation";
import {
    CalendarClock,
    FileText,
    AlertTriangle,
    ChevronRight,
    User
} from "lucide-react";
import { formatDate, splitCsv } from "@/src/utils/formatters";
import {
    StudentLogItem,
    getDeadline,
    getLogBadgeConfig,
} from "@/src/hooks/useStudentLogs";

interface StudentLogCardProps {
    data: StudentLogItem;
}

export function StudentLogCard({ data }: StudentLogCardProps) {
    const router = useRouter();
    const fileNames = splitCsv(data.fileName);

    // Status logic
    const deadline = getDeadline(data.createdAt);
    const now = new Date();
    const isSubmitted = ["Submitted", "Waiting for Review"].includes(data.status);
    const isRevision = data.status === "Need Revision";
    const isCompleted = ["Completed", "Approved"].includes(data.status);
    const isOverdue = !isSubmitted && !isCompleted && deadline && now > deadline;

    const badge = getLogBadgeConfig(data.status, !!isOverdue);

    // Button config
    const getButtonConfig = () => {
        if (isRevision) {
            return {
                text: "แก้ไขงานด่วน",
                className: "bg-red-500 shadow-red-200 hover:bg-red-600",
            };
        }
        if (data.status === "PendingReport" || isOverdue) {
            return {
                text: "ส่งรายงานความคืบหน้า",
                className: "bg-orange-500 shadow-orange-200 hover:bg-orange-600",
            };
        }
        return {
            text: "ดูรายละเอียด",
            className: "bg-orange-500 shadow-orange-200 hover:bg-orange-600",
        };
    };

    const buttonConfig = getButtonConfig();

    return (
        <div className="group flex flex-col bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:border-orange-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
            {/* Status Badge & Date */}
            <div className="flex justify-between items-start mb-4">
                <span
                    className={`rounded-full text-[10px] font-bold px-3 py-1 uppercase tracking-wide border ${badge.color}`}
                >
                    {badge.text}
                </span>
                <p className="text-[11px] text-gray-400 font-medium">
                    {formatDate(data.createdAt)}
                </p>
            </div>

            {/* Advisor Name */}
            <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 border border-blue-100 shrink-0">
                    <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide leading-none">
                        อาจารย์ที่ปรึกษา
                    </p>
                    <p className="text-sm font-bold text-gray-700 mt-0.5 truncate">
                        {data.advisorName}
                    </p>
                </div>
            </div>

            {/* Title */}
            <div className="mb-4">
                <h3
                    className="text-lg font-bold text-gray-900 group-hover:text-orange-500 transition-colors line-clamp-1"
                    title={data.title}
                >
                    {data.title || "ไม่มีหัวข้อ"}
                </h3>

                {/* Deadline */}
                {!isCompleted && deadline && (
                    <p
                        className={`text-[11px] flex items-center gap-1 mt-1 font-medium ${isOverdue ? "text-red-500" : "text-gray-400"
                            }`}
                    >
                        <CalendarClock className="w-3 h-3" />
                        {isOverdue ? "ครบกำหนด: " : "ส่งภายใน: "}
                        {deadline.toLocaleDateString("th-TH", {
                            day: "numeric",
                            month: "short",
                        })}
                    </p>
                )}
            </div>

            {/* Content Preview */}
            <div className="bg-gray-50 rounded-xl p-4 mb-6 flex-1">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">
                    สรุปรายละเอียด
                </p>
                <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
                    {data.body || "- ไม่มีรายละเอียด -"}
                </p>
            </div>

            {/* Meta Info */}
            <div className="space-y-2 mb-6 px-1">
                {fileNames.length > 0 && (
                    <div className="flex items-center gap-2 text-[11px] text-gray-500 font-medium">
                        <FileText className="w-3.5 h-3.5 text-orange-500" />
                        {fileNames.length} ไฟล์แนบ
                    </div>
                )}

                {isRevision && (
                    <div className="flex items-center gap-2 text-[11px] text-red-600 font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        ต้องแก้ไขงาน
                    </div>
                )}
            </div>

            {/* Action Button */}
            <div className="mt-auto">
                <button
                    onClick={() => router.push(`/student/advisorlog/${data.id}`)}
                    className={`w-full rounded-xl text-white text-sm font-bold py-3 shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${buttonConfig.className}`}
                >
                    {buttonConfig.text}
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}
