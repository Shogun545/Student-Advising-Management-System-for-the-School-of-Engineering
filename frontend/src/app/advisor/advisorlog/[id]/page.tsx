"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Edit3, FileText, Paperclip } from "lucide-react";

import { GetAdvisorLogByID } from "@/src/services/http/advisorlog";
import { apiClient } from "@/src/services/http/apiclient";
import { splitCsv, formatDate } from "@/src/utils/formatters";
import type { LogStatus } from "@/src/interfaces/advisorlog";

import { Alert } from "@/src/components/ui";
import {
  StatusBadge,
  DetailSkeleton,
  FileCard,
} from "@/src/components/advisorlog";

// Type สำหรับ Log Data
type AdvisorLogItem = {
  id: number;
  appointmentId: number;
  title: string;
  body: string;
  status: LogStatus;
  requiresReport: boolean;
  fileName?: string;
  filePath?: string;
  createdAt?: string;
  updatedAt?: string;
};

/**
 * AdvisorLog Detail Page
 * หน้าดูรายละเอียดบันทึกการให้คำปรึกษา
 */
export default function AdvisorLogDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id;

  const [loading, setLoading] = useState(true);
  const [log, setLog] = useState<AdvisorLogItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadingIndex, setDownloadingIndex] = useState<number | null>(null);

  const numericId = useMemo(() => {
    const v = Array.isArray(id) ? id[0] : id;
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [id]);

  // Load data
  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!numericId) {
        setError("ไม่พบรหัสเอกสาร (Invalid ID)");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const res = await GetAdvisorLogByID(numericId);
        if (!mounted) return;

        if (!res.success) {
          setError(res.message || "โหลดข้อมูลไม่สำเร็จ");
          setLog(null);
        } else {
          const d = res.data?.data ?? res.data ?? {};
          setLog({
            id: Number(d.id ?? d.ID),
            appointmentId: Number(d.appointmentId ?? d.AppointmentID),
            title: d.title ?? d.Title ?? "",
            body: d.body ?? d.Body ?? "",
            status: d.status ?? d.Status ?? "Draft",
            requiresReport: !!(d.requiresReport ?? d.RequiresReport),
            fileName: d.fileName ?? d.FileName,
            filePath: d.filePath ?? d.FilePath,
            createdAt: d.createdAt ?? d.CreatedAt,
            updatedAt: d.updatedAt ?? d.UpdatedAt,
          });
        }
      } catch (err: any) {
        if (mounted) setError(err.message || "เกิดข้อผิดพลาดในการเชื่อมต่อ");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, [numericId]);

  const fileNames = splitCsv(log?.fileName);
  const filePaths = splitCsv(log?.filePath);

  // Download file
  async function openFile(logId: number, index: number, fileName?: string) {
    if (downloadingIndex !== null) return;
    setDownloadingIndex(index);

    try {
      const resp = await apiClient.get(`/api/advisor_logs/${logId}/files/${index}`, {
        responseType: "blob",
      });

      const blobUrl = URL.createObjectURL(resp.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.target = "_blank";
      link.download = fileName || `file-${logId}-${index}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
    } catch (err) {
      alert("ไม่สามารถเปิดไฟล์ได้");
      console.error(err);
    } finally {
      setDownloadingIndex(null);
    }
  }

  const goBack = () => router.push("/advisor/advisorlog");

  // Skeleton Loading
  if (loading) {
    return <DetailSkeleton />;
  }

  // Error State
  if (error) {
    return (
      <div className="space-y-4">
        <Alert type="error" message={error} />
        <button onClick={goBack} className="text-blue-500 hover:underline">
          กลับไปหน้ารายการ
        </button>
      </div>
    );
  }

  // Not Found
  if (!log) {
    return (
      <div className="text-center py-10">
        <p className="text-gray-500">ไม่พบข้อมูลบันทึก</p>
        <button onClick={goBack} className="mt-4 text-blue-500 hover:underline">
          กลับไปหน้ารายการ
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            <span className="bg-gradient-to-r from-orange-500 to-red-500 text-transparent bg-clip-text">
              รายละเอียดบันทึก
            </span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            ดูรายละเอียดการให้คำปรึกษาและไฟล์แนบ
          </p>
        </div>
        <button
          onClick={goBack}
          className="
            flex items-center gap-2 
            bg-gray-50 border border-gray-200 
            text-gray-600 hover:text-red-500 hover:border-red-200
            font-semibold px-4 py-2 rounded-xl
            transition-all
          "
        >
          <ArrowLeft className="w-4 h-4" />
          กลับ
        </button>
      </div>

      {/* Hero Card */}
      <div className="bg-gradient-to-br from-orange-50 to-white rounded-2xl border border-orange-100 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3">
            {/* Status + ID */}
            <div className="flex items-center gap-3">
              <StatusBadge status={log.status} />
              <span className="text-xs text-gray-400 font-mono">#{log.id}</span>
            </div>

            {/* Title */}
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
                {log.title || "ไม่มีหัวข้อ"}
              </h2>
              <p className="text-sm text-gray-500 mt-1">หัวข้อการปรึกษา</p>
            </div>
          </div>

          {/* Date */}
          <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-xl border border-gray-100 min-w-fit shadow-sm">
            <div className="bg-orange-100 p-2 rounded-lg text-orange-500">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase">บันทึกเมื่อ</p>
              <p className="text-sm font-bold text-gray-800">{formatDate(log.createdAt)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 space-y-8">
        {/* Body */}
        <div>
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide flex items-center gap-2 border-b border-gray-100 pb-3 mb-4">
            <FileText className="w-4 h-4" />
            รายละเอียด
          </h3>
          <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words min-h-[80px]">
            {log.body || <span className="text-gray-400 italic">- ไม่มีการระบุรายละเอียด -</span>}
          </div>
        </div>

        {/* Files */}
        <div>
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide flex items-center gap-2 border-b border-gray-100 pb-3 mb-4">
            <Paperclip className="w-4 h-4" />
            ไฟล์แนบ
            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs ml-1">
              {fileNames.length}
            </span>
          </h3>

          {fileNames.length === 0 ? (
            <div className="bg-gray-50 rounded-xl border border-dashed border-gray-300 p-8 text-center">
              <p className="text-gray-400 text-sm">ไม่มีไฟล์แนบในบันทึกนี้</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fileNames.map((name, idx) => (
                <FileCard
                  key={idx}
                  fileName={name}
                  fileUrl={filePaths[idx]}
                  isDownloading={downloadingIndex === idx}
                  onDownload={() => openFile(log.id, idx, name)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Button (only for Draft) */}
      {log.status === "Draft" && (
        <div className="flex justify-end">
          <button
            onClick={() => router.push(`/advisor/advisorlog/edit/${log.id}`)}
            className="
              flex items-center gap-2
              bg-gradient-to-r from-orange-500 to-red-500 
              hover:from-orange-600 hover:to-red-600
              text-white font-bold px-8 py-3 rounded-xl 
              shadow-lg shadow-orange-200/50
              hover:-translate-y-0.5 transition-all
            "
          >
            <Edit3 className="w-4 h-4" />
            แก้ไขบันทึก
          </button>
        </div>
      )}
    </div>
  );
}