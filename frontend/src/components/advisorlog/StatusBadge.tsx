/**
 * StatusBadge Component
 * แสดงสถานะ Draft/PendingReport/Completed
 */

import { FileEdit, Clock, CheckCircle2 } from "lucide-react";
import type { LogStatus } from "@/src/interfaces/advisorlog";

interface StatusBadgeProps {
    status: LogStatus;
}

const statusConfig: Record<string, { icon: React.ReactNode; label: string; className: string }> = {
    Draft: {
        icon: <FileEdit className="w-4 h-4" />,
        label: "ร่างบันทึก",
        className: "bg-gradient-to-r from-yellow-400 to-amber-500 text-white",
    },
    PendingReport: {
        icon: <Clock className="w-4 h-4" />,
        label: "รอรายงาน",
        className: "bg-gradient-to-r from-orange-400 to-red-500 text-white",
    },
    Completed: {
        icon: <CheckCircle2 className="w-4 h-4" />,
        label: "เสร็จสิ้น",
        className: "bg-gradient-to-r from-green-400 to-emerald-500 text-white",
    },
};

export function StatusBadge({ status }: StatusBadgeProps) {
    const config = statusConfig[status] || {
        icon: <FileEdit className="w-4 h-4" />,
        label: status || "ไม่ทราบสถานะ",
        className: "bg-gray-400 text-white",
    };

    return (
        <div className="flex items-center gap-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-2xl p-4 shadow-sm">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm shadow-md ${config.className}`}>
                {config.icon}
                <span>{config.label}</span>
            </div>
            <div className="text-sm text-gray-600">
                <span className="text-gray-400">สถานะปัจจุบัน:</span>{" "}
                <span className="font-semibold uppercase">{status}</span>
            </div>
        </div>
    );
}
