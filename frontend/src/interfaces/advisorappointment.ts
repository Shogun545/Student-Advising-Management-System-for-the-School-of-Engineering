export interface AdvisorAppointmentItem {
  appointment_id: number;
  sut_id: string;
  student_name: string;
  student_image?: string;
  major: string;
  topic: string;
  category: string;
  date: string;
  time_slot: string;
  description: string;
  status?: string; 
  appointment_status_id?: number; 
  attachment_urls?: string[];
}