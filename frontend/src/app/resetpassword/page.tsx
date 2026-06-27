"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Navbar } from "../../components/Navbar/page"; // ตรวจสอบ path ให้ตรงกับโปรเจกต์คุณ
import { GlassButton } from "../../components/Button/GlassButton";
import { Lock, CheckCircle2 } from "lucide-react";
import { message } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { resetPassword } from "@/src/services/http/auth"; // นำเข้า service ที่คุณเขียนไว้

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  async function handleSubmit(e?: FormEvent<HTMLFormElement>) {
    if (e) e.preventDefault();

    if (!newPassword || !confirmPassword) {
      messageApi.error("กรุณากรอกรหัสผ่านให้ครบถ้วน");
      return;
    }

    if (newPassword !== confirmPassword) {
      messageApi.error("รหัสผ่านไม่ตรงกัน");
      return;
    }

    if (newPassword.length < 8) {
      messageApi.error("รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร");
      return;
    }

    if (!token) {
      messageApi.error(
        "ไม่พบ Token สำหรับการรีเซ็ต กรุณาตรวจสอบลิงก์ในอีเมลอีกครั้ง"
      );
      return;
    }

    setLoading(true);

    try {
      // เรียกใช้ API ที่คุณเตรียมไว้
      await resetPassword(token, newPassword);
      messageApi.success("เปลี่ยนรหัสผ่านสำเร็จ! กำลังพากลับไปหน้า Login");

      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.error || "ลิงก์หมดอายุหรือผิดพลาด";
      messageApi.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {contextHolder}

      <div className="min-h-screen bg-white flex flex-col overflow-hidden">
        <Navbar />

        <div className="relative w-full flex-1">
          <Image
            src="/backgroundlogin.svg"
            alt="Background"
            fill
            priority
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/20" />

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4 py-8">
            {/* HEADER */}
            <div className="text-center mb-6">
              <h1 className="text-[44px] sm:text-[56px] md:text-[88px] font-semibold tracking-tight text-white drop-shadow-2xl">
                <span className="bg-gradient-to-r from-[#F26522] to-[#CFD1D7] bg-clip-text text-transparent">
                  RESET
                </span>{" "}
                PASSWORD
              </h1>
              <p className="-mt-2 text-[#F5F5F5] drop-shadow text-sm sm:text-base">
                Create a new secure password for your account.
              </p>
            </div>

            {/* RESET CARD */}
            <div
              className="
                glass-surface glass-surface--fallback
                w-full max-w-[450px]
                rounded-[28px] sm:rounded-[36px] md:rounded-[40px]
                px-6 py-8 sm:px-8 sm:py-10 md:p-12
                bg-white/40
                backdrop-blur-2xl
                border border-white/40
                shadow-[0_18px_45px_rgba(0,0,0,0.25)]
              "
            >
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <h2 className="text-2xl font-medium text-white text-center">
                  NEW PASSWORD
                </h2>

                <div className="space-y-4 mt-2">
                  {/* NEW PASSWORD INPUT */}
                  <div className="glass-surface flex items-center gap-3 px-5 py-3 rounded-full bg-white/30 backdrop-blur-2xl border-[0.3px] border-white/40 shadow-[0_10px_25px_rgba(0,0,0,0.15)] focus-within:ring-2 focus-within:ring-[#F26522]/40">
                    <Lock className="text-gray-400" size={20} />
                    <input
                      type="password"
                      placeholder="New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
                    />
                  </div>

                  {/* CONFIRM PASSWORD INPUT */}
                  <div className="glass-surface flex items-center gap-3 px-5 py-3 rounded-full bg-white/30 backdrop-blur-2xl border-[0.3px] border-white/40 shadow-[0_10px_25px_rgba(0,0,0,0.15)] focus-within:ring-2 focus-within:ring-[#F26522]/40">
                    <CheckCircle2 className="text-gray-400" size={20} />
                    <input
                      type="password"
                      placeholder="Confirm New Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
                    />
                  </div>
                </div>

                {/* SUBMIT BUTTON */}
                <GlassButton
                  type="submit"
                  disabled={loading}
                  className="
                    mt-4 w-full sm:w-[200px] mx-auto
                    rounded-full px-10 py-3
                    text-base font-medium !text-white
                    hover:bg-white/30 transition-all
                    cursor-pointer
                  "
                >
                  {loading ? "กำลังบันทึก..." : "อัปเดตรหัสผ่าน"}{" "}
                </GlassButton>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
