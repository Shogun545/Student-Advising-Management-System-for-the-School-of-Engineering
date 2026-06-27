/**
 * TabSwitcher Component
 * Toggle tabs สำหรับ "รอการบันทึก" และ "ประวัติย้อนหลัง"
 */

"use client";

import { PlusCircle, History } from "lucide-react";

type TabType = "todo" | "history";

interface TabSwitcherProps {
    activeTab: TabType;
    onTabChange: (tab: TabType) => void;
    todoCount: number;
}

export function TabSwitcher({ activeTab, onTabChange, todoCount }: TabSwitcherProps) {
    return (
        <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
            <button
                onClick={() => onTabChange("todo")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === "todo"
                        ? "bg-[#F26522] text-white shadow-md"
                        : "text-gray-500 hover:bg-gray-50"
                    }`}
            >
                <PlusCircle className="w-4 h-4" />
                รอการบันทึก
                <span className="bg-white/20 text-xs px-2 py-0.5 rounded-full">
                    {todoCount}
                </span>
            </button>
            <button
                onClick={() => onTabChange("history")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === "history"
                        ? "bg-blue-600 text-white shadow-md"
                        : "text-gray-500 hover:bg-gray-50"
                    }`}
            >
                <History className="w-4 h-4" />
                ประวัติย้อนหลัง
            </button>
        </div>
    );
}
