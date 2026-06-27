// src/services/http/holidayacademiccalendar.ts
import { apiClient } from "./apiclient";
import { Holiday } from "@/src/interfaces/holidayacademiccalendar";

const HOLIDAYS_API = "/api/holidays";

export const fetchThaiHolidays = async (year: number): Promise<Holiday[]> => {
  if (!year) {
    console.error("Year is undefined!");
    return [];
  }

  try {
    // ไม่ต้องใส่ process.env.NEXT_PUBLIC_API_URL เองแล้ว เพราะ apiClient จัดการให้
    // ไม่ต้องใส่ Headers Authorization เอง เพราะ interceptor ใน apiclient จัดการให้
    const response = await apiClient.get(`${HOLIDAYS_API}?year=${year}`);
    
    // axios ส่งกลับเป็น response.data โดยตรง ไม่ต้อง .json()
    return response.data;
  } catch (error: any) {
    console.error("Failed to fetch holidays:", error);
    // throw error ต่อ หรือ return [] ตาม policy ของคุณ (ในที่นี้ทำตามโค้ดเดิมคือ log แล้ว return empty)
    return [];
  }
};