export interface BookingFormData {
  advisor_id: number;
  advisor_name: string; // เก็บไว้โชว์หน้าสรุป
  category_id: number;
  category_name: string;
  topic_id: number;
  topic_name: string;
  date: string;       // "2025-12-30"
  start_time: string; // "13:00"
  end_time: string;   // "13:30"
  description: string;
}