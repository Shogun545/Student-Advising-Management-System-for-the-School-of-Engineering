"use client";

import { User, CheckCircle2, MapPin } from "lucide-react";
import { Advisor } from "@/src/interfaces/appointment";

interface AdvisorCardProps {
  advisor: Advisor;
  isSelected: boolean;
  onSelect: (advisor: Advisor) => void;
}

export default function AdvisorCard({ advisor, isSelected, onSelect }: AdvisorCardProps) {
  // ตัวแปรช่วยเช็คสถานะ
  const isActive = advisor.is_active;

  return (
    <div 
      // แก้ไข onClick: ถ้า isActive เป็น false จะไม่ทำงาน
      onClick={() => isActive && onSelect(advisor)}
      className={`relative flex items-center p-5 rounded-[24px] transition-all duration-300 border ${
        !isActive 
          ? "opacity-60 grayscale cursor-not-allowed bg-slate-50 border-slate-100" // สไตล์ปิดใช้งาน
          : isSelected 
            ? "border-[#F26522] bg-orange-50/30 shadow-sm cursor-pointer" 
            : "border-slate-100 bg-white hover:border-orange-200 shadow-sm cursor-pointer"
      }`}
    >
      {/* ส่วนรูปโปรไฟล์ พร้อม Status Indicator */}
      <div className="relative flex-shrink-0">
        <div className="h-16 w-16 rounded-full overflow-hidden bg-slate-100">
          {advisor.profile_image ? (
            <img src={advisor.profile_image} alt={advisor.first_name} className="h-full w-full object-cover" />
          ) : (
            <User size={30} className="text-slate-300 m-auto mt-3" />
          )}
        </div>
        
        {/* วงกลมบอกสถานะ (Status Dot) */}
        <span 
          className={`absolute bottom-0 right-1 h-4 w-4 rounded-full border-2 border-white ${
            advisor.is_active ? "bg-green-500" : "bg-slate-300"
          }`}
          title={advisor.is_active ? "พร้อมให้คำปรึกษา" : "ไม่พร้อมให้คำปรึกษา"}
        />
      </div>

      <div className="ml-5 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-medium text-slate-800">
            {advisor.prefix}{advisor.first_name} {advisor.last_name}
          </h3>
        </div>
        
        <p className="text-sm text-[#F26522] font-light">{advisor.major}</p>
        
        <div className="flex items-center mt-2 text-slate-400 text-xs gap-1.5">
          <MapPin size={12} />
          <span>ห้องทำงาน: {advisor.officeRoom || "ไม่ระบุ"}</span>
        </div>

        {/* แสดงข้อความเพิ่มเติมถ้าไม่พร้อมใช้งาน */}
        {!isActive && (
          <p className="text-red-400 text-[10px] mt-1.5 italic font-normal">
            * ขณะนี้ไม่เปิดรับนัดหมาย
          </p>
        )}
      </div>

      {isSelected && isActive && (
        <div className="absolute top-4 right-4">
          <CheckCircle2 size={20} className="text-[#F26522] fill-white bg-[#F26522] rounded-full" />
        </div>
      )}
    </div>
  );
}