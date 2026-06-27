import { API_BASE_URL } from '@/src/config/api'; // ตรวจสอบว่า path นี้ถูกต้องตามโปรเจคคุณ

export interface Semester {
  ID: number;
  academic_year: string;
  term: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

// ✅ Helper สำหรับดึง Token
const getToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token') || '';
  }
  return '';
};

// ✅ Helper สำหรับสร้าง Headers
const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`,
});

// 1. ดึงข้อมูลทั้งหมด
export const getSemestersApi = async (): Promise<Semester[]> => {
  // 🔹 เติม /api เข้าไปใน URL
  const res = await fetch(`${API_BASE_URL}/api/admin/semesters`, {
    headers: getHeaders(),
  });
  
  if (!res.ok) {
    throw new Error('Failed to fetch semesters');
  }
  
  return res.json();
};

// 2. สร้างภาคการศึกษา
export const createSemesterApi = async (data: any) => {
  const res = await fetch(`${API_BASE_URL}/api/admin/semesters`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'สร้างไม่สำเร็จ');
  }
  return res.json();
};

// 3. อัปเดตข้อมูล
export const updateSemesterApi = async (id: number, data: any) => {
  const res = await fetch(`${API_BASE_URL}/api/admin/semesters/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'แก้ไขไม่สำเร็จ');
  }
  return res.json();
};

// 4. ลบข้อมูล
export const deleteSemesterApi = async (id: number) => {
  const res = await fetch(`${API_BASE_URL}/api/admin/semesters/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });

  if (!res.ok) {
    throw new Error('ลบไม่สำเร็จ');
  }
  return true;
};

// 5. ตั้งค่าเป็นเทอมปัจจุบัน (PATCH)
export const setCurrentSemesterApi = async (id: number) => {
  const res = await fetch(`${API_BASE_URL}/api/admin/semesters/${id}/set-current`, {
    method: 'PATCH',
    headers: getHeaders(),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'ตั้งค่าไม่สำเร็จ');
  }
  return res.json();
};