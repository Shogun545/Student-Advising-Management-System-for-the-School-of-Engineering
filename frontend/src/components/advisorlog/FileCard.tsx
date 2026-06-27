/**
 * FileCard Component
 * Card แสดงไฟล์แนบ + ปุ่ม download + thumbnail สำหรับรูปภาพ
 * 
 * รองรับ:
 * - Direct URL (Cloudinary) - เปิดลิงก์ตรง
 * - Legacy API download - fetch blob ถ้าไม่มี URL
 * - Image thumbnail preview
 */

import { FileText, Download, Loader2, Image as ImageIcon, ExternalLink } from "lucide-react";
import { useState } from "react";

interface FileCardProps {
    fileName: string;
    fileUrl?: string;           // Cloudinary URL (direct link)
    isDownloading?: boolean;    // for legacy API download
    onDownload?: () => void;    // fallback for old system
}

// Helper: ตรวจสอบว่าเป็นไฟล์รูปภาพหรือไม่
function isImageFile(fileName: string): boolean {
    const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
    const lower = fileName.toLowerCase();
    return imageExts.some(ext => lower.endsWith(ext));
}

// Helper: ตรวจสอบว่าเป็น external URL
function isExternalUrl(url?: string): boolean {
    return !!url && (url.startsWith('http://') || url.startsWith('https://'));
}

export function FileCard({ fileName, fileUrl, isDownloading = false, onDownload }: FileCardProps) {
    const [imageError, setImageError] = useState(false);

    const isImage = isImageFile(fileName);
    const hasDirectUrl = isExternalUrl(fileUrl);

    // เปิด URL โดยตรง
    const handleOpenDirect = () => {
        if (fileUrl) {
            window.open(fileUrl, '_blank', 'noopener,noreferrer');
        }
    };

    // ใช้ direct link ถ้ามี, ไม่งั้น fallback เป็น onDownload
    const handleClick = () => {
        if (hasDirectUrl) {
            handleOpenDirect();
        } else if (onDownload) {
            onDownload();
        }
    };

    return (
        <div className="flex flex-col border border-gray-200 rounded-xl bg-gray-50/50 hover:bg-white hover:border-orange-300 hover:shadow-md transition group overflow-hidden">
            {/* Thumbnail สำหรับรูปภาพ */}
            {isImage && hasDirectUrl && !imageError && (
                <div className="relative aspect-video bg-gray-100 cursor-pointer" onClick={handleClick}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={fileUrl}
                        alt={fileName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={() => setImageError(true)}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 p-2 rounded-full shadow-lg">
                            <ExternalLink className="w-5 h-5 text-orange-500" />
                        </div>
                    </div>
                </div>
            )}

            {/* File Info + Download Button */}
            <div className="flex items-center justify-between p-3">
                <div className="flex items-center gap-3 overflow-hidden">
                    <div className="bg-white p-2 rounded-lg border border-gray-100 shadow-sm group-hover:bg-orange-50">
                        {isImage ? (
                            <ImageIcon className="w-5 h-5 text-blue-500" />
                        ) : (
                            <FileText className="w-5 h-5 text-orange-500" />
                        )}
                    </div>
                    <span className="text-sm text-gray-700 font-medium truncate">
                        {fileName}
                    </span>
                </div>

                <button
                    disabled={isDownloading}
                    onClick={handleClick}
                    className="
                        flex items-center gap-1.5
                        text-xs font-semibold text-orange-500 
                        bg-orange-50 px-3 py-1.5 rounded-lg 
                        hover:bg-orange-500 hover:text-white 
                        transition
                        disabled:opacity-50 disabled:cursor-not-allowed
                        shrink-0
                    "
                >
                    {isDownloading ? (
                        <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Loading...
                        </>
                    ) : hasDirectUrl ? (
                        <>
                            <ExternalLink className="w-3.5 h-3.5" />
                            เปิดดู
                        </>
                    ) : (
                        <>
                            <Download className="w-3.5 h-3.5" />
                            ดาวน์โหลด
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
