import { AdvisorResponse } from "@/src/interfaces/advisorcontact";
import { apiClient } from "./apiclient";
import type { AdvisorProfileResponse } from "@/src/interfaces/advisorprofile";

export async function getAdvisorProfile() {
  try {
    const res = await apiClient.get("/api/advisor/me/profile");
    return res.data as AdvisorProfileResponse;
  } catch (err: any) {
    throw new Error(err.response?.data?.message || "โหลดข้อมูลโปรไฟล์ล้มเหลว");
  }
}

export async function updateAdvisorProfile(
  profileData: Partial<AdvisorProfileResponse>
) {
  try {
    const res = await apiClient.put("/api/advisor/me/profile", profileData);
    return res.data as AdvisorProfileResponse;
  } catch (err: any) {
    throw new Error(err.response?.data?.message || "อัปเดตข้อมูลโปรไฟล์ล้มเหลว");
  }
};

export async function getAllAdvisors() {
  try {
    // ใช้ Endpoint ที่ Backend เตรียมไว้สำหรับดึงรายชื่ออาจารย์ทั้งหมด
    const res = await apiClient.get("/api/advisors"); 
    return res.data as AdvisorResponse[];
  } catch (err: any) {
    throw new Error(err.response?.data?.message || "โหลดรายชื่ออาจารย์ล้มเหลว");
  }
}

/**
 * (เผื่อไว้) สำหรับนักศึกษา: ดูรายละเอียดอาจารย์รายคนแบบเจาะจง
 */
export async function getAdvisorById(id: number) {
  try {
    const res = await apiClient.get(`/api/advisors/${id}`);
    return res.data as AdvisorResponse;
  } catch (err: any) {
    throw new Error(err.response?.data?.message || "โหลดข้อมูลอาจารย์ล้มเหลว");
  }
}

export async function updateAdvisorAvailability(newStatus: boolean) {
  try {
    const res = await apiClient.put(`/api/advisor/me/availability`, {
      status: newStatus,
    });
    return res.data;
  } catch (err) { throw new Error("อัปเดตสถานะไม่สำเร็จ"); }
}