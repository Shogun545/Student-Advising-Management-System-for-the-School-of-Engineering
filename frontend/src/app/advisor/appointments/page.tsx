"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import * as AdvisorApi from "@/src/services/http/advisorappointmentservice";
import { AdvisorAppointmentItem } from "@/src/interfaces/advisorappointment";
import {
  CalendarDays,
  Clock,
  User,
  ChevronRight,
  XCircle,
  CheckCircle2,
  Timer,
  ClipboardCheck,
  Search,
  GraduationCap,
  ArrowRightLeft,
  BookOpen,
  Paperclip,
} from "lucide-react";
import { App } from "antd";

// กำหนดสถานะตามระบบ Backend (Go)
const STATUS_ID = {
  PENDING: 1,
  APPROVED: 2,
  RESCHEDULE: 3,
  REJECTED: 4,
  COMPLETED: 5, // เสร็จสิ้น
};

export default function AdvisorAppointmentsPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const [appointments, setAppointments] = useState<AdvisorAppointmentItem[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ทั้งหมด");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAppointment, setSelectedAppointment] =
    useState<AdvisorAppointmentItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await AdvisorApi.getAdvisorAppointments();

      const mappedData = (data || []).map((item: any) => ({
        ...item,
        appointment_id: Number(item.appointment_id ?? item.id ?? item.ID ?? 0),
        appointment_status_id: Number(
          item.appointment_status_id ??
            item.status_id ??
            item.AppointmentStatusID ??
            1
        ),
      }));

      setAppointments(mappedData || []);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(() => {
    const data = appointments ?? [];
    return {
      approved: data.filter(
        (a) => a.appointment_status_id === STATUS_ID.APPROVED
      ).length,
      pending: data.filter((a) => a.appointment_status_id === STATUS_ID.PENDING)
        .length,
      completed: data.filter(
        (a) => a.appointment_status_id === STATUS_ID.COMPLETED
      ).length,
      reschedule: data.filter(
        (a) => a.appointment_status_id === STATUS_ID.RESCHEDULE
      ).length,
    };
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    let data = [...appointments];
    if (activeTab === "รอการยืนยัน")
      data = data.filter((a) => a.appointment_status_id === STATUS_ID.PENDING);
    else if (activeTab === "อนุมัติแล้ว")
      data = data.filter((a) => a.appointment_status_id === STATUS_ID.APPROVED);
    else if (activeTab === "เสร็จสิ้น")
      data = data.filter(
        (a) => a.appointment_status_id === STATUS_ID.COMPLETED
      );

    if (searchTerm) {
      data = data.filter(
        (a) =>
          a.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          a.sut_id.includes(searchTerm)
      );
    }
    return data;
  }, [appointments, activeTab, searchTerm]);

  const handleApprove = async (id: number) => {
    try {
      await AdvisorApi.approveAppointment(id);
      message.success("อนุมัตินัดหมายเรียบร้อยแล้ว");
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error("เกิดข้อผิดพลาดในการอนุมัติ");
    }
  };

  const handleComplete = async (id: number) => {
    try {
      await AdvisorApi.completeAppointment(id); //complete เพิ่มตรงนี้
      message.success("จบการนัดหมายเรียบร้อยแล้ว");
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error("ไม่สามารถจบการนัดหมายได้");
    }
  };

  const handleRequestReschedule = async (id: number) => {
    try {
      await AdvisorApi.requestReschedule(id);
      message.info("ส่งคำขอเสนอเวลาใหม่ไปยังนักศึกษาแล้ว");
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error("ไม่สามารถส่งคำขอได้");
    }
  };

  // ค้นหาฟังก์ชันนี้และแทนที่ด้วยโค้ดด้านล่าง
const handleGoToNote = (id: number) => {
  // นำทางไปหน้า advisorlog พร้อมส่ง ID นัดหมาย
  router.push(`/advisor/advisorlog?appointment_id=${id}`);
};

  return (
    <div className="bg-transparent px-4 pt-8 pb-[100px] md:px-12 relative animate-in fade-in duration-500 font-kanit">
      <div className="max-w-6xl mx-auto">
        {/* Stat Cards Section */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="รอเข้าพบ"
            count={stats.approved}
            icon={<CheckCircle2 className="text-emerald-500" />}
            bgColor="bg-emerald-50"
          />
          <StatCard
            label="รอการยืนยัน"
            count={stats.pending}
            icon={<Timer className="text-orange-500" />}
            bgColor="bg-orange-50"
          />
          <StatCard
            label="เสร็จสิ้น"
            count={stats.completed}
            icon={<ClipboardCheck className="text-blue-500" />}
            bgColor="bg-blue-50"
          />
          <StatCard
            label="เสนอเวลาใหม่"
            count={stats.reschedule}
            icon={<ArrowRightLeft className="text-slate-500" />}
            bgColor="bg-slate-50"
          />
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
          <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100 flex gap-1 w-full md:w-auto overflow-x-auto">
            {["ทั้งหมด", "รอการยืนยัน", "อนุมัติแล้ว", "เสร็จสิ้น"].map(
              (tab) => (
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
              )
            )}
          </div>
          <div className="relative w-full md:w-72">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />
            <input
              type="text"
              placeholder="ค้นหาชื่อ หรือ รหัสนักศึกษา..."
              className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-100 focus:outline-none focus:ring-2 focus:ring-[#F26522]/20 transition-all text-sm font-light shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Appointment List Section */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#F26522]"></div>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-32 bg-white rounded-[32px] border border-dashed border-slate-200">
              <CalendarDays className="mx-auto h-12 w-12 text-slate-200" />
              <p className="mt-4 text-slate-400 font-light">
                ไม่พบรายการนัดหมาย
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredAppointments.map((item) => (
                <div
                  key={item.appointment_id}
                  className="group bg-white rounded-[32px] p-6 shadow-sm hover:shadow-md transition-all border border-transparent hover:border-orange-100 flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex gap-6 items-center">
                    {/* 🚩 แสดงรูปภาพนักศึกษาในรายการ */}
                    <div className="h-14 w-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-orange-50 group-hover:text-[#F26522] transition-colors border border-slate-100 overflow-hidden shrink-0">
                      {item.student_image ? (
                        <img
                          src={item.student_image}
                          alt={item.student_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center">
                          <span className="text-[9px] uppercase font-bold tracking-tighter opacity-60">
                            ID
                          </span>
                          <span className="text-lg font-semibold leading-none">
                            {item.appointment_id}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-400 uppercase tracking-widest">
                          {item.category}
                        </span>
                        <StatusBadge
                          status_id={item.appointment_status_id}
                          status={item.status}
                        />
                      </div>
                      <h3 className="text-lg font-medium text-slate-700 leading-tight">
                        {item.student_name}
                      </h3>
                      <p className="text-slate-400 text-sm font-light flex items-center gap-1">
                        <GraduationCap size={14} /> {item.sut_id} | {item.major}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto">
                    <div className="flex flex-col gap-1 text-sm font-light text-slate-500 mr-4">
                      <div className="flex items-center gap-2">
                        <CalendarDays size={14} className="text-[#F26522]" />
                        {new Date(item.date).toLocaleDateString("th-TH", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-[#F26522]" />
                        {item.time_slot} น.
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {Number(item.appointment_status_id) ===
                        STATUS_ID.COMPLETED && (
                        <button
                          onClick={() => handleGoToNote(item.appointment_id)}
                          className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-medium flex items-center gap-2 hover:bg-emerald-600 transition-all shadow-sm shadow-emerald-100"
                        >
                          <BookOpen size={14} /> บันทึกการคุย
                        </button>
                      )}

                      {/* TODO: เปิดเมื่อมี endpoint complete จริง */}
                      {/* {Number(item.appointment_status_id) === STATUS_ID.APPROVED && (
                  <button ...>จบการนัดหมาย</button>
                        )} */}

                      <button
                        onClick={() => {
                          setSelectedAppointment(item);
                          setIsModalOpen(true);
                        }}
                        className="h-12 w-12 flex items-center justify-center rounded-2xl bg-slate-50 text-slate-300 group-hover:bg-[#F26522] group-hover:text-white transition-all shadow-sm border border-slate-100"
                      >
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

      {/* 🚩 Modal Detail Section */}
      {isModalOpen && selectedAppointment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[32px] overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            <div className="bg-slate-50 p-8 text-center relative border-b border-slate-100 shrink-0">
              <span className="text-[10px] font-semibold text-[#F26522] uppercase tracking-[0.1em] bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
                {selectedAppointment.category}
              </span>
              <h2 className="text-xl font-medium text-slate-800 mt-2">
                รายละเอียดคำขอนัดหมาย
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 text-slate-400 hover:text-red-500 transition-colors"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="overflow-y-auto p-8 space-y-8">
              {/* 🚩 ส่วนข้อมูลนักศึกษา: รูปชื่อ และ สาขาวิชา (บรรทัดล่าง) */}
              <div className="bg-slate-50/80 p-6 rounded-[32px] border border-slate-200">
                <div className="flex items-center gap-5">
                  <div className="h-16 w-16 rounded-2xl bg-white flex items-center justify-center text-slate-400 shrink-0 border border-slate-100 shadow-sm overflow-hidden">
                    {selectedAppointment.student_image ? (
                      <img
                        src={selectedAppointment.student_image}
                        alt={selectedAppointment.student_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User size={32} />
                    )}
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <p className="text-[12px] text-slate-400 font-normal uppercase tracking-wider">
                      นักศึกษา
                    </p>
                    <p className="text-slate-700 font-normal text-lg leading-tight">
                      {selectedAppointment.student_name}
                    </p>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <GraduationCap size={16} className="text-slate-400" />
                      <span className="text-sm font-light">
                        {selectedAppointment.major}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-slate-100 bg-white">
                  <p className="text-[12px] text-slate-400 uppercase font-medium tracking-wider">
                    วันที่นัดหมาย
                  </p>
                  <div className="flex items-center gap-2 text-slate-700 mt-1">
                    <CalendarDays size={16} className="text-[#F26522]" />
                    <span className="text-sm">{selectedAppointment.date}</span>
                  </div>
                </div>
                <div className="p-4 rounded-2xl border border-slate-100 bg-white ">
                  <p className="text-[12px] text-slate-400 uppercase font-medium tracking-wider">
                    เวลา
                  </p>
                  <div className="flex items-center gap-2 text-slate-700 mt-1">
                    <Clock size={16} className="text-[#F26522]" />
                    <span className="text-sm">
                      {selectedAppointment.time_slot} น.
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[12px] text-slate-400 uppercase font-medium tracking-wider">
                  หัวข้อการปรึกษา
                </p>
                <p className="text-slate-700 text-sm font-medium leading-snug">
                  {selectedAppointment.topic}
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 italic text-slate-500 text-sm leading-relaxed">
                  "
                  {selectedAppointment.description ||
                    "ไม่มีรายละเอียดเพิ่มเติม"}
                  "
                </div>
              </div>

              {selectedAppointment.attachment_urls &&
                selectedAppointment.attachment_urls.length > 0 && (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <p className="text-[12px] text-slate-400 uppercase font-medium tracking-wider flex items-center gap-2">
                        <Paperclip size={14} className="text-[#F26522]" />{" "}
                        เอกสารแนบประกอบ
                      </p>
                      <span className="text-[12px] bg-[#F26522]/10 text-[#F26522] px-2.5 py-0.5 rounded-full font-medium">
                        {selectedAppointment.attachment_urls.length} ไฟล์
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {selectedAppointment.attachment_urls.map((url, index) => {
                        const isPdf = url.toLowerCase().endsWith(".pdf");
                        return (
                          <a
                            key={index}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between p-4 bg-white border border-slate-100 rounded-[22px] hover:border-[#F26522]/30 hover:bg-orange-50/30 transition-all duration-300"
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                  isPdf
                                    ? "bg-red-50 text-red-500"
                                    : "bg-blue-50 text-blue-500"
                                }`}
                              >
                                {isPdf ? (
                                  <ClipboardCheck size={22} />
                                ) : (
                                  <User size={22} />
                                )}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[14px] font-medium text-slate-700 group-hover:text-[#F26522]">
                                  {isPdf ? "เอกสาร PDF" : "รูปภาพประกอบ"} ชุดที่{" "}
                                  {index + 1}
                                </span>
                                <span className="text-[11px] text-slate-400 font-light ">
                                  คลิกเพื่อเปิดดูไฟล์ในหน้าต่างใหม่
                                </span>
                              </div>
                            </div>
                            <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-[#F26522] group-hover:text-white transition-all">
                              <ChevronRight size={16} />
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>

            {/* Footer Buttons */}
            <div className="p-8 border-t border-slate-100 bg-white shrink-0 flex gap-3">
              {Number(selectedAppointment.appointment_status_id) ===
                STATUS_ID.PENDING && (
                <>
                  <button
                    onClick={() =>
                      handleRequestReschedule(
                        selectedAppointment.appointment_id
                      )
                    }
                    className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-blue-50 hover:text-blue-600 transition-all flex items-center justify-center gap-2 font-medium"
                  >
                    <ArrowRightLeft size={18} /> เสนอเวลาใหม่
                  </button>
                  <button
                    onClick={() =>
                      handleApprove(selectedAppointment.appointment_id)
                    }
                    className="flex-1 py-4 bg-[#F26522] text-white rounded-2xl hover:bg-[#d35400] shadow-lg  transition-all font-medium"
                  >
                    อนุมัติคำขอ
                  </button>
                </>
              )}
              {Number(selectedAppointment.appointment_status_id) ===
                STATUS_ID.APPROVED && (
                <button
                  onClick={() =>
                    handleComplete(selectedAppointment.appointment_id)
                  }
                  className="w-full py-4 bg-blue-500 text-white rounded-2xl hover:bg-blue-600 shadow-lg shadow-blue-100 transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <CheckCircle2 size={18} /> ยืนยันการเข้าพบและจบการนัดหมาย
                </button>
              )}
              {Number(selectedAppointment.appointment_status_id) ===
                STATUS_ID.COMPLETED && (
                <button
                  onClick={() =>
                    handleGoToNote(selectedAppointment.appointment_id)
                  }
                  className="w-full py-4 bg-emerald-500 text-white rounded-2xl hover:bg-emerald-600 shadow-lg shadow-emerald-100 transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <BookOpen size={18} /> เริ่มบันทึกการให้คำปรึกษา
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
    <div className="bg-white p-6 rounded-[32px] border border-slate-200 flex flex-col items-center justify-center space-y-3 transition-transform hover:scale-[1.02] shadow-sm">
      <div
        className={`h-12 w-12 rounded-full ${bgColor} flex items-center justify-center mb-1`}
      >
        {icon}
      </div>
      <span className="text-3xl font-bold text-slate-800">{count}</span>
      <span className="text-[11px] font-medium text-slate-400 tracking-widest uppercase">
        {label}
      </span>
    </div>
  );
}

function StatusBadge({ status_id, status }: any) {
  const getStyle = () => {
    const sId = Number(status_id);
    if (sId === STATUS_ID.APPROVED)
      return "bg-emerald-50 text-emerald-600 border-emerald-100";
    if (sId === STATUS_ID.PENDING)
      return "bg-orange-50 text-orange-600 border-orange-100";
    if (sId === STATUS_ID.RESCHEDULE)
      return "bg-slate-100 text-slate-600 border-slate-200";
    if (sId === STATUS_ID.COMPLETED)
      return "bg-blue-50 text-blue-600 border-blue-100";
    return "bg-slate-50 text-slate-400 border-slate-100";
  };
  const getLabel = () => {
    const sId = Number(status_id);
    if (sId === STATUS_ID.PENDING) return "รอการยืนยัน";
    if (sId === STATUS_ID.APPROVED) return "รอเข้าพบ";
    if (sId === STATUS_ID.RESCHEDULE) return "เสนอเวลาใหม่";
    if (sId === STATUS_ID.COMPLETED) return "เสร็จสิ้น";
    return "ไม่ทราบสถานะ";
  };

  return (
    <span
      className={`text-[10px] font-medium px-3 py-1 rounded-full border ${getStyle()} uppercase tracking-wider`}
    >
      {getLabel()}
    </span>
  );
}
