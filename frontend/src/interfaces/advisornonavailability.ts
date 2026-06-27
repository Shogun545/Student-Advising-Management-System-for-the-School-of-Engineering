export interface CreateSchedulePayload {
    day: string;
    start_time: string;
    end_time: string;
    course_code: string;
    course_name: string;
    room: string;
    type: string;
    term: number;
    academic_year: string; // ✅ [เพิ่ม]
}

export interface ScheduleItem {
    id: number;
    day: string;
    date?: string;
    isRecurring: boolean;
    startTime: string;
    endTime: string;
    courseCode: string;
    courseName: string;
    room: string;
    type: 'lecture' | 'other';
    term: number | string;
    academicYear: string; // ✅ [เพิ่ม]
}

export interface BackendScheduleItem {
    id: number;
    day: string;
    date: string;
    is_recurring: boolean;
    start_time: string;
    end_time: string;
    course_code: string;
    course_name: string;
    room: string;
    type: string;
    term: number;
    academic_year: string; // ✅ [เพิ่ม]
}

export interface AcademicEvent {
    id: number | string;
    title: string;
    type: string;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
}