"use client";

import { FileText } from "lucide-react";

import { useStudentLogs } from "@/src/hooks/useStudentLogs";
import { Alert } from "@/src/components/ui";
import {
  StudentLogCard,
  StudentTabSwitcher,
  StudentLogSkeleton,
} from "@/src/components/student";

/**
 * Student Advisor Log Page
 * หน้าดูบันทึกการปรึกษาและส่งรายงานความคืบหน้า
 */
export default function StudentAdvisorLogPage() {
  const {
    logs,
    loading,
    error,
    activeTab,
    setActiveTab,
    pendingCount,
  } = useStudentLogs();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          <span className="bg-gradient-to-r from-orange-500 to-red-500 text-transparent bg-clip-text">
            บันทึกการปรึกษาของฉัน
          </span>
        </h1>
        <p className="text-sm text-gray-500 mt-1 font-medium">
          รวมประวัติรายละเอียดและคำแนะนำจากการเข้าพบอาจารย์ที่ปรึกษา
        </p>
      </div>

      {/* Tabs */}
      <StudentTabSwitcher
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingCount={pendingCount}
      />

      {/* Error State */}
      {error && <Alert type="error" message={error} />}

      {/* Content */}
      {loading ? (
        <StudentLogSkeleton />
      ) : logs.length === 0 ? (
        <div className="py-20 text-center border-2 border-dashed border-gray-200 rounded-3xl bg-white/50">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">
            {activeTab === "PENDING"
              ? "เก่งมาก! ไม่มีงานค้างส่งในขณะนี้"
              : "ไม่พบรายการ"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {logs.map((log) => (
            <StudentLogCard key={log.id} data={log} />
          ))}
        </div>
      )}
    </div>
  );
}