"use client";

import { useSearchParams } from "next/navigation";
import { useAdvisorLogs } from "@/src/hooks/useAdvisorLogs";
import { Alert } from "@/src/components/ui";
import {
  AdvisorLogCard,
  TabSwitcher,
  EmptyState,
  LoadingSkeleton,
} from "@/src/components/advisorlog";

/**
 * AdvisorLog Page
 * หน้าจัดการบันทึกการให้คำปรึกษา
 */
export default function AdvisorLogPage() {
  const search = useSearchParams();
  const studentId = search?.get("studentId") ?? "";

  const {
    displayItems,
    loading,
    error,
    activeTab,
    setActiveTab,
    todoCount,
  } = useAdvisorLogs({ studentId: studentId || undefined });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            <span className="bg-gradient-to-r from-orange-500 to-red-500 text-transparent bg-clip-text">
              บันทึกการให้คำปรึกษา
            </span>
          </h1>
          <p className="text-gray-500 mt-1 text-sm">
            จัดการบันทึกผลการนัดหมายที่เสร็จสิ้นแล้ว
          </p>
        </div>
        <TabSwitcher
          activeTab={activeTab}
          onTabChange={setActiveTab}
          todoCount={todoCount}
        />
      </div>

      {/* Error State */}
      {error && <Alert type="error" message={error} />}

      {/* Content */}
      {loading ? (
        <LoadingSkeleton />
      ) : displayItems.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayItems.map((item) => (
            <AdvisorLogCard
              key={item.appointment.id}
              data={item}
              mode={activeTab}
            />
          ))}
        </div>
      )}
    </div>
  );
}