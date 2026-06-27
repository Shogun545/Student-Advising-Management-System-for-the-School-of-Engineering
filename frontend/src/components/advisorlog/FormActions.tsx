/**
 * FormActions Component
 * ปุ่ม Save Draft และ Publish
 */

import { Save, Send, Loader2 } from "lucide-react";

interface FormActionsProps {
    saving: boolean;
    onSaveDraft: () => void;
    onPublish: () => void;
}

export function FormActions({ saving, onSaveDraft, onPublish }: FormActionsProps) {
    return (
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-4 pt-6 border-t border-gray-100">
            {/* Save Draft */}
            <button
                type="button"
                disabled={saving}
                onClick={onSaveDraft}
                className="
          w-full sm:w-auto flex items-center justify-center gap-2
          border-2 border-blue-500 text-blue-600 
          hover:bg-blue-50 hover:border-blue-600
          font-bold px-8 py-3 rounded-xl transition
          disabled:opacity-50 disabled:cursor-not-allowed
        "
            >
                {saving ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <Save className="w-5 h-5" />
                )}
                <span>{saving ? "กำลังบันทึก..." : "บันทึกฉบับร่าง"}</span>
            </button>

            {/* Publish */}
            <button
                type="button"
                disabled={saving}
                onClick={onPublish}
                className="
          w-full sm:w-auto flex items-center justify-center gap-2
          bg-gradient-to-r from-orange-500 to-red-500 
          hover:from-orange-600 hover:to-red-600
          text-white font-bold px-10 py-3 rounded-xl 
          shadow-lg shadow-orange-200/50
          hover:-translate-y-0.5 hover:shadow-xl
          transition-all
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0
        "
            >
                {saving ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                    <Send className="w-5 h-5" />
                )}
                <span>{saving ? "กำลังทำงาน..." : "เผยแพร่ทันที"}</span>
            </button>
        </div>
    );
}
