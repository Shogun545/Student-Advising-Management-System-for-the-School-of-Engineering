import { API_BASE_URL } from '@/src/config/api'; 
import { BackendScheduleItem, CreateSchedulePayload, ScheduleItem } from '@/src/interfaces/advisornonavailability';
import dayjs from 'dayjs';

const getToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token') || '';
  }
  return '';
};

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`,
});

export const getSchedulesApi = async (): Promise<ScheduleItem[]> => {
  const res = await fetch(`${API_BASE_URL}/api/advisor/me/schedule`, {
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch schedules');
  
  const data: BackendScheduleItem[] = await res.json();
  
  return (data || []).map((item) => ({
    id: item.id,
    day: item.day,
    date: item.date,
    isRecurring: item.is_recurring,
    startTime: (item.start_time || '').substring(0, 5),
    endTime: (item.end_time || '').substring(0, 5),
    courseCode: item.course_code,
    courseName: item.course_name,
    room: item.room || '',
    type: (item.type || 'other') as any,
    term: (item.term || 1).toString(),
    academicYear: item.academic_year || "", // ✅ [เพิ่ม] Map ข้อมูลปีการศึกษา
  }));
};

export const getHolidaysApi = async (year: number) => {
  const res = await fetch(`${API_BASE_URL}/api/holidays?year=${year}`, {
    headers: getHeaders(),
  });
  if (!res.ok) return [];
  return res.json();
};

export const createScheduleApi = async (payload: CreateSchedulePayload) => {
  const res = await fetch(`${API_BASE_URL}/api/advisor/me/schedule`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'สร้างไม่สำเร็จ');
  }
  return res.json();
};

export const updateScheduleApi = async (id: number, payload: CreateSchedulePayload) => {
  const res = await fetch(`${API_BASE_URL}/api/advisor/me/schedule/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'แก้ไขไม่สำเร็จ');
  }
  return res.json();
};

export const deleteScheduleApi = async (id: number) => {
  const res = await fetch(`${API_BASE_URL}/api/advisor/me/schedule/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!res.ok) throw new Error('ลบไม่สำเร็จ');
  return true;
};

// ✅ [แก้ไข] ฟังก์ชัน Copy รับปีการศึกษาเพิ่ม
export const copyScheduleApi = async (fromTerm: number, fromYear: string, toTerm: number, toYear: string) => {
  const res = await fetch(`${API_BASE_URL}/api/advisor/me/schedule/copy`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ 
        from_term: fromTerm, 
        from_academic_year: fromYear,
        to_term: toTerm,
        to_academic_year: toYear
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'คัดลอกไม่สำเร็จ');
  }
  return res.json();
};

// ============================================================================
// ✅ Helper สำหรับเช็ควันหยุด
// ============================================================================

export const isDateHoliday = (currentDateStr: string, holidays: any[]): boolean => {
  if (!holidays || holidays.length === 0) return false;
  const cur = dayjs(currentDateStr, 'YYYY-MM-DD', true);
  if (!cur.isValid()) return false;

  return holidays.some((h: any) => {
    const sd = h.start_date || h.StartDate || h.startDate || h.date || h.Date;
    const ed = h.end_date || h.EndDate || h.endDate || h.date || h.Date;

    if (sd && ed) {
      const s = dayjs(sd, 'YYYY-MM-DD', true);
      const e = dayjs(ed, 'YYYY-MM-DD', true);
      if (s.isValid() && e.isValid()) {
        return !cur.isBefore(s) && !cur.isAfter(e);
      }
    }

    if (sd) return sd.startsWith(currentDateStr);
    return false;
  });
};

export const shouldShowClassEvent = (dateStr: string, holidays: any[]): boolean => {
  if (isDateHoliday(dateStr, holidays)) {
    return false;
  }
  return true;
};

export const isDateFullyHoliday = (currentDateStr: string, holidays: any[]): boolean => {
  if (!holidays || holidays.length === 0) return false;
  const cur = dayjs(currentDateStr, 'YYYY-MM-DD', true);
  if (!cur.isValid()) return false;

  return holidays.some((h: any) => {
    const sd = h.start_date || h.StartDate || h.startDate || h.date || h.Date;
    const ed = h.end_date || h.EndDate || h.endDate || h.date || h.Date;
    const st = (h.start_time || h.StartTime || h.startTime || '').trim();
    const et = (h.end_time || h.EndTime || h.endTime || '').trim();

    if (!sd || !ed) return false;

    const s = dayjs(sd, 'YYYY-MM-DD', true);
    const e = dayjs(ed, 'YYYY-MM-DD', true);
    if (!s.isValid() || !e.isValid()) return false;

    if (cur.isBefore(s) || cur.isAfter(e)) return false;

    const allDay1 = (st === '' && et === '');
    const allDay2 = (st === '00:00' || st === '0:00') && (et === '23:59' || et === '24:00');
    return allDay1 || allDay2;
  });
};