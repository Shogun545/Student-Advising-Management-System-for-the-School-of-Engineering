/**
 * CreateFormActions Component
 * ปุ่ม 3 อัน: ยกเลิก, บันทึกร่าง, เผยแพร่ สำหรับหน้าสร้างบันทึก
 */

import { Save, Send, Loader2, X } from "lucide-react";

interface CreateFormActionsProps {
    loading: boolean;
    onCancel: () => void;
    onSaveDraft: () => void;
    onPublish: () => void;
}

export function CreateFormActions({
    loading,
    onCancel,
    onSaveDraft,
    onPublish,
}: CreateFormActionsProps) {
    return (
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-4 pt-6 border-t border-gray-100">
            {/* Cancel */}
            <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="
          w-full sm:w-auto flex items-center justify-center gap-2
          text-gray-500 hover:text-red-500
          font-medium px-4 py-3 transition
          disabled:opacity-50 disabled:cursor-not-allowed
        "
            >
                <X className="w-4 h-4" />
                ยกเลิก
            </button>

            {/* Save Draft */}
            <button
                type="button"
                disabled={loading}
                onClick={onSaveDraft}
                className="
          w-full sm:w-auto flex items-center justify-center gap-2
          border-2 border-blue-500 text-blue-600 
          hover:bg-blue-50 hover:border-blue-600
          font-bold px-6 py-3 rounded-xl transition
          disabled:opacity-50 disabled:cursor-not-allowed
        "
            >
                {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <Save className="w-5 h-5" />
                )}
                <span>บันทึกฉบับร่าง</span>
            </button>

            {/* Publish */}
            <button
                type="button"
                disabled={loading}
                onClick={onPublish}
                className="
          w-full sm:w-auto flex items-center justify-center gap-2
          bg-gradient-to-r from-orange-500 to-red-500 
          hover:from-orange-600 hover:to-red-600
          text-white font-bold px-8 py-3 rounded-xl 
          shadow-lg shadow-orange-200/50
          hover:-translate-y-0.5 hover:shadow-xl
          transition-all
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0
        "
            >
                {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <Send className="w-5 h-5" />
                )}
                <span>{loading ? "กำลังบันทึก..." : "เผยแพร่บันทึก"}</span>
            </button>
        </div>
    );
}
