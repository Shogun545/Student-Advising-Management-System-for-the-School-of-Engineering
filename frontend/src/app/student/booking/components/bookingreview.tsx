"use client";
import dayjs from "dayjs";
import {
  User,
  Calendar,
  Clock,
  FileText,
  MapPin,
  GraduationCap,
  Paperclip, 
  ExternalLink
} from "lucide-react";
import { Advisor, StudentProfile } from "@/src/interfaces/appointment";

interface BookingReviewProps {
  advisor: Advisor | null;
  student: StudentProfile | null;
  date: dayjs.Dayjs;
  timeSlot: string | null;
  categoryName: string;
  topicName: string;
  description: string;
  attachmentUrls?: string[]; 
}

export default function BookingReview({
  advisor,
  student,
  date,
  timeSlot,
  categoryName,
  topicName,
  description,
  attachmentUrls, 
}: BookingReviewProps) {
  if (!advisor || !student) return null;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-slate-900">
          สรุปข้อมูลการนัดหมาย
        </h2>
        <p className="text-slate-400 text-sm">
          กรุณาตรวจสอบรายละเอียดความถูกต้องก่อนยืนยันการจอง
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* โซนที่ 1: อาจารย์และนักศึกษา */}
        <div className="space-y-6">
          {/* ข้อมูลอาจารย์ */}
          <div className="bg-white p-6 rounded-[32px] border border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-[#F26522] font-medium text-sm">
              <User size={18} />
              <span>อาจารย์ที่ปรึกษา</span>
            </div>
            <div className="flex items-center gap-4">
              <img
                src={advisor.profile_image || "/profile-placeholder.jpg"}
                className="w-16 h-16 rounded-full object-cover border-2 border-orange-50"
                alt="Advisor"
              />
              <div>
                <p className="font-normal text-slate-800 text-lg">
                  {advisor.prefix}
                  {advisor.first_name} {advisor.last_name}
                </p>
                <p className="text-[#F26522] text-xs font-normal uppercase tracking-wider">
                  {advisor.major}
                </p>
                <div className="flex items-center gap-1.5 text-slate-400 text-xs mt-1">
                  <MapPin size={12} />
                  <span>ห้องทำงาน: {advisor.officeRoom || "ไม่ระบุ"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ข้อมูลนักศึกษา */}
          <div className="bg-slate-50/50 p-6 rounded-[32px] border border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-slate-500 font-medium text-sm">
              <GraduationCap size={18} />
              <span>ข้อมูลผู้จองนัดหมาย</span>
            </div>

            <div className="grid grid-cols-2 gap-y-5 gap-x-4">
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">
                  ชื่อ-นามสกุล
                </p>
                <p className="text-slate-700 font-normal text-sm">
                  {student.first_name} {student.last_name}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">
                  รหัสนักศึกษา
                </p>
                <p className="text-slate-700 font-normal text-sm">
                  {student.sut_id}
                </p>
              </div>

              <div className="col-span-2">
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">
                  สาขาวิชา
                </p>
                <p className="text-slate-700 font-normal text-sm break-words">
                  {student.major}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* โซนที่ 2: วันเวลาและรายละเอียด */}
        <div className="bg-orange-50/30 p-8 rounded-[40px] border border-[#F26522] flex flex-col">
          <div className="space-y-8 flex-1">
            {/* วันและเวลา */}
            <div className="space-y-6">
              <div className="flex items-center gap-4 text-slate-800">
                <div className="bg-white p-3 rounded-2xl shadow-sm text-[#F26522]">
                  <Calendar size={24} />
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-widest">
                    วันที่นัดพบ
                  </p>
                  <p className="text-xl font-medium">
                    {date.format("DD MMMM YYYY")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 text-slate-800">
                <div className="bg-white p-3 rounded-2xl shadow-sm text-[#F26522]">
                  <Clock size={20} />
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-widest">
                    ช่วงเวลา
                  </p>
                  <p className="text-xl font-medium">{timeSlot} น.</p>
                </div>
              </div>
            </div>

            <div className="h-px bg-[#F26522]/10 w-full" />

            {/* รายละเอียดการปรึกษา */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#F26522] font-medium text-sm">
                <FileText size={16} />
                <span>รายละเอียดการปรึกษา</span>
              </div>

              <div className="space-y-2">
                <p className="text-slate-500 text-sm">
                  หมวดหมู่: <span className="text-slate-800 font-medium">{categoryName}</span>
                </p>
                <p className="text-slate-800 font-medium text-sm leading-snug">
                  {topicName}
                </p>
                {description && (
                  <p className="text-slate-400 text-sm italic">
                    หมายเหตุ: "{description}"
                  </p>
                )}
              </div>

              {/* 🚩 ส่วนที่เพิ่ม: สรุปรายการไฟล์แนบ */}
              {attachmentUrls && attachmentUrls.length > 0 && (
                <div className="pt-4 space-y-3">
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider">
                    <Paperclip size={14} />
                    <span>ไฟล์แนบ ({attachmentUrls.length} ไฟล์)</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {attachmentUrls.map((url, index) => (
                      <a
                        key={index}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-3 bg-white/60 hover:bg-white rounded-2xl border border-orange-100 text-[#F26522] text-xs transition-all group"
                      >
                        <div className="flex items-center gap-2">
                          <Paperclip size={12} className="text-slate-400" />
                          <span>เปิดดูไฟล์แนบที่ {index + 1}</span>
                        </div>
                        <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}