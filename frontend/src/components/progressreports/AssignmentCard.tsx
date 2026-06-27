/**
 * AssignmentCard Component
 * Card แสดงสิ่งที่มอบหมาย (ซ้ายมือ)
 */

import { FileText, Download } from "lucide-react";
import { formatDate } from "@/src/utils/formatters";
import type { ReviewLog } from "@/src/hooks/useReportReview";

interface AssignmentCardProps {
    log: ReviewLog;
    onDownload: (filePath: string, fileName: string) => void;
}

export function AssignmentCard({ log, onDownload }: AssignmentCardProps) {
    return (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 sticky top-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" /> สิ่งที่มอบหมาย
            </h3>

            <div className="bg-orange-50 p-4 rounded-xl text-sm text-gray-700 leading-relaxed whitespace-pre-line border border-orange-100">
                {log.body}
            </div>

            {log.fileName && log.filePath && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs font-bold text-gray-400 mb-2">ไฟล์แนบจากอาจารย์</p>
                    <button
                        onClick={() => onDownload(log.filePath!, log.fileName!)}
                        className="flex items-center gap-2 text-xs font-bold text-orange-600 hover:underline"
                    >
                        <Download className="w-4 h-4" />
                        {log.fileName}
                    </button>
                </div>
            )}

            <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-400">สร้างเมื่อ</p>
                <p className="text-sm font-bold text-gray-700">{formatDate(log.createdAt)}</p>
            </div>
        </div>
    );
}
