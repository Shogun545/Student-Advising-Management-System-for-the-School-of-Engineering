"use client";

import React, { useState, useEffect } from "react";
import { Search, Mail, MapPin, GraduationCap, Loader2, User } from "lucide-react";
import { getAllAdvisors } from "@/src/services/http/advisorservice";
import { AdvisorResponse } from "@/src/interfaces/advisorcontact";

export default function AdvisorDirectoryPage() {
  const [advisors, setAdvisors] = useState<AdvisorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getAllAdvisors();
        setAdvisors(data || []);
      } catch (error) {
        console.error("Failed to fetch advisors:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredAdvisors = advisors.filter((a) =>
    `${a.first_name} ${a.last_name} ${a.major} ${a.specialties}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen p-6 font-kanit bg-transparent animate-in fade-in duration-500">
      <div className="max-w-7xl mx-auto">
        
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="ค้นหาชื่อ หรือสาขาวิชา..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 outline-none focus:ring-4 focus:ring-[#F26522]/10 focus:border-[#F26522] transition-all"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <Loader2 className="animate-spin text-[#F26522] mb-4" size={40} />
            <p className="text-slate-400">กำลังโหลดข้อมูล...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredAdvisors.map((advisor) => (
              <div 
                key={advisor.id} 
                className="group bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm 
                           hover:shadow-xl hover:-translate-y-1 active:scale-[0.98] 
                           transition-all duration-300 flex flex-col h-full relative overflow-hidden"
              >
                {/* --- ส่วนเนื้อหาด้านบน (ยืดเพื่อดันปุ่ม) --- */}
                <div className="flex flex-col items-center text-center flex-1">
                  
                  {/* 🚩 รูปโปรไฟล์วงกลม (Double Border + Padding) */}
                  <div className="relative mb-5">
                    <div className="w-20 h-20 rounded-full p-1 border-2 border-slate-50 bg-white group-hover:border-orange-100 transition-all duration-300">
                      <div className="w-full h-full rounded-full overflow-hidden">
                        {advisor.profile_image ? (
                          <img 
                            src={advisor.profile_image} 
                            className="w-full h-full object-cover shadow-inner"
                            alt="advisor profile"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-slate-50">
                            <User size={30} className="text-slate-300" />
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Status Dot */}
                    <span className={`absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-white ${
                      advisor.is_active ? 'bg-green-500' : 'bg-slate-300'
                    }`} />
                  </div>
                  
                  {/* Name & Major */}
                  <h3 className="font-semibold text-slate-800 leading-tight">
                    {advisor.prefix}{advisor.first_name} {advisor.last_name}
                  </h3>
                  <p className="text-[#F26522] text-[11px] font-normal mt-1 mb-5 uppercase tracking-wide">
                    {advisor.major}
                  </p>
                  
                  {/* Info Section */}
                  <div className="w-full space-y-3 text-sm text-slate-500 border-t border-slate-50 pt-5 mb-6">
                    <div className="flex items-center gap-3 px-1">
                      <MapPin size={16} className="text-[#F26522] flex-shrink-0" />
                      <span className="truncate font-light">ห้อง: {advisor.officeRoom || "ไม่ระบุ"}</span>
                    </div>
                    <div className="flex items-start gap-3 px-1 text-left">
                      <GraduationCap size={16} className="text-[#F26522] mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-2 font-light leading-relaxed">
                        เชี่ยวชาญ: {advisor.specialties || "-"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* --- ปุ่มติดต่อ (ตำแหน่งเท่ากันทุกการ์ด) --- */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    window.location.href = `mailto:${advisor.first_name.toLowerCase()}@sut.ac.th`;
                  }}
                  className="w-full py-3.5 bg-[#F26522] text-white rounded-[20px] text-sm font-medium 
                             active:scale-95 active:shadow-inner transition-all duration-200 
                             flex items-center justify-center gap-2"
                >
                  <Mail size={18} strokeWidth={2} />
                  ติดต่ออาจารย์
                </button>

              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}