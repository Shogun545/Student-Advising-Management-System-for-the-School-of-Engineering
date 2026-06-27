export interface AppointmentItem {
  id: number;
  advisor_id: number;
  advisor_name: string;
  topic: string;
  category: string;
  date: string;       
  time_slot: string;  
  status: string;   
  appointment_status_id: number; 
  description: string;
  attachment_urls?: string[];
  advisor_image?: string;
}

export interface AppointmentResponse {
  data: AppointmentItem[];
}

export interface Advisor {
  id: number;
  prefix: string;
  first_name: string;
  last_name: string;
  major: string;
  profile_image: string;
  officeRoom: string;   
  specialties: string;  // ตรงตาม Postman
  is_active: boolean;
}

export interface Category {
  id: number;
  category: string;
}

export interface BookingFormData {
  advisor_id: number;
  advisor_name: string;
  category_id: number;
  category_name: string;
  topic_id: number;
  topic_name: string;
  date: string;       
  start_time: string; 
  end_time: string;   
  description: string;
  attachment_urls?: string[];
}

export interface Major {
  id: number;
  major: string;
}

// ลบตัวที่ซ้ำออก ให้เหลือเพียงตัวเดียวที่ถูกต้องตาม Backend
export interface TimeSlotResponse {
  start_time: string; // "09:00"
  end_time: string;   // "10:00"
  available: boolean; // true = กดจองได้
  count: number;      // จำนวนคนที่จองแล้ว
  reason: string;     // "ว่าง", "ติดสอน", "มีคนจองแล้ว 2 คิว"
}

export interface Topic {
  id: number;
  topic: string;
  description: string;
  category_id: number;
}

export interface StudentProfile {
  id: number;
  sut_id: string;
  prefix: string;
  first_name: string;
  last_name: string;
  major: string;
}