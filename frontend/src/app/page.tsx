"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation"; // นำเข้า useRouter
import { Navbar } from "../components/Navbar/page";
import { GlassButton } from "../components/Button/GlassButton";
import {
  CalendarCheck,
  Users,
  Clock,
  LayoutDashboard,
  Bell,
} from "lucide-react";

// --- ส่วนประกอบ Swiper สำหรับ Slider ---
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/pagination";

export default function HomePage() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  const bannerImages = [
    "/backgroundhomepage.jpg",
    "/backgroundhompage2.jpg",
    "/backgroundlogin.svg",
  ];

  // ฟังก์ชันเช็คการ Login ก่อนไปหน้าเป้าหมาย
  const handleMenuClick = (e: React.MouseEvent, targetLink: string) => {
    if (!isLoggedIn) {
      e.preventDefault(); // ป้องกันการเปลี่ยนหน้า
      router.push("/login"); // ส่งไปหน้า Login
    }
  };

  useEffect(() => {
    const authStatus = localStorage.getItem("isLoggedIn");
    const savedRole = localStorage.getItem("userRole");

    if (authStatus === "true" && savedRole) {
      setIsLoggedIn(true);
      setUserRole(savedRole.toLowerCase());
    }
  }, []);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#333]">
      <Navbar />

      {/* --- SECTION 1: HERO SLIDER --- */}
      <section className="relative h-[85vh] w-full overflow-hidden">
        <Swiper
          modules={[Autoplay, EffectFade, Pagination]}
          effect={"fade"}
          speed={1000}
          autoplay={{ delay: 5000, disableOnInteraction: false }}
          pagination={{ clickable: true, dynamicBullets: true }}
          className="h-full w-full"
        >
          {bannerImages.map((src, index) => (
            <SwiperSlide key={index} className="relative h-full w-full">
              <Image
                src={src}
                alt={`SUT Banner ${index + 1}`}
                fill
                className="object-cover scale-105"
                priority={index === 0}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/40" />
            </SwiperSlide>
          ))}
        </Swiper>

        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
          <div className="pointer-events-auto">
            <h1 className="text-[100px] font-medium tracking-tight text-white drop-shadow-2xl">
              <span className="bg-gradient-to-r from-[#F26522] to-[#CFD1D7] bg-clip-text text-transparent">
                ENGI
              </span>{" "}
              ADVISORY
            </h1>
            <p className="mt-4 text-xl md:text-2xl text-white font-light max-w-2xl drop-shadow-md">
              "Smart connection between students and advisors"
              <br />
              <span className="text-sm md:text-lg opacity-90 mt-2 block italic">
                ระบบนัดหมายอาจารย์ที่ปรึกษา สำนักวิชาวิศวกรรมศาสตร์ มทส.
              </span>
            </p>

            <div className="mt-8 flex justify-center">
              <Link
                href={
                  !isLoggedIn
                    ? "/login"
                    : userRole === "student"
                    ? "/student/booking"
                    : userRole === "advisor"
                    ? "/advisor/advisornonavailability" 
                    : userRole === "admin"
                    ? "/admin/manageuser" 
                    : `/${userRole}/booking`
                }
              >
                <GlassButton className="rounded-full px-12 py-4 text-lg font-medium text-white hover:bg-[#F26522] transition-all duration-300 shadow-xl border border-white/30">
                  {!isLoggedIn ? "เริ่มต้นใช้งาน" : 
                  userRole === "student" ? "จองเวลานัดหมาย" :
                  userRole === "advisor" ? "ดูคำขอนัดหมาย" :
                  userRole === "admin" ? "จัดการระบบ" : "Go to Dashboard"}
                </GlassButton>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --- SECTION 2: STATS BAR  --- */}
      <section className="py-12 bg-[#F8F9FA] border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div className="flex flex-col items-center">
              <span className="text-5xl font-light text-[#F26522]">100%</span>
              <div className="w-8 h-[2px] bg-gray-300 my-3"></div>
              <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-bold">
                Online Booking
              </p>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-light text-[#F26522]">24/7</span>
              <div className="w-8 h-[2px] bg-gray-300 my-3"></div>
              <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-bold">
                Accessibility
              </p>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-light text-[#F26522]">500+</span>
              <div className="w-8 h-[2px] bg-gray-300 my-3"></div>
              <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-bold">
                Active Advisors
              </p>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-light text-[#F26522]">Fast</span>
              <div className="w-8 h-[2px] bg-gray-300 my-3"></div>
              <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-bold">
                Response Rate
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- SECTION 3: QUICK MENU  --- */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-wrap justify-center gap-60">
            {/* เมนูสำหรับ นักศึกษา (หรือยังไม่ได้ Login) */}
            {(!isLoggedIn || userRole === "student") && (
              <>
                <QuickMenuCard
                  icon={<CalendarCheck size={32} />}
                  title="Booking"
                  desc="นัดหมายวันเวลาเข้าพบอาจารย์"
                  link="/student/booking"
                  onClick={(e) => handleMenuClick(e, "/student/booking")}
                />
                <QuickMenuCard
                  icon={<Clock size={32} />}
                  title="History"
                  desc="ตรวจสอบประวัติการนัดหมาย"
                  link="/student/myappointments"
                  onClick={(e) => handleMenuClick(e, "/student/myappointments")}
                />
              </>
            )}

            {/* เมนูสำหรับ อาจารย์ (Advisor) */}
            {isLoggedIn && userRole === "advisor" && (
              <>
                <QuickMenuCard
                  icon={<LayoutDashboard size={32} />}
                  title="Schedule"
                  desc="จัดการตารางเวลาว่าง"
                  link="/advisor/advisornonavailability"
                />
                <QuickMenuCard
                  icon={<Bell size={32} />}
                  title="Requests"
                  desc="คำขอนัดหมายจากนักศึกษา"
                  link="/advisor/appointments"
                />
                <QuickMenuCard
                  icon={<Users size={32} />}
                  title="Students"
                  desc="รายชื่อนักศึกษาในปกครอง"
                  link="/advisor/mystudents"
                />
              </>
            )}
          </div>
        </div>
      </section>

      {/* --- SECTION 4: ABOUT --- */}
      <section className="bg-[#1a1a1a] py-20 overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center text-white">
          <div className="z-10 text-left">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-[2px] bg-[#F26522]"></div>
              <h2 className="text-3xl font-bold uppercase tracking-widest leading-none">
                About Our System
              </h2>
            </div>
            <p className="text-gray-400 text-lg leading-relaxed mb-8 font-light">
              Driven by the vision to enhance student-advisor relationships,
              <span className="text-[#F26522] font-semibold italic">
                {" "}
                ENGIAdvisory
              </span>{" "}
              has been developed to streamline the communication process between
              students and the Institute of Engineering.
            </p>
            <p className="text-gray-500 text-sm italic font-light">
              "เพราะการเริ่มต้นที่ดี คือการมีที่ปรึกษาที่เข้าใจ"
            </p>
          </div>
          <div className="relative h-[300px] rounded-lg overflow-hidden grayscale hover:grayscale-0 transition-all duration-700 border border-white/10 shadow-2xl">
            <Image
              src="/advisorandstudent.jpg"
              alt="Advisory Session"
              fill
              className="object-cover opacity-80"
            />
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-[#111] text-white py-16 border-t border-white/5 font-sans">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-12 text-left">
          <div>
            <h4 className="font-bold mb-4 border-b border-[#F26522] pb-2 inline-block w-fit text-sm tracking-widest uppercase">
              Contact Us
            </h4>
            <p className="text-gray-400 text-xs mb-2 font-light">
              Email: sutadvisory@gmail.com
            </p>
            <p className="text-gray-400 text-xs font-light">
              Phone: +66 96 798 5115
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 mt-16 pt-8 border-t border-white/5 text-center text-[10px] text-gray-600 uppercase tracking-widest">
          © 2025 ENGI Advisory | Institute of Engineering, Suranaree University
          of Technology
        </div>
      </footer>
    </div>
  );
}

function QuickMenuCard({
  icon,
  title,
  desc,
  link,
  onClick,
}: {
  icon: any;
  title: string;
  desc: string;
  link: string;
  onClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <Link
      href={link}
      onClick={onClick}
      className="group flex flex-col items-center text-center cursor-pointer"
    >
      <div className="w-16 h-16 bg-[#F26522]/10 rounded-full flex items-center justify-center text-[#F26522] group-hover:bg-[#F26522] group-hover:text-white transition-all duration-300 mb-4 shadow-sm">
        {icon}
      </div>
      <h3 className="font-bold text-lg uppercase tracking-tight group-hover:text-[#F26522] transition-colors">
        {title}
      </h3>
      <p className="text-xs text-gray-500 mt-2 font-light">{desc}</p>
    </Link>
  );
}
