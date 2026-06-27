// src/services/http/calendarservice.ts
import { apiClient } from "./apiclient";
import { CreateEventPayload, UpdateEventPayload } from "@/src/interfaces/calendar";

// URL paths
const EVENTS_API = "/api/events";
const HOLIDAYS_API = "/api/holidays";

/**
 * ดึงข้อมูลปฏิทิน (Events + Holidays) ตามปี
 */
export const getCalendarEventsApi = async (year: number) => {
  try {
    const res = await apiClient.get(`${HOLIDAYS_API}?year=${year}`);
    return res.data; // ส่ง data ดิบกลับไปให้ Component map ต่อ
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "ไม่สามารถดึงข้อมูลปฏิทินได้");
  }
};

/**
 * สร้างกิจกรรมใหม่
 */
export const createCalendarEventApi = async (payload: CreateEventPayload) => {
  try {
    const res = await apiClient.post(EVENTS_API, payload);
    return res.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "สร้างกิจกรรมไม่สำเร็จ");
  }
};

/**
 * อัปเดตกิจกรรมเดิม
 */
export const updateCalendarEventApi = async (id: string | number, payload: UpdateEventPayload) => {
  try {
    const res = await apiClient.put(`${EVENTS_API}/${id}`, payload);
    return res.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "แก้ไขกิจกรรมไม่สำเร็จ");
  }
};

/**
 * ลบกิจกรรม
 */
export const deleteCalendarEventApi = async (id: string | number) => {
  try {
    const res = await apiClient.delete(`${EVENTS_API}/${id}`);
    return res.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "ลบกิจกรรมไม่สำเร็จ");
  }
};