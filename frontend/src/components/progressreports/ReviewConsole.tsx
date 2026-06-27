/**
 * ReviewConsole Component
 * Dark theme console สำหรับตรวจงาน
 */

import { MessageSquare, XCircle, CheckCircle } from "lucide-react";
import type { ReviewStatus } from "@/src/hooks/useReportReview";

interface ReviewConsoleProps {
    feedback: string;
    onFeedbackChange: (value: string) => void;
    onSubmit: (status: ReviewStatus) => void;
    saving: boolean;
}

export function ReviewConsole({
    feedback,
    onFeedbackChange,
    onSubmit,
    saving,
}: ReviewConsoleProps) {
    return (
        <div className="bg-gray-900 rounded-2xl shadow-xl overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center">
                <h3 className="text-white font-bold flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-orange-500" />
                    ส่วนตรวจงาน
                </h3>
                <span className="text-[10px] font-bold bg-orange-500 text-white px-2 py-0.5 rounded">
                    ACTION REQUIRED
                </span>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6">
                <div>
                    <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">
                        ความคิดเห็น / สิ่งที่ต้องแก้ไข
                    </label>
                    <textarea
                        rows={3}
                        placeholder="พิมพ์คอมเมนต์..."
                        className="w-full bg-gray-800 border border-gray-700 rounded-xl text-white text-sm focus:ring-orange-500 focus:border-orange-500 placeholder-gray-500 p-3"
                        value={feedback}
                        onChange={(e) => onFeedbackChange(e.target.value)}
                    />
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        onClick={() => onSubmit("Need Revision")}
                        disabled={saving}
                        className="flex-1 py-3 rounded-xl border border-red-900/50 bg-red-900/20 text-red-500 font-bold hover:bg-red-900/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        <XCircle className="w-5 h-5" />
                        ส่งกลับแก้ไข
                    </button>
                    <button
                        onClick={() => onSubmit("Completed")}
                        disabled={saving}
                        className="flex-[2] py-3 rounded-xl bg-green-600 text-white font-bold hover:bg-green-500 shadow-lg shadow-green-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        <CheckCircle className="w-5 h-5" />
                        อนุมัติ / ผ่าน
                    </button>
                </div>
            </div>
        </div>
    );
}
