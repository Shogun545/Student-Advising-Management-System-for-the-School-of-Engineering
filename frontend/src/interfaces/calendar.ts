// src/interfaces/calendar.ts

export type EventType = "exam" | "holiday" | "activity";

export interface CalendarEvent {
  id: string | number;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  EventName: string;
  EventType: EventType;
  isFixed: boolean;
}

// Interface สำหรับข้อมูลที่จะส่งไป Backend (Payload)
export interface CreateEventPayload {
  title: string;
  type: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
}

export interface UpdateEventPayload extends CreateEventPayload {
  // อาจจะมี field อื่นเพิ่มในอนาคต
}