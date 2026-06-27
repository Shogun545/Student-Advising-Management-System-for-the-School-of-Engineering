import { apiClient } from "./apiclient";
import type { 
  TimeSlotEntry, 
  CreateTimeSlotRequest, 
  AutoGenerateRequest,
  StandardSlotResponse 
} from "@/src/interfaces/adminslots";

const SLOTS_API_URL = "/api/admin/time-slots";

// ดึงรายการช่วงเวลาทั้งหมด
export const getStandardSlots = async (): Promise<TimeSlotEntry[]> => {
  // ใช้ Generic Type <TimeSlotEntry[]> เพื่อบอก TypeScript ว่า data คืออาเรย์ของ slot
  const res = await apiClient.get<TimeSlotEntry[]>(SLOTS_API_URL);
  return res.data; 
};

// เพิ่มทีละอัน
export const createStandardSlot = async (payload: CreateTimeSlotRequest): Promise<StandardSlotResponse> => {
  const res = await apiClient.post<StandardSlotResponse>(SLOTS_API_URL, payload);
  return res.data;
};

// ลบทีละอัน
export const deleteStandardSlot = async (id: number): Promise<StandardSlotResponse> => {
  const res = await apiClient.delete<StandardSlotResponse>(`${SLOTS_API_URL}/${id}`);
  return res.data;
};

// ล้างและสร้างโครงสร้างใหม่ทั้งหมด (Dynamic)
export const generateSlots = async (payload: AutoGenerateRequest): Promise<StandardSlotResponse> => {
  const res = await apiClient.post<StandardSlotResponse>(`${SLOTS_API_URL}/generate`, payload);
  return res.data;
};