"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  getMyAppointments,
  cancelAppointment,
} from "@/src/services/http/appointmentservice";
import type { AppointmentItem } from "@/src/interfaces/appointment";
import {
  CalendarDays,
  Clock,
  User,
  ChevronRight,
  XCircle,
  CheckCircle2,
  Timer,
  ClipboardCheck,
  Plus,
  ArrowRightLeft,
  Paperclip,
} from "lucide-react";
import Link from "next/link";
import { App } from "antd";
import { message } from "antd";

// กำหนดสถานะตามระบบ Backend (Go)
const STATUS_ID = {
  PENDING: 1,    // รอการยืนยัน
  APPROVED: 2,   // อนุมัติแล้ว
  RESCHEDULE: 3, // อาจารย์ขอให้เสนอเวลาใหม่
  CANCELED: 4,   // ยกเลิก
  COMPLETED: 5,  // เสร็จสิ้น
};

export default function MyAppointmentsPage() {
  const router = useRouter();

  
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ทั้งหมด");
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, []);
  
  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const data = await getMyAppointments();
      setAppointments(data || []);
    } catch (err) {
      console.error("ไม่สามารถดึงข้อมูลได้:", err);
    } finally {
      setLoading(false);
    }
  };

  // คำนวณ Stats สำหรับ Card ด้านบน
  const stats = useMemo(() => {
    const data = appointments ?? [];
    return {
      approved: data.filter((a) => a.appointment_status_id === STATUS_ID.APPROVED).length,
      pending: data.filter((a) => a.appointment_status_id === STATUS_ID.PENDING).length,
      completed: data.filter((a) => a.appointment_status_id === STATUS_ID.COMPLETED).length,
      reschedule: data.filter((a) => a.appointment_status_id === STATUS_ID.RESCHEDULE).length,
      rejected: data.filter((a) => a.appointment_status_id === STATUS_ID.CANCELED).length,
    };
  }, [appointments]);

  // ตัวกรองรายการตาม Tab ที่เลือก
  const filteredAppointments = useMemo(() => {
    const data = [...appointments];
    if (activeTab === "ทั้งหมด") return data;
    if (activeTab === "รอการยืนยัน") return data.filter((a) => a.appointment_status_id === STATUS_ID.PENDING);
    if (activeTab === "อนุมัติแล้ว") return data.filter((a) => a.appointment_status_id === STATUS_ID.APPROVED);
    if (activeTab === "เสนอเวลาใหม่") return data.filter((a) => a.appointment_status_id === STATUS_ID.RESCHEDULE);
    if (activeTab === "ยกเลิก") return data.filter((a) => a.appointment_status_id === STATUS_ID.CANCELED);
    if (activeTab === "เสร็จสิ้น") return data.filter((a) => a.appointment_status_id === STATUS_ID.COMPLETED);
    return data;
  }, [appointments, activeTab]);

  const handleCancel = async (id: number) => {
    if (confirm("คุณต้องการยกเลิกนัดหมายนี้ใช่หรือไม่?")) {
      try {
        await cancelAppointment(id);
        message.success("ยกเลิกนัดหมายเรียบร้อยแล้ว");
        fetchAppointments();
      } catch (err) {
        message.error("ไม่สามารถยกเลิกได้");
      }
    }
  };

  
  return (
    <div className="bg-transparent px-4 pt-8 pb-[100px] md:px-12 relative animate-in fade-in duration-500 font-kanit">
      <div className="max-w-6xl mx-auto">
        
        {/* Stat Cards Section */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="อนุมัติแล้ว" count={stats.approved} icon={<CheckCircle2 className="text-green-500" />} bgColor="bg-green-50" />
          <StatCard label="รอการยืนยัน" count={stats.pending} icon={<Timer className="text-orange-500" />} bgColor="bg-orange-50" />
          <StatCard label="เสนอเวลาใหม่" count={stats.reschedule} icon={<ArrowRightLeft className="text-slate-500" />} bgColor="bg-slate-50" />
          <StatCard label="เสร็จสิ้น" count={stats.completed} icon={<ClipboardCheck className="text-blue-500" />} bgColor="bg-blue-50" />
        </div>

        {/* Filters & Action */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
          <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100 flex gap-1 w-full md:w-auto overflow-x-auto">
            {["ทั้งหมด", "รอการยืนยัน", "อนุมัติแล้ว", "เสนอเวลาใหม่", "เสร็จสิ้น", "ยกเลิก"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-xl text-sm transition-all duration-300 whitespace-nowrap ${
                  activeTab === tab
                    ? "bg-white text-[#F26522] shadow-sm border border-slate-50 font-medium"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <Link href="/student/booking" className="w-full md:w-auto">
            <button className="w-full md:w-auto bg-[#4F46E5] hover:bg-[#4338CA] text-white px-8 py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 group">
              <Plus size={18} className="group-hover:rotate-90 transition-transform" />
              <span className="font-light">สร้างการนัดหมาย</span>
            </button>
          </Link>
        </div>

        {/* Appointment List Section */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#F26522]"></div></div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-32 bg-white rounded-[32px] border border-dashed border-slate-200">
              <CalendarDays className="mx-auto h-12 w-12 text-slate-200" />
              <p className="mt-4 text-slate-400 font-light">ไม่พบรายการนัดหมายในหมวดหมู่นี้</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredAppointments.map((item) => (
                <div key={item.id} className="group bg-white rounded-3xl p-6 shadow-sm hover:shadow-md transition-all border border-transparent hover:border-orange-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex gap-6 items-center">
                    {/* 🚩 แสดงรูปภาพอาจารย์ในรายการนัดหมาย */}
                    <div className="h-14 w-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-orange-50 group-hover:text-[#F26522] transition-colors overflow-hidden border border-slate-100">
                      {item.advisor_image ? (
                        <img src={item.advisor_image} alt={item.advisor_name} className="h-full w-full object-cover" />
                      ) : (
                        <User size={24} strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-normal px-2 py-0.5 rounded-md bg-slate-100 text-slate-400 uppercase tracking-widest">{item.category}</span>
                        <StatusBadge item={item} />
                      </div>
                      <h3 className="text-lg font-normal text-slate-700 leading-tight">{item.topic}</h3>
                      <p className="text-slate-400 text-sm font-light">กับ {item.advisor_name}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-8 w-full md:w-auto">
                    <div className="flex flex-col gap-1 text-sm font-light text-slate-500">
                      <div className="flex items-center gap-2"><CalendarDays size={14} className="text-[#F26522]" />{new Date(item.date).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })}</div>
                      <div className="flex items-center gap-2"><Clock size={14} className="text-[#F26522]" />{item.time_slot}</div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {Number(item.appointment_status_id) === STATUS_ID.RESCHEDULE && (
                        <button
                          onClick={() => router.push(`/student/booking?advisorId=${item.advisor_id}&rescheduleId=${item.id}`)}
                          // เปลี่ยน bg-blue-500 เป็น bg-slate-500 และ hover:bg-blue-600 เป็น hover:bg-slate-600
                          // เพิ่ม cursor-pointer เพื่อความชัดเจน
                          className="px-4 py-2 bg-slate-500 text-white rounded-xl text-xs flex items-center gap-2 hover:bg-slate-600 transition-all shadow-md animate-pulse cursor-pointer active:scale-95"
                        >
                          <ArrowRightLeft size={14} /> เลือกเวลาใหม่
                        </button>
                      )}
                      {Number(item.appointment_status_id) === STATUS_ID.PENDING && (
                        <button onClick={() => handleCancel(item.id)} className="h-10 w-10 flex items-center justify-center rounded-xl text-red-400 hover:bg-red-50 transition-colors">
                          <XCircle size={20} strokeWidth={1.5} />
                        </button>
                      )}
                      <button onClick={() => { setSelectedAppointment(item); setIsModalOpen(true); }} className="h-12 w-12 flex items-center justify-center rounded-2xl bg-slate-50 text-slate-300 group-hover:bg-[#F26522] group-hover:text-white transition-all shadow-sm border border-slate-100">
                        <ChevronRight size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 🚩 Modal Detail Section - SCROLLABLE & WITH IMAGE */}
      {isModalOpen && selectedAppointment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
          <div className="bg-white w-full max-w-lg rounded-[32px] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Header - Fixed */}
            <div className="bg-slate-50 p-8 flex justify-between items-start border-b border-slate-100 shrink-0">
              <div className="flex flex-col items-center justify-center space-y-2 mt-2 w-full text-center">
                <span className="text-[10px] font-semibold text-[#F26522] uppercase tracking-[0.1em] bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
                  {selectedAppointment.category}
                </span>
                <h2 className="text-xl font-medium text-slate-800 tracking-tight">รายละเอียดการนัดหมาย</h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-red-500 transition-colors"><XCircle size={28} /></button>
            </div>

            {/* Content Area - Scrollable */}
            <div className="overflow-y-auto p-8 space-y-8">
              
              {/* Advisor Info with Image */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50/50 border border-slate-100">
                <div className="h-14 w-14 rounded-xl bg-white flex items-center justify-center text-[#F26522]  shrink-0 overflow-hidden border border-slate-100">
                  {selectedAppointment.advisor_image ? (
                    <img src={selectedAppointment.advisor_image} alt={selectedAppointment.advisor_name} className="h-full w-full object-cover" />
                  ) : (
                    <User size={28} />
                  )}
                </div>
                <div>
                  <p className="text-[12px] text-slate-400 font-normal uppercase tracking-wider">อาจารย์ที่ปรึกษา</p>
                  <p className="text-slate-700 font-normal text-lg leading-tight">{selectedAppointment.advisor_name}</p>
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-slate-100 bg-white ">
                  <p className="text-[12px] text-slate-400 uppercase tracking-wider font-medium">วันที่นัดหมาย</p>
                  <div className="flex items-center gap-2 text-slate-700 mt-1"><CalendarDays size={16} className="text-[#F26522]" /><span className="text-sm">{selectedAppointment.date}</span></div>
                </div>
                <div className="p-4 rounded-2xl border border-slate-100 bg-white ">
                  <p className="text-[12px] text-slate-400 uppercase tracking-wider font-medium">เวลา</p>
                  <div className="flex items-center gap-2 text-slate-700 mt-1"><Clock size={16} className="text-[#F26522]" /><span className="text-sm">{selectedAppointment.time_slot} น.</span></div>
                </div>
              </div>

              {/* Topic & Description */}
              <div className="space-y-3">
                <div>
                  <p className="text-[12px] text-slate-400 uppercase mb-1 tracking-wider font-medium">หัวข้อการปรึกษา</p>
                  <p className="text-slate-700 text-sm font-medium leading-snug">{selectedAppointment.topic}</p>
                </div>
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 text-slate-600 font-light text-sm italic leading-relaxed ">
                  "{selectedAppointment.description || "— ไม่มีการระบุข้อมูลเพิ่มเติม —"}"
                </div>
              </div>

              {/* Attachments Section */}
              {selectedAppointment.attachment_urls && selectedAppointment.attachment_urls.length > 0 && (
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <p className="text-[12px] text-slate-400 uppercase font-medium tracking-wider flex items-center gap-2">
                      <Paperclip size={14} className="text-[#F26522]" /> เอกสารแนบประกอบ
                    </p>
                    <span className="text-[12px] bg-[#F26522]/10 text-[#F26522] px-2.5 py-0.5 rounded-full font-medium">
                      {selectedAppointment.attachment_urls.length} ไฟล์
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {selectedAppointment.attachment_urls.map((url, index) => {
                      const isPdf = url.toLowerCase().endsWith('.pdf');
                      return (
                        <a key={index} href={url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between p-4 bg-white border border-slate-100 rounded-[22px] hover:border-[#F26522]/30 hover:bg-orange-50/30 transition-all duration-300">
                          <div className="flex items-center gap-4">
                            <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${isPdf ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
                              {isPdf ? <ClipboardCheck size={22} /> : <User size={22} />}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[14px] font-medium text-slate-700 group-hover:text-[#F26522]">{isPdf ? 'เอกสาร PDF' : 'รูปภาพประกอบ'} ชุดที่ {index + 1}</span>
                              <span className="text-[11px] text-slate-400 font-light ">คลิกเพื่อเปิดดูไฟล์ในหน้าต่างใหม่</span>
                            </div>
                          </div>
                          <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-[#F26522] group-hover:text-white transition-all"><ChevronRight size={16} /></div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer - Fixed */}
            <div className="p-8 border-t border-slate-100 bg-white shrink-0">
              {Number(selectedAppointment.appointment_status_id) === STATUS_ID.RESCHEDULE ? (
                <button
                  onClick={() => router.push(`/student/booking?advisorId=${selectedAppointment.advisor_id}&rescheduleId=${selectedAppointment.id}`)}
                  // เปลี่ยนจาก bg-blue-500 เป็น bg-slate-500 และเพิ่ม cursor-pointer
                  className="w-full py-4 bg-slate-500 text-white rounded-2xl font-medium hover:bg-slate-600 shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                  <ArrowRightLeft size={18} /> เลือกเวลาใหม่เดี๋ยวนี้
                </button>
              ) : (
                <button onClick={() => setIsModalOpen(false)} className="w-full py-4 bg-[#F26522] text-white rounded-2xl font-medium hover:bg-[#d35400] shadow-lg transition-all active:scale-95">
                  ปิดหน้าต่างนี้
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Helper Components ---
function StatCard({ label, count, icon, bgColor }: any) {
  return (
    <div className="bg-white p-6 rounded-[32px] border border-slate-200 flex flex-col items-center justify-center space-y-3 shadow-sm transition-transform hover:scale-[1.02]">
      <div className={`h-12 w-12 rounded-full ${bgColor} flex items-center justify-center mb-1`}>{icon}</div>
      <span className="text-3xl font-medium text-slate-800">{count}</span>
      <span className="text-[11px] font-medium text-slate-400 tracking-widest uppercase tracking-tighter">{label}</span>
    </div>
  );
}

function StatusBadge({ item }: { item: AppointmentItem }) {
  const getStyle = () => {
    switch (Number(item.appointment_status_id)) {
      case STATUS_ID.APPROVED: return "bg-green-50 text-green-600 border-green-100";
      case STATUS_ID.PENDING: return "bg-orange-50 text-orange-600 border-orange-100";
      case STATUS_ID.RESCHEDULE: return "bg-slate-100 text-slate-600 border-slate-200";
      case STATUS_ID.CANCELED: return "bg-red-50 text-red-600 border-red-100";
      case STATUS_ID.COMPLETED: return "bg-blue-50 text-blue-600 border-blue-100";
      default: return "bg-slate-50 text-slate-400 border-slate-100";
    }
  };
  const getLabel = () => {
    if (Number(item.appointment_status_id) === STATUS_ID.RESCHEDULE) return "เสนอเวลาใหม่";
    return item.status || "Unknown";
  };
  return <span className={`text-[10px] font-medium px-3 py-1 rounded-full border uppercase tracking-wider ${getStyle()}`}>{getLabel()}</span>;
}