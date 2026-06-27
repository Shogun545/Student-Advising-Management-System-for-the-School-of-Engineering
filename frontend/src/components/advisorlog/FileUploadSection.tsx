/**
 * FileUploadSection Component
 * จัดการไฟล์แนบ - แสดงไฟล์เดิม + upload ใหม่
 * 
 * ใช้ useRef + useState สำหรับจัดการ file input
 * รองรับการเลือกไฟล์ซ้ำหลังลบ
 */

"use client";

import { ChangeEvent, useRef, useState, useEffect } from "react";
import { FileText, Upload, X, AlertTriangle } from "lucide-react";

interface FileUploadSectionProps {
    existingFiles: string[];
    newFiles: File[];
    onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
    onRemoveNewFile: (idx: number) => void;
    disabled?: boolean;
}

export function FileUploadSection({
    existingFiles,
    newFiles,
    onFileChange,
    onRemoveNewFile,
    disabled = false,
}: FileUploadSectionProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    // ใช้ inputKey เพื่อ force re-mount input เมื่อลบไฟล์
    const [inputKey, setInputKey] = useState(0);

    // เมื่อ newFiles เปลี่ยน (เช่น ลบไฟล์) ให้ reset inputKey
    useEffect(() => {
        setInputKey(prev => prev + 1);
    }, [newFiles.length]);

    const handleClick = () => {
        if (!disabled && fileInputRef.current) {
            fileInputRef.current.value = "";
            fileInputRef.current.click();
        }
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        onFileChange(e);
        // Reset input value หลังเลือกไฟล์
        if (e.target) {
            e.target.value = "";
        }
    };

    return (
        <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide flex items-center gap-2">
                <FileText className="w-4 h-4" />
                ไฟล์แนบ
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Existing Files */}
                <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-3">ไฟล์ปัจจุบัน</p>
                    {existingFiles.length === 0 ? (
                        <p className="text-gray-400 text-sm italic flex items-center gap-2">
                            <span className="text-lg">📂</span> ไม่มีไฟล์แนบ
                        </p>
                    ) : (
                        <ul className="space-y-2">
                            {existingFiles.map((name, idx) => (
                                <li
                                    key={idx}
                                    className="flex items-center gap-2 text-sm text-gray-700 bg-white px-3 py-2 rounded-lg border border-gray-100"
                                >
                                    <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                                    <span className="truncate">{name}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Upload New Files */}
                <div className="space-y-3">
                    {/* Hidden file input */}
                    <input
                        key={inputKey}
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleChange}
                        disabled={disabled}
                    />

                    {/* Upload button */}
                    <button
                        type="button"
                        onClick={handleClick}
                        disabled={disabled}
                        className={`
                            w-full flex flex-col items-center justify-center gap-2 
                            border-2 border-dashed rounded-xl p-6 
                            transition group
                            ${disabled
                                ? "border-gray-200 bg-gray-50 cursor-not-allowed"
                                : "border-gray-300 hover:border-orange-400 hover:bg-orange-50 cursor-pointer"
                            }
                        `}
                    >
                        <Upload className={`w-8 h-8 transition ${disabled ? "text-gray-300" : "text-gray-400 group-hover:text-orange-500 group-hover:scale-110"}`} />
                        <span className={`text-sm font-bold ${disabled ? "text-gray-400" : "text-gray-600 group-hover:text-orange-600"}`}>
                            คลิกเพื่อเลือกไฟล์
                        </span>
                        <span className="text-xs text-gray-400">PDF, JPG, PNG (สูงสุด 10MB)</span>
                    </button>

                    {/* New Files Preview */}
                    {newFiles.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs font-bold text-green-600">
                                ✅ ไฟล์ใหม่ที่เลือก ({newFiles.length})
                            </p>
                            <ul className="space-y-1.5">
                                {newFiles.map((file, idx) => (
                                    <li
                                        key={idx}
                                        className="flex items-center justify-between gap-2 text-sm bg-green-50 border border-green-100 px-3 py-2 rounded-lg"
                                    >
                                        <span className="flex items-center gap-2 text-green-700 truncate">
                                            <FileText className="w-4 h-4 shrink-0" />
                                            <span className="truncate">{file.name}</span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => onRemoveNewFile(idx)}
                                            disabled={disabled}
                                            className="text-red-400 hover:text-red-600 hover:bg-red-100 p-1 rounded transition"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>

            {/* Warning */}
            {newFiles.length > 0 && (
                <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold">หมายเหตุ</p>
                        <p>หากบันทึก ระบบจะ<strong>ลบไฟล์เดิมทั้งหมด</strong>และใช้ไฟล์ชุดใหม่แทน</p>
                    </div>
                </div>
            )}
        </div>
    );
}
