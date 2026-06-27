/**
 * SubmissionCard Component
 * Card แสดงงานที่นักศึกษาส่ง
 */

import { CheckCircle, Clock, FileText, Download, MessageSquare } from "lucide-react";
import { formatDate } from "@/src/utils/formatters";
import type { ReviewReport } from "@/src/hooks/useReportReview";

interface SubmissionCardProps {
    report: ReviewReport | null;
    onDownload: (filePath: string, fileName: string) => void;
}

export function SubmissionCard({ report, onDownload }: SubmissionCardProps) {
    const hasReport = !!report;

    return (
        <div
            className={`rounded-2xl p-6 border transition-all relative overflow-hidden ${hasReport
                    ? "bg-white border-blue-100 shadow-sm"
                    : "bg-gray-100 border-gray-200 border-dashed opacity-80"
                }`}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-4 border-b pb-2">
                <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-gray-700">
                    <CheckCircle className="w-4 h-4 text-blue-500" />
                    งานที่นักศึกษาส่ง
                </h2>
                {hasReport ? (
                    <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">
                        ส่งเมื่อ: {formatDate(report.createdAt)}
                    </span>
                ) : (
                    <span className="text-[10px] bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full font-bold">
                        ยังไม่ส่ง
                    </span>
                )}
            </div>

            {/* Content */}
            {!hasReport ? (
                <div className="py-12 text-center flex flex-col items-center justify-center text-gray-400">
                    <Clock className="w-10 h-10 mb-2 opacity-30" />
                    <p className="text-sm">นักศึกษายังไม่ได้ส่งรายงาน</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Body */}
                    <div className="bg-gray-50 border border-gray-100 p-4 rounded-xl text-gray-800 text-sm leading-relaxed whitespace-pre-line">
                        {report.body || "- ไม่มีรายละเอียดแบบข้อความ -"}
                    </div>

                    {/* File */}
                    {report.fileName && report.filePath && (
                        <div>
                            <p className="text-xs font-bold text-gray-400 mb-2">ไฟล์แนบ</p>
                            <button
                                onClick={() => onDownload(report.filePath!, report.fileName!)}
                                className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-xl hover:border-orange-400 hover:shadow-sm transition-all group max-w-md w-full text-left"
                            >
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-orange-50 group-hover:text-orange-500 transition-colors">
                                        <FileText className="w-4 h-4" />
                                    </div>
                                    <span className="text-sm font-bold text-gray-700 truncate">
                                        {report.fileName}
                                    </span>
                                </div>
                                <Download className="w-4 h-4 text-gray-300 group-hover:text-orange-500" />
                            </button>
                        </div>
                    )}

                    {/* Feedbacks */}
                    {report.feedbacks.length > 0 && (
                        <div className="mt-6 pt-6 border-t border-gray-100">
                            <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                                <MessageSquare className="w-4 h-4" /> ประวัติ Feedback
                            </h4>
                            <div className="space-y-3">
                                {report.feedbacks.map((fb) => (
                                    <div
                                        key={fb.id}
                                        className="bg-yellow-50/50 border border-yellow-100 rounded-xl p-3 text-sm"
                                    >
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-gray-700 text-xs">อาจารย์</span>
                                            <span className="text-[10px] text-gray-400">
                                                {formatDate(fb.createdAt)}
                                            </span>
                                        </div>
                                        <p className="text-gray-800">{fb.body}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
