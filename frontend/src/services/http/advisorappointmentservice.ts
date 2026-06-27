import { apiClient } from "./apiclient";
import { AdvisorAppointmentItem } from "@/src/interfaces/advisorappointment";

export async function getAdvisorAppointments(): Promise<AdvisorAppointmentItem[]> {
  const res = await apiClient.get<AdvisorAppointmentItem[]>("/api/advisor/appointments");
  return res.data;
}

//อันนี้เค้าไม่รุ้เค้าใส่ไว้มั่วๆก่อนนะส้มแก้ในนี้เอาเลยตอนทำ update status 
export async function approveAppointment(appId: number): Promise<void> {
  await apiClient.post(`/api/advisor/appointments/${appId}/approve`);
}


export async function requestReschedule(appId: number): Promise<void> {
  await apiClient.post(`/api/advisor/appointments/${appId}/request-reschedule`);
}
export async function completeAppointment(appId: number): Promise<void> {
  await apiClient.post(`/api/advisor/appointments/${appId}/complete`);
}
