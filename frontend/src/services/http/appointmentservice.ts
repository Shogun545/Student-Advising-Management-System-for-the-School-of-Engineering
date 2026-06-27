import { apiClient } from "./apiclient";
import { AppointmentItem } from "@/src/interfaces/appointment";
import { Advisor, Major, TimeSlotResponse, StudentProfile } from "@/src/interfaces/appointment";


export async function getMyAppointments(): Promise<AppointmentItem[]> {
  const res = await apiClient.get<AppointmentItem[]>("/api/myappointments");
  return res.data;
}

export async function cancelAppointment(appId: number): Promise<void> {
  await apiClient.patch(`/api/appointments/${appId}/cancel`, {});
}

export async function getAdvisors() {
  const res = await apiClient.get("/api/advisors");
  return res.data;
}

export async function getCategories() {
  const res = await apiClient.get("/api/categories");
  return res.data;
}

export async function getTopics(categoryId: number) {
  const res = await apiClient.get(`/api/topics?category_id=${categoryId}`);
  return res.data;
}


export async function getMajors() {
  const res = await apiClient.get("/api/majors");
  return res.data; 
}

export async function getAvailableSlots(advisorId: number, date: string): Promise<TimeSlotResponse[]> {
  const res = await apiClient.get(`/api/advisor/${advisorId}/slots`, {
    params: { date }
  });
  return res.data.slots; 
}

// ดึงโปรไฟล์นักศึกษา (ตัวเอง)
export const getStudentProfile = async (): Promise<StudentProfile> => 
  (await apiClient.get("/api/me")).data;

// สร้างการนัดหมายใหม่
export const createAppointment = async (data: any) => 
  (await apiClient.post("/api/appointments", data)).data;

export const getAppointmentById = async (id: number) => {
  const response = await apiClient.get(`/api/appointments/${id}`);
  return response.data;
};

export const rescheduleByStudent = async (appId: number, data: {
  new_date: string;
  new_start_time: string;
  new_end_time: string;
}) => {
  const response = await apiClient.patch(`/api/student/appointments/${appId}/reschedule`, data);
  return response.data;
};