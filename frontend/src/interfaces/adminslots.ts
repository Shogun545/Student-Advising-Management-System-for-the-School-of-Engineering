export interface TimeSlotEntry {
  id: number;
  start_time: string; // "09:00"
  end_time: string;   // "09:30"
  start_minute: number;
  end_minute: number;
}

export interface CreateTimeSlotRequest {
  start_time: string;
  end_time: string;
}

export interface AutoGenerateRequest {
  start_work: string;   // "08:30"
  end_work: string;     // "16:30"
  interval_mins: number; // 30, 60, 90
}

export interface StandardSlotResponse {
  message: string;
}