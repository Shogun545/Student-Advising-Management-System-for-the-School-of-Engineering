"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Navbar } from "../../components/Navbar/page";
import { GlassButton } from "../../components/Button/GlassButton";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/src/contexts/AuthContext";
import { message } from "antd";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [sutId, setSutId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [messageApi, contextHolder] = message.useMessage();

  async function handleSubmit(e?: FormEvent<HTMLFormElement>) {
    if (e) e.preventDefault();

    if (!sutId.trim() || !password) {
      messageApi.error("กรุณากรอกข้อมูลให้ครบทุกช่อง");
      return;
    }

    const sutIdRegex = /^[TBA][0-9]{7}$/;
    if (!sutIdRegex.test(sutId)) {
      messageApi.error("username ต้องมี 8 ตัว และขึ้นต้นด้วย T, B หรือ A");
      return;
    }

    setLoading(true);

    try {
      const loggedInUser = await login({ sut_id: sutId, password });
      // ดึงค่า Role และแปลงเป็นตัวพิมพ์เล็กเพื่อให้ตรงกับเงื่อนไขในหน้า HomePage
      const role = (loggedInUser?.role || "Student").toLowerCase();
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("userRole", role);
      if (role === "admin") router.push("/admin/manageuser");
      else if (role === "advisor") router.push("/advisor/appointments");
      else router.push("/student/booking");
    } catch (err: any) {
      const backendError = err.response?.data?.error;
      if (err?.response?.status === 401) {
        messageApi.error(backendError || "รหัสผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
      } else {
        messageApi.error(backendError || "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
      }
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
                  ENGI
                </span>{" "}
                ADVISORY
              </h1>

              <p className="-mt-2 sm:-mt-4 text-sm sm:text-base md:text-xl text-[#F5F5F5] drop-shadow max-w-2xl mx-auto leading-relaxed">
                Empowering students and advisors through smart connection.
                Guiding every step toward academic success.
              </p>
            </div>

            {/* LOGIN CARD */}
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
              <form
                noValidate
                onSubmit={handleSubmit}
                className="glass-surface__content flex flex-col gap-6"
              >
                <h2 className="text-2xl sm:text-3xl font-medium text-white text-center">
                  เข้าสู่ระบบ
                </h2>

                {/* INPUTS */}
                <div className="space-y-4 mt-6">
                  {/* USERNAME */}
                  <div
                    className="
                      glass-surface glass-surface--fallback
                      flex items-center gap-3
                      px-4 py-2.5 sm:px-5 sm:py-3
                      rounded-full
                      bg-white/30
                      backdrop-blur-2xl
                      border-[0.3px] border-white/40
                      shadow-[0_10px_25px_rgba(0,0,0,0.15)]
                      focus-within:border-[#F26522]
                      focus-within:ring-2
                      focus-within:ring-[#F26522]/40
                    "
                  >
                    <User className="text-gray-400" />
                    <input
                      value={sutId}
                      onChange={(e) => setSutId(e.target.value)}
                      name="sut_id"
                      type="text"
                      placeholder="Username"
                      data-testid="sut-id-input"
                      className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400 text-sm sm:text-base"
                    />
                  </div>

                  {/* PASSWORD */}
                  <div
                    className="
                      glass-surface glass-surface--fallback
                      flex items-center gap-3
                      px-4 py-2.5 sm:px-5 sm:py-3
                      rounded-full
                      bg-white/30
                      backdrop-blur-2xl
                      border-[0.3px] border-white/40
                      shadow-[0_10px_25px_rgba(0,0,0,0.15)]
                      focus-within:border-[#F26522]
                      focus-within:ring-2
                      focus-within:ring-[#F26522]/40
                    "
                  >
                    <Lock className="text-gray-400" />
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    name="password"
                    type={showPassword ? "text" : "password"} 
                    placeholder="Password"
                    data-testid="password-input"
                    className="w-full bg-transparent outline-none text-gray-700 placeholder-gray-400 text-sm sm:text-base"
                  />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-gray-400 hover:text-[#F26522] transition-colors focus:outline-none"
                    >
                      {showPassword ? (
                        <EyeOff size={20} strokeWidth={2} />
                      ) : (
                        <Eye size={20} strokeWidth={2} />
                      )}
                    </button>
                  </div>

                  {/* FORGOT */}
                  <div className="flex justify-end text-xs sm:text-sm text-gray-600 px-2">
                    <button
                      type="button"
                      onClick={() => router.push("/forgotpassword")}
                      className="hover:text-[#F26522] hover:underline underline-offset-2 transition-colors cursor-pointer"
                    >
                      ลืมรหัสผ่าน?
                    </button>
                  </div>
                </div>

                {/* LOGIN BUTTON */}
                <GlassButton
                  type="submit"
                  data-testid="login-btn"
                  disabled={loading}
                  className="
                      mt-2
                      w-full sm:w-[150px]
                      mx-auto
                      rounded-full
                      px-6 py-3
                      text-base font-medium
                       !text-white
                       hover:bg-white/30
                      cursor-pointer
                      "
                >
                  {loading ? "กำลังโหลด..." : "เข้าสู่ระบบ"}
                </GlassButton>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}