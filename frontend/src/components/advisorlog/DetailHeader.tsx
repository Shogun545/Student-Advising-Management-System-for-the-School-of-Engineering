/**
 * DetailHeader Component
 * Header สำหรับหน้า Detail (Status, Title, Date)
 */

import { Calendar } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { LogStatus } from "@/src/interfaces/advisorlog";
import { formatDate } from "@/src/utils/formatters";

interface DetailHeaderProps {
    id: number;
    title: string;
    status: LogStatus;
    createdAt?: string;
}

export function DetailHeader({ id, title, status, createdAt }: DetailHeaderProps) {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 border-l-4 border-l-orange-500 p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                <div className="space-y-3">
                    {/* Status + ID */}
                    <div className="flex items-center gap-3">
                        <StatusBadge status={status} />
                        <span className="text-xs text-gray-400 font-mono">#{id}</span>
                    </div>

                    {/* Title */}
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
                            {title}
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">หัวข้อการปรึกษา</p>
                    </div>
                </div>

                {/* Date */}
                <div className="flex items-center gap-3 bg-gray-50 px-4 py-3 rounded-xl border border-gray-100 min-w-fit">
                    <div className="bg-orange-100 p-2 rounded-lg text-orange-500">
                        <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 font-semibold uppercase">บันทึกเมื่อ</p>
                        <p className="text-sm font-bold text-gray-800">{formatDate(createdAt)}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
