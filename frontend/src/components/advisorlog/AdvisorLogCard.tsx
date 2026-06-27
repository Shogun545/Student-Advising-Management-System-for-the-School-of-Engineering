/**
 * AdvisorLogCard Component
 * Card แสดงข้อมูล Appointment + Advisor Log
 */

"use client";

import { useRouter } from "next/navigation";
import { Calendar, User, ChevronRight, FileText } from "lucide-react";
import { formatDateTimeThai } from "@/src/utils/formatters";
import type { CardData } from "@/src/interfaces/advisorlog";

interface AdvisorLogCardProps {
    data: CardData;
    mode: "todo" | "history";
}

export function AdvisorLogCard({ data, mode }: AdvisorLogCardProps) {
    const router = useRouter();
    const { appointment: appt, advisorLog: log } = data;
    const isDraft = log?.status === "Draft";

    const handleClick = () => {
        if (mode === "todo") {
            router.push(
                isDraft
                    ? `/advisor/advisorlog/edit/${log?.id}`
                    : `/advisor/advisorlog/create?appointmentId=${appt.id}`
            );
        } else {
            router.push(`/advisor/advisorlog/${log?.id}`);
        }
    };

    return (
        <div className="group bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-lg hover:border-orange-100 hover:-translate-y-1 transition-all duration-300 flex flex-col">
            {/* Date Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-500 bg-gray-50 px-2 py-1 rounded-md">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDateTimeThai(appt.startAt)}
                </div>
                {isDraft && (
                    <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold">
                        ร่างบันทึก
                    </span>
                )}
            </div>

            {/* Student Info */}
            <div className="mb-4">
                <div className="flex items-center gap-2 mb-1 text-gray-400">
                    <User className="w-3.5 h-3.5" />
                    <span className="text-[10px] uppercase font-bold">นักศึกษา</span>
                </div>
                <h3 className="text-base font-bold text-gray-900 line-clamp-1">
                    {appt.student.fullName}
                </h3>
                <p className="text-xs text-gray-400">{appt.student.sutId || "-"}</p>
            </div>

            {/* Topic */}
            <div className="bg-gray-50 p-3 rounded-xl mb-6 flex-grow">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">
                    หัวข้อการปรึกษา
                </p>
                <p className="text-sm text-gray-700 font-medium line-clamp-2">
                    "{appt.topic}"
                </p>
            </div>

            {/* Actions */}
            <div className="mt-auto">
                {mode === "todo" ? (
                    <button
                        onClick={handleClick}
                        className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold shadow-md transition-all ${isDraft
                                ? "bg-yellow-500 hover:bg-yellow-600 text-white shadow-yellow-200"
                                : "bg-[#F26522] hover:bg-[#d1490e] text-white shadow-orange-200"
                            }`}
                    >
                        {isDraft ? "แก้ไขบันทึกเดิม" : "สร้างบันทึกใหม่"}
                        <ChevronRight className="w-4 h-4" />
                    </button>
                ) : (
                    <button
                        onClick={handleClick}
                        className="w-full py-3 rounded-xl bg-white border border-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-50 hover:text-blue-600 hover:border-blue-200 transition-all flex items-center justify-center gap-2"
                    >
                        <FileText className="w-4 h-4" />
                        ดูรายละเอียด
                    </button>
                )}
            </div>
        </div>
    );
}
