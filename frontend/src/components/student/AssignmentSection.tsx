/**
 * AssignmentSection Component
 * แสดงโจทย์ที่อาจารย์มอบหมาย พร้อม deadline และไฟล์แนบ
 */

"use client";

import { FileText, Clock, CalendarClock, Loader2, CheckCircle } from "lucide-react";
import { formatDate, splitCsv } from "@/src/utils/formatters";
import { StudentLogDetail } from "@/src/hooks/useStudentLogDetail";

interface AssignmentSectionProps {
    log: StudentLogDetail;
    deadline: Date | null;
    isOverdue: boolean;
    isSubmitted: boolean;
    isCompleted: boolean;
    onOpenFile: (index: number) => void;
    openingFileIndex: number | null;
}

export function AssignmentSection({
    log,
    deadline,
    isOverdue,
    isSubmitted,
    isCompleted,
    onOpenFile,
    openingFileIndex
}: AssignmentSectionProps) {
    const fileNames = splitCsv(log.fileName);

    // Deadline progress (0-100%)
    const getDeadlineProgress = () => {
        if (!deadline || !log.createdAt) return null;
        const start = new Date(log.createdAt).getTime();
        const end = deadline.getTime();
        const now = Date.now();
        const progress = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
        return progress;
    };

    const progress = getDeadlineProgress();

    // แสดง progress bar เฉพาะเมื่อยังไม่ส่งงาน และยังไม่เสร็จ
    const showProgressBar = progress !== null && !isOverdue && !isSubmitted && !isCompleted;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden group hover:shadow-md transition-all">
            {/* Orange accent bar */}
            <div className="h-1.5 bg-gradient-to-r from-orange-500 to-orange-400" />

            <div className="p-8">
                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                    <div className="flex-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 uppercase tracking-wider bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100">
                            <FileText className="w-3 h-3" />
                            สิ่งที่อาจารย์มอบหมาย
                        </span>
                        <h2 className="text-xl font-bold text-gray-900 mt-3 group-hover:text-orange-600 transition-colors">
                            {log.title}
                        </h2>

                        {/* Metadata */}
                        <div className="flex flex-wrap gap-4 mt-3">
                            <p className="text-xs text-gray-400 flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                สั่งเมื่อ: {formatDate(log.createdAt)}
                            </p>
                            {deadline && (
                                <p className={`text-xs flex items-center gap-1.5 font-bold ${isOverdue ? "text-red-500" : isCompleted ? "text-green-600" : "text-orange-600"}`}>
                                    <CalendarClock className="w-3.5 h-3.5" />
                                    ครบกำหนด: {deadline.toLocaleString("th-TH", { dateStyle: "long", timeStyle: "short" })}
                                    {isOverdue && " (เลยกำหนดแล้ว)"}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Deadline Progress - แสดงเฉพาะเมื่อยังไม่ส่งงาน */}
                {showProgressBar && (
                    <div className="mb-6">
                        <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                            <span>ระยะเวลาที่เหลือ</span>
                            <span className={progress > 80 ? "text-orange-500 font-bold" : ""}>
                                {Math.round(100 - progress)}%
                            </span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all ${progress > 80 ? "bg-orange-500" : progress > 50 ? "bg-yellow-400" : "bg-green-400"
                                    }`}
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                )}

                {/* Submitted Status - แสดงเมื่อส่งงานแล้ว (รอตรวจ) */}
                {isSubmitted && !isCompleted && (
                    <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <Clock className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-blue-800">ส่งงานแล้ว - รอตรวจ</p>
                            <p className="text-xs text-blue-600">ไม่ต้องกังวลเรื่อง deadline แล้ว!</p>
                        </div>
                    </div>
                )}

                {/* Completed Status - แสดงเมื่องานผ่านแล้ว */}
                {isCompleted && (
                    <div className="mb-6 bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-green-800">งานผ่านเรียบร้อย ✓</p>
                            <p className="text-xs text-green-600">อาจารย์อนุมัติรายงานแล้ว</p>
                        </div>
                    </div>
                )}

                {/* Body */}
                <div className="bg-gray-50 rounded-xl p-5 mb-6">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">
                        รายละเอียดงาน
                    </p>
                    <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                        {log.body}
                    </div>
                </div>

                {/* Files */}
                {fileNames.length > 0 && (
                    <div className="border-t border-gray-100 pt-5">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" />
                            ไฟล์แนบจากอาจารย์ ({fileNames.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {fileNames.map((name, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => onOpenFile(idx)}
                                    disabled={openingFileIndex !== null}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium hover:bg-orange-50 hover:border-orange-200 hover:text-orange-600 transition-all disabled:opacity-50"
                                >
                                    {openingFileIndex === idx ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <FileText className="w-4 h-4" />
                                    )}
                                    {name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
