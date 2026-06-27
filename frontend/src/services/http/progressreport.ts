import { apiClient } from "./apiclient";
import type { ProgressReportInterface, CreateReportDTO } from "@/src/interfaces/progressreport";

/* ---------- API Result Type ---------- */
export type ApiResult<T = any> =
  | { success: true; data: T }
  | { success: false; message?: string };

// Helper สำหรับดึง Error Message
const pickErrMsg = (error: any, fallback: string) =>
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

/* =========================================================
   CREATE Progress Report
========================================================= */
export async function CreateProgressReport(
  payload: CreateReportDTO | any
): Promise<ApiResult<ProgressReportInterface>> {
  try {
    const formData = new FormData();
    formData.append("advisor_logs_id", payload.advisor_logs_id.toString());
    formData.append("body", payload.body);

    // Status Default
    formData.append("status", payload.status || "Waiting for Review");

    if (payload.file) formData.append("file", payload.file);

    const res = await apiClient.post("/api/progress_reports", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    return { success: true, data: res.data?.data ?? res.data };
  } catch (error: any) {
    return { success: false, message: pickErrMsg(error, "ส่งรายงานไม่สำเร็จ") };
  }
}

/* =========================================================
   GET Report by Log ID
   ✅ 404 = success:true data:null
========================================================= */
export async function GetProgressReportByLogID(
  logId: number | string
): Promise<ApiResult<ProgressReportInterface | null>> {
  try {
    const res = await apiClient.get(`/api/progress_reports/log/${logId}`);
    return { success: true, data: res.data?.data ?? res.data };
  } catch (error: any) {
    // ✅ ดัก 404 ไว้ที่นี่ (กรณีไม่มีรายงาน ให้ return null ไม่ใช่ error)
    if (error?.response?.status === 404) {
      return { success: true, data: null };
    }
    return { success: false, message: pickErrMsg(error, "โหลดรายงานไม่สำเร็จ") };
  }
}

/* =========================================================
   UPDATE / EDIT Progress Report (PUT)
   ✅ ใช้สำหรับแก้ไขรายงานที่ส่งไปแล้ว
========================================================= */
export async function UpdateProgressReport(
  id: number, 
  formData: FormData
): Promise<ApiResult<ProgressReportInterface>> {
  try {
    // ใช้ PUT ไปที่ ID ของ Report
    const res = await apiClient.put(`/api/progress_reports/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    
    return { success: true, data: res.data?.data ?? res.data };
  } catch (error: any) {
    return { 
      success: false, 
      message: pickErrMsg(error, "แก้ไขรายงานไม่สำเร็จ") 
    };
  }
}

/* =========================================================
   REVIEW Report (Advisor)
========================================================= */
export async function ReviewProgressReport(
  reportId: number,
  status: "Completed" | "Need Revision" | "Pending Revision",
  feedback: string
): Promise<ApiResult<ProgressReportInterface>> {
  try {
    const res = await apiClient.patch(`/api/progress_reports/${reportId}/review`, {
      status,
      feedback,
    });

    return { success: true, data: res.data?.data ?? res.data };
  } catch (error: any) {
    return { success: false, message: pickErrMsg(error, "รีวิวรายงานไม่สำเร็จ") };
  }
}