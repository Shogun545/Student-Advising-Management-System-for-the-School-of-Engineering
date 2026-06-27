/**
 * FeedbackHistory Component
 * แสดงประวัติ feedback จากอาจารย์
 */

import { MessageSquare } from "lucide-react";
import { formatDate } from "@/src/utils/formatters";
import { FeedbackItem } from "@/src/hooks/useStudentLogDetail";

interface FeedbackHistoryProps {
    feedbacks: FeedbackItem[];
}

export function FeedbackHistory({ feedbacks }: FeedbackHistoryProps) {
    if (!feedbacks || feedbacks.length === 0) return null;

    return (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 mb-6">
            <h4 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-orange-600" />
                </div>
                ประวัติการตอบกลับจากอาจารย์ ({feedbacks.length})
            </h4>
            <div className="space-y-3">
                {feedbacks.map((fb, i) => (
                    <div
                        key={i}
                        className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
                    >
                        <div className="flex justify-between items-start mb-2">
                            <span className="font-bold text-orange-600 text-xs bg-orange-50 px-2 py-0.5 rounded">
                                อาจารย์ที่ปรึกษา
                            </span>
                            <span className="text-[10px] text-gray-400">
                                {formatDate(fb.createdAt)}
                            </span>
                        </div>
                        <p className="text-gray-800 whitespace-pre-wrap text-sm leading-relaxed">
                            {fb.body}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}
