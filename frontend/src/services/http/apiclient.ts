import axios from "axios";
import { API_BASE_URL } from "@/src/config/api";

//const BASE_URL = "http://localhost:8080"
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ใส่ token ให้ทุก request อัตโนมัติ
apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    // ถ้า request สำเร็จ (Status 2xx) ให้ส่งข้อมูลกลับไปปกติ
    return response;
  },
  (error) => {
    // ตรวจสอบว่า Backend ตอบกลับมาเป็น 401 Unauthorized หรือไม่
    // ปกติจะเกิดขึ้นเมื่อ JWT Token หมดอายุ
    if (error.response && error.response.status === 401) {
      
      // ลบ Token ที่หมดอายุออกจากเครื่อง
      localStorage.removeItem("token");
      
      // ลบข้อมูล user (ถ้ามีเก็บไว้)
      localStorage.removeItem("user");

      // เด้งผู้ใช้งานกลับไปที่หน้า Login ทันที
      window.location.href = "/login";
    }
        return Promise.reject(error);
  }
);

export default apiClient;