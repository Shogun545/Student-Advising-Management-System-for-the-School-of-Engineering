"use client";
import CalendarView from "@/src/components/academiccalendar/academicComponents";

export default function AdminCalendarPage() {
  // ✅ ส่ง canEdit={true}
  return <CalendarView canEdit={true} />;
}