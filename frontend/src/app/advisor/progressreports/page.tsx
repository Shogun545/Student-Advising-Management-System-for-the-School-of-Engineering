"use client";

import { FileText, Clock, AlertCircle, User } from "lucide-react";

import { useProgressReports } from "@/src/hooks/useProgressReports";
import { Alert, StatCard } from "@/src/components/ui";
import {
  ProgressReportCard,
  ProgressReportSkeleton,
} from "@/src/components/progressreports";

/**
 * Advisor Progress Reports Page
 * ติดตามรายงานความคืบหน้าจากนักศึกษา
 */
export default function AdvisorProgressReportsPage() {
  const { rows, loading, error, stats } = useProgressReports();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          <span className="bg-gradient-to-r from-orange-500 to-red-500 text-transparent bg-clip-text">
            ติดตามรายงานความคืบหน้า
          </span>
        </h1>
        <p className="text-gray-500 mt-2 text-sm">
          ตรวจสอบรายงานที่นักศึกษาส่งมาจาก "บันทึกหลังการให้คำปรึกษา"
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="รายการทั้งหมด"
          value={stats.total}
          icon={<FileText className="w-5 h-5 text-gray-500" />}
        />
        <StatCard
          label="รอตรวจ (ด่วน)"
          value={stats.waiting}
          color="text-blue-600"
          bg="bg-blue-50"
          icon={<Clock className="w-5 h-5 text-blue-500" />}
        />
        <StatCard
          label="กำลังแก้ไข"
          value={stats.revision}
          color="text-red-600"
          bg="bg-red-50"
          icon={<AlertCircle className="w-5 h-5 text-red-500" />}
        />
        <StatCard
          label="รอนักศึกษาส่ง"
          value={stats.pending}
          color="text-orange-600"
          bg="bg-orange-50"
          icon={<User className="w-5 h-5 text-orange-500" />}
        />
      </div>

      {/* Error State */}
      {error && <Alert type="error" message={error} />}

      {/* Content */}
      {loading ? (
        <ProgressReportSkeleton />
      ) : rows.length === 0 ? (
        <div className="py-24 text-center border-2 border-dashed border-gray-200 rounded-3xl bg-white/50">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">
            ไม่มีรายการที่ต้องตรวจสอบในขณะนี้
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rows.map((item) => (
            <ProgressReportCard key={item.id} data={item} />
          ))}
        </div>
      )}
    </div>
  );
}