/**
 * StudentTabSwitcher Component
 * Tab switcher สำหรับหน้า student logs
 */

import type { StudentLogTab } from "@/src/hooks/useStudentLogs";

interface StudentTabSwitcherProps {
    activeTab: StudentLogTab;
    onTabChange: (tab: StudentLogTab) => void;
    pendingCount: number;
}

export function StudentTabSwitcher({
    activeTab,
    onTabChange,
    pendingCount,
}: StudentTabSwitcherProps) {
    return (
        <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl w-fit shadow-sm border border-gray-100">
            {/* Pending Tab */}
            <button
                onClick={() => onTabChange("PENDING")}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${activeTab === "PENDING"
                        ? "bg-orange-500 text-white shadow-md shadow-orange-200"
                        : "text-gray-500 hover:bg-orange-50"
                    }`}
            >
                รอส่งรายงาน
                {pendingCount > 0 && (
                    <span
                        className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === "PENDING"
                                ? "bg-white text-orange-500"
                                : "bg-orange-100 text-orange-600"
                            }`}
                    >
                        {pendingCount}
                    </span>
                )}
            </button>

            {/* All Tab */}
            <button
                onClick={() => onTabChange("ALL")}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === "ALL"
                        ? "bg-gray-800 text-white shadow-md"
                        : "text-gray-500 hover:bg-gray-50"
                    }`}
            >
                ทั้งหมด
            </button>

            {/* Completed Tab */}
            <button
                onClick={() => onTabChange("COMPLETED")}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === "COMPLETED"
                        ? "bg-green-500 text-white shadow-md shadow-green-200"
                        : "text-gray-500 hover:bg-green-50"
                    }`}
            >
                เสร็จสิ้น
            </button>
        </div>
    );
}
