"use client";
import { TimeSlotResponse } from "@/src/interfaces/appointment";
import { Clock } from "lucide-react";

interface TimeSlotsProps {
  slots: TimeSlotResponse[];
  selectedSlot: string | null;
  onSelect: (startTime: string) => void;
  loading: boolean;
}

export default function TimeSlots({ slots = [], selectedSlot, onSelect, loading }: TimeSlotsProps) {
  if (loading) return (
    <div className="text-center py-20 text-slate-400 animate-pulse font-normal">กำลังโหลดเวลาว่าง...</div>
  );

  const safeSlots = Array.isArray(slots) ? slots : [];

  return (
    <div className="">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {safeSlots.map((slot, i) => {
          const isSelected = selectedSlot === slot.start_time;
          
          return (
            <div key={i} className="flex flex-col gap-2">
              <button
                disabled={!slot.available}
                onClick={() => onSelect(slot.start_time)}
                className={`relative w-full py-5 rounded-[20px] text-sm font-medium transition-all duration-300 border ${
                  isSelected
                    ? "border-[#F26522] bg-orange-50/30 shadow-sm ring-1 ring-[#F26522]/10" // เน้นขอบสีส้มและพื้นหลังใส
                    : slot.available
                    ? "border-slate-100 bg-white hover:border-orange-200 shadow-sm" // สไตล์ปกติ
                    : "border-slate-50 bg-slate-50 text-slate-300 cursor-not-allowed opacity-50"
                }`}
              >
                <div className="flex flex-col items-center justify-center gap-1.5">
                  <div className="flex items-center gap-2">
                    <Clock 
                      size={15} 
                      className={isSelected ? "text-[#F26522]" : "text-slate-400"} 
                    />
                    <span className={`text-base ${isSelected ? "text-slate-900 font-normal" : "text-slate-600 font-normal"}`}>
                      {slot.start_time}
                    </span>
                  </div>
                  
                  <span className={`text-[10px] uppercase tracking-wider ${
                    isSelected ? "text-[#F26522] font-normal" : slot.available ? "text-slate-400 font-normal" : "text-red-400 font-medium"
                  }`}>
                    {slot.reason || (slot.available ? "Available" : "Full")}
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}