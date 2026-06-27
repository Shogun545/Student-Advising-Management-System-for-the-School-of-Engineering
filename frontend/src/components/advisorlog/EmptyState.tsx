/**
 * EmptyState Component
 * แสดงเมื่อไม่มีข้อมูล
 */

import { Filter } from "lucide-react";

interface EmptyStateProps {
    message?: string;
}

export function EmptyState({ message = "ไม่พบรายการในหมวดนี้" }: EmptyStateProps) {
    return (
        <div className="py-24 text-center border-2 border-dashed border-gray-200 rounded-3xl bg-white/50">
            <Filter className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400 text-lg">{message}</p>
        </div>
    );
}
