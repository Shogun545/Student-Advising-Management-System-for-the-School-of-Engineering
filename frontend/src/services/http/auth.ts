import { apiClient } from "./apiclient";
import type { LoginInterface } from "../../interfaces/user";

export const loginApi = async (credentials: LoginInterface) => {
  const res = await apiClient.post("/api/auth/login", credentials);
  return res.data; // axios แปลง JSON ให้แล้ว
};

// ส่งอีเมลขอรีเซ็ต
export const forgotPassword = async (email: string) => {
  return await apiClient.post("/api/auth/forgot-password", { email });
};

// ยืนยันเปลี่ยนรหัสผ่านใหม่
export const resetPassword = async (token: string, newPassword: string) => {
  return await apiClient.post("/api/auth/reset-password", { token, newPassword });
};
