/**
 * StatCard Component
 * Card แสดง stats - reusable ทั่ว app
 */

import { ReactNode } from "react";

interface StatCardProps {
    label: string;
    value: number;
    icon: ReactNode;
    color?: string;
    bg?: string;
}

export function StatCard({
    label,
    value,
    icon,
    color = "text-gray-900",
    bg = "bg-gray-50",
}: StatCardProps) {
    return (
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-all">
            <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">
                    {label}
                </p>
                <p className={`text-2xl font-black ${color}`}>{value}</p>
            </div>
            <div className={`p-3 rounded-xl ${bg}`}>{icon}</div>
        </div>
    );
}
