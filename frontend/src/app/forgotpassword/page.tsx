"use client";

import Image from "next/image";
import { useState } from "react";
import { Navbar } from "../../components/Navbar/page";
import { GlassButton } from "../../components/Button/GlassButton";
import { Mail } from "lucide-react";
import { message } from "antd";
import { forgotPassword } from "@/src/services/http/auth"; 

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return messageApi.error("กรุณากรอกอีเมล");

    setLoading(true);
    try {
      // ส่งอีเมลไปยัง Backend เพื่อขอ Token
      await forgotPassword(email);
      messageApi.success("ระบบได้ส่งลิงก์รีเซ็ตไปยังอีเมลของคุณแล้ว (หากมีอีเมลนี้ในระบบ)");
    } catch (err) {
      messageApi.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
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
          <Image src="/backgroundlogin.svg" alt="Background" fill className="object-cover" />
          <div className="absolute inset-0 bg-black/20" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
            
            <div className="text-center mb-6">
              <h1 className="text-[44px] sm:text-[56px] font-semibold text-white drop-shadow-2xl">
                <span className="bg-gradient-to-r from-[#F26522] to-[#CFD1D7] bg-clip-text text-transparent">FORGOT</span> PASSWORD
              </h1>
            </div>

            <div className="glass-surface w-full max-w-[450px] rounded-[40px] p-10 bg-white/40 backdrop-blur-2xl border border-white/40 shadow-2xl">
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <p className="text-white text-center text-sm sm:text-base">
                  กรุณากรอกอีเมลที่ลงทะเบียนไว้ เพื่อรับลิงก์สำหรับรีเซ็ตรหัสผ่าน
                </p>
                <div className="glass-surface flex items-center gap-3 px-5 py-3 rounded-full bg-white/30 border border-white/40">
                  <Mail className="text-gray-400" size={20} />
                  <input
                    type="email"
                    placeholder="example@sut.ac.th"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400"
                  />
                </div>
                <GlassButton type="submit" disabled={loading} className="mt-2 w-full sm:w-[150px] mx-auto rounded-full py-3 !text-white font-medium cursor-pointer hover:bg-white/30">
                  {loading ? "กำลังส่ง..." : "ส่งลิงก์รีเซ็ต"}
                </GlassButton>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}