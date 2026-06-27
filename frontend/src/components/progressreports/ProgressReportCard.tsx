/**
 * ProgressReportCard Component
 * Card สำหรับแสดง Progress Report item
 */

"use client";

import { useRouter } from "next/navigation";
import {
    Calendar,
    User,
    MessageSquare,
    ChevronRight,
    Lock,
    Hourglass,
} from "lucide-react";
import { formatDateTimeThai } from "@/src/utils/formatters";
import {
    ProgressReportItem,
    getReportTone,
    getReportStatusLabel,
    isReportActionable,
} from "@/src/hooks/useProgressReports";

interface ProgressReportCardProps {
    data: ProgressReportItem;
}

export function ProgressReportCard({ data }: ProgressReportCardProps) {
    const router = useRouter();
    const tone = getReportTone(data.status);
    const badgeLabel = getReportStatusLabel(data.status, data.requiresReport);
    const actionable = isReportActionable(data.status);

    // Color mappings
    const toneColors = {
        info: {
            strip: "bg-blue-500",
            badge: "bg-blue-50 text-blue-700 border-blue-100",
            button: "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200",
        },
        error: {
            strip: "bg-red-500",
            badge: "bg-red-50 text-red-700 border-red-100",
            button: "bg-red-600 text-white hover:bg-red-700 shadow-red-200",
        },
        success: {
            strip: "bg-green-500",
            badge: "bg-green-50 text-green-700 border-green-100",
            button: "bg-green-600 text-white hover:bg-green-700 shadow-green-200",
        },
        warn: {
            strip: "bg-orange-300",
            badge: "bg-orange-50 text-orange-700 border-orange-100",
            button: "bg-orange-600 text-white hover:bg-orange-700 shadow-orange-200",
        },
        gray: {
            strip: "bg-gray-300",
            badge: "bg-gray-50 text-gray-700 border-gray-100",
            button: "bg-gray-600 text-white hover:bg-gray-700 shadow-gray-200",
        },
    };

    const colors = toneColors[tone];

    const handleClick = () => {
        if (actionable) {
            router.push(`/advisor/progressreports/${data.id}`);
        }
    };

    return (
        <div className="group relative flex flex-col bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-lg hover:border-orange-100 hover:-translate-y-1 transition-all duration-300">
            {/* Status Strip */}
            <div
                className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full ${colors.strip}`}
            />

            {/* Header: Date & Status Badge */}
            <div className="pl-4 flex justify-between items-start mb-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 bg-gray-50 px-2 py-1 rounded-md">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDateTimeThai(data.startAt)}
                </div>
                <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wide ${colors.badge}`}
                >
                    {badgeLabel}
                </span>
            </div>

            {/* Body Info */}
            <div className="pl-4 space-y-4 flex-grow">
                {/* Student Name */}
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-bold text-gray-400 uppercase">
                            นักศึกษา
                        </span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-orange-600 transition-colors line-clamp-1">
                        {data.studentName}
                    </h3>
                </div>

                {/* Topic */}
                <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-2 mb-1">
                        <MessageSquare className="w-3.5 h-3.5 text-gray-400" />
                        <span className="text-[10px] font-bold text-gray-400 uppercase">
                            สิ่งที่มอบหมาย / หัวข้อ
                        </span>
                    </div>
                    <p className="text-sm text-gray-700 font-medium line-clamp-2">
                        "{data.title}"
                    </p>
                    <p className="text-xs text-gray-500 mt-1 truncate">
                        Topic: {data.topic}
                    </p>
                </div>
            </div>

            {/* Footer Action Button */}
            <div className="pl-4 mt-6">
                <button
                    onClick={handleClick}
                    disabled={!actionable}
                    className={`w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${actionable
                            ? `${colors.button} shadow-md`
                            : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                        }`}
                >
                    {actionable ? (
                        <>
                            <span>
                                {data.status === "Completed" ? "ดูผลการประเมิน" : "ตรวจรายงาน"}
                            </span>
                            <ChevronRight className="w-4 h-4" />
                        </>
                    ) : data.status === "Pending Revision" ? (
                        <>
                            <Hourglass className="w-3.5 h-3.5" />
                            <span>รอนักศึกษาแก้ไข</span>
                        </>
                    ) : (
                        <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>ยังไม่มีรายงาน</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
