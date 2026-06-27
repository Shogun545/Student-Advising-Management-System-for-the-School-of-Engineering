/**
 * SubmissionForm Component
 * Form สำหรับส่งงานหรือแก้ไขงาน
 */

"use client";

import { Upload, X, Edit3, AlertCircle, FileText, Loader2 } from "lucide-react";
import Swal from "sweetalert2";

interface SubmissionFormProps {
    body: string;
    onBodyChange: (v: string) => void;
    file: File | null;
    onFileChange: (f: File | null) => void;
    error: string | null;
    isSubmitting: boolean;
    isEditing: boolean;
    isOverdue: boolean;
    currentFileName?: string;
    onCancelEdit: () => void;
    onSubmit: () => Promise<boolean>;
}

export function SubmissionForm({
    body,
    onBodyChange,
    file,
    onFileChange,
    error,
    isSubmitting,
    isEditing,
    isOverdue,
    currentFileName,
    onCancelEdit,
    onSubmit
}: SubmissionFormProps) {

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0];
        if (!selected) {
            onFileChange(null);
            return;
        }

        const isImage = selected.type.startsWith("image/");
        const isPdf = selected.type === "application/pdf";

        if (!isImage && !isPdf) {
            Swal.fire("ไม่รองรับไฟล์นี้", "กรุณาอัปโหลดเฉพาะไฟล์รูปภาพ หรือ PDF เท่านั้น", "warning");
            e.target.value = "";
            onFileChange(null);
            return;
        }

        onFileChange(selected);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await onSubmit();
    };

    // Button text
    const getButtonText = () => {
        if (isSubmitting) return "กำลังบันทึก...";
        if (isEditing) return "บันทึกการแก้ไข";
        if (isOverdue) return "ยืนยันส่งงาน (ล่าช้า)";
        return "ยืนยันส่งงาน";
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-5 animate-in fade-in slide-in-from-bottom-4 bg-gray-50/50 p-6 rounded-2xl border border-gray-200"
        >
            {/* Editing Mode Banner */}
            {isEditing && (
                <div className="bg-yellow-50 text-yellow-800 px-4 py-3 rounded-xl text-sm border border-yellow-200 flex justify-between items-center shadow-sm">
                    <span className="flex items-center gap-2 font-bold">
                        <Edit3 className="w-4 h-4" />
                        กำลังอยู่ในโหมดแก้ไขข้อมูล
                    </span>
                    <button
                        type="button"
                        onClick={onCancelEdit}
                        className="text-xs flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg border border-yellow-200 hover:bg-yellow-100 transition"
                    >
                        <X className="w-3 h-3" />
                        ยกเลิก
                    </button>
                </div>
            )}

            {/* Body Input */}
            <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                    รายละเอียดการทำงาน <span className="text-red-500">*</span>
                </label>
                <textarea
                    rows={5}
                    className={`w-full p-4 border rounded-xl focus:ring-2 outline-none transition bg-white resize-none ${error
                        ? "border-red-400 ring-red-100 focus:border-red-500"
                        : "border-gray-200 focus:ring-orange-100 focus:border-orange-400"
                        }`}
                    placeholder="พิมพ์รายละเอียดความคืบหน้า..."
                    value={body}
                    onChange={(e) => onBodyChange(e.target.value)}
                />
                <div className="flex justify-between items-center mt-1.5">
                    {error ? (
                        <p className="text-red-500 text-xs flex items-center gap-1 animate-pulse">
                            <AlertCircle className="w-3 h-3" />
                            {error}
                        </p>
                    ) : (
                        <span />
                    )}
                    <span className="text-xs text-gray-400">
                        {body.length} ตัวอักษร
                    </span>
                </div>
            </div>

            {/* File Upload */}
            <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                    แนบไฟล์ (รูปภาพ หรือ PDF)
                </label>

                {/* Current file indicator when editing */}
                {isEditing && !file && currentFileName && (
                    <div className="mb-3 text-xs text-gray-500 bg-white border border-gray-200 px-4 py-2.5 rounded-xl inline-flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-gray-400" />
                        ไฟล์ปัจจุบัน: <span className="font-medium">{currentFileName}</span>
                        <span className="text-gray-400">(เลือกใหม่เพื่อเปลี่ยน)</span>
                    </div>
                )}

                {/* Dropzone */}
                <div className={`border-2 border-dashed rounded-2xl p-8 text-center relative cursor-pointer transition-all bg-white ${file
                    ? "border-green-300 bg-green-50"
                    : "border-gray-300 hover:bg-orange-50 hover:border-orange-300"
                    }`}>
                    <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={handleFileChange}
                    />

                    <Upload className={`w-10 h-10 mx-auto mb-3 transition ${file ? "text-green-500" : "text-gray-400"
                        }`} />

                    {file ? (
                        <div className="space-y-1">
                            <span className="text-green-600 font-bold bg-green-100 px-3 py-1.5 rounded-lg inline-block">
                                ✓ {file.name}
                            </span>
                            <p className="text-xs text-gray-400">คลิกเพื่อเปลี่ยนไฟล์</p>
                        </div>
                    ) : (
                        <>
                            <p className="text-sm text-gray-500">
                                <span className="font-bold text-orange-500 hover:underline">คลิกเพื่อเลือกไฟล์</span>
                                {" "}หรือลากไฟล์มาวางที่นี่
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                                รองรับ JPG, PNG, PDF (สูงสุด 10MB)
                            </p>
                        </>
                    )}
                </div>
            </div>

            {/* Submit Button */}
            <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-gradient-to-r from-orange-500 to-orange-400 text-white rounded-xl font-bold hover:from-orange-600 hover:to-orange-500 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-lg shadow-orange-200 active:scale-[0.98]"
            >
                {isSubmitting ? (
                    <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        กำลังบันทึก...
                    </>
                ) : (
                    getButtonText()
                )}
            </button>
        </form>
    );
}
