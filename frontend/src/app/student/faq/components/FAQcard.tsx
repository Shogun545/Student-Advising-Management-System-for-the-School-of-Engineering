"use client";

import { useState } from "react";
import { FAQItem } from "@/src/interfaces/faq";
import { ChevronDown, Eye, Clock, UserCircle, Star } from "lucide-react"; // นำเข้า Star มาใช้
import { apiClient } from "@/src/services/http/apiclient";

type Props = {
  faq: FAQItem;
};

export default function FAQCard({ faq }: Props) {
  const [open, setOpen] = useState(false);

  const handleToggle = async () => {
    const nextState = !open;
    setOpen(nextState);

    if (nextState) {
      try {
        await apiClient.patch(`/api/faqs/${faq.id}/view`);
      } catch (err) {
        console.error("Failed to update view count:", err);
      }
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "ไม่ระบุ";
    return new Date(dateStr).toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div
      className={`group border-b border-gray-100 py-4 transition-colors duration-150 cursor-pointer hover:bg-orange-50/40 px-4 rounded-xl ${
        open ? "bg-orange-50/60" : "bg-transparent"
      }`}
      onClick={handleToggle}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* ส่วนของวงกลมและดาวปักหมุด */}
          <div className="relative"> 
            <span className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-colors duration-150 ${
              open ? "bg-orange-500 text-white" : "bg-orange-100 text-orange-600"
            }`}>
              ?
            </span>
            
            {/* แสดงดาวสีทองเฉพาะรายการที่ถูก Pin */}
            {faq.is_pinned && (
              <div className="absolute -top-1.5 -right-1.5 bg-yellow-400 rounded-full p-0.5 border-2 border-white shadow-sm">
                <Star size={10} className="text-white fill-white" />
              </div>
            )}
          </div>

          <h3 className={`font-medium transition-colors duration-150 ${
            open ? "text-gray-900" : "text-gray-600 group-hover:text-gray-900"
          }`}>
            {faq.question}
          </h3>
        </div>
        <ChevronDown 
          className={`w-5 h-5 text-gray-400 transition-transform duration-200 ease-out ${open ? "rotate-180" : ""}`} 
        />
      </div>

      <div className={`overflow-hidden transition-all duration-300 ease-out ${
        open ? "max-h-[500px] opacity-100 mt-4" : "max-h-0 opacity-0"
      }`}>
        <div className="pl-12 pr-4 pb-2">
          <p className="text-gray-500 leading-relaxed mb-4 text-[15px]">
            {faq.answer}
          </p>

          <div className="flex flex-wrap items-center gap-y-2 gap-x-6 pt-3 border-t border-gray-100">
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <UserCircle size={14} className="text-gray-300" />
              <span className="font-medium text-gray-500">{faq.teacher_name}</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <Eye size={14} className="text-gray-300" />
              <span className="font-medium text-gray-500">
                {faq.view_count.toLocaleString()} ครั้ง
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-gray-400 sm:ml-auto">
              <Clock size={14} className="text-gray-300" />
              <span className="opacity-70">อัปเดตเมื่อ:</span>
              <span className="font-medium text-gray-500">
                {formatDate(faq.updated_at)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <span className="px-2 py-0.5 bg-gray-50 border border-gray-100 rounded-full text-[10px] text-gray-500 font-medium">
                {faq.topic_name}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}