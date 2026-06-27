/**
 * ReportToggle Component
 * Toggle สำหรับเลือก ต้องส่ง/ไม่ต้องส่ง รายงาน
 */

import { ClipboardList } from "lucide-react";

interface ReportToggleProps {
    value: boolean | null;
    onChange: (value: boolean) => void;
    disabled?: boolean;
}

export function ReportToggle({ value, onChange, disabled = false }: ReportToggleProps) {
    return (
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="bg-orange-100 p-2 rounded-xl">
                        <ClipboardList className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-800">สั่งงาน / การบ้าน</h3>
                        <p className="text-sm text-gray-500">
                            ให้นักศึกษาส่งรายงานความคืบหน้าภายใน 1 สัปดาห์หรือไม่?
                        </p>
                    </div>
                </div>

                <div className="flex bg-gray-100 p-1.5 rounded-xl border border-gray-200 shadow-inner">
                    <button
                        type="button"
                        onClick={() => onChange(true)}
                        disabled={disabled}
                        className={`
              px-6 py-2.5 rounded-lg text-sm font-bold transition-all
              ${value === true
                                ? "bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg scale-105"
                                : "text-gray-500 hover:bg-white hover:text-gray-700"
                            }
              disabled:opacity-50 disabled:cursor-not-allowed
            `}
                    >
                        ต้องส่ง
                    </button>
                    <button
                        type="button"
                        onClick={() => onChange(false)}
                        disabled={disabled}
                        className={`
              px-6 py-2.5 rounded-lg text-sm font-bold transition-all
              ${value === false
                                ? "bg-gray-600 text-white shadow-lg scale-105"
                                : "text-gray-500 hover:bg-white hover:text-gray-700"
                            }
              disabled:opacity-50 disabled:cursor-not-allowed
            `}
                    >
                        ไม่ต้องส่ง
                    </button>
                </div>
            </div>

            {value === null && (
                <p className="mt-3 text-xs text-red-500 font-medium">
                    * กรุณาเลือกตัวเลือก
                </p>
            )}
        </div>
    );
}
