"use client";

import { useEffect, useState } from "react";
import { ConfigProvider, App, Button, TimePicker, Popconfirm, Empty } from "antd";
import { 
  getStandardSlots, 
  createStandardSlot, 
  deleteStandardSlot, 
  generateSlots 
} from "@/src/services/http/adminslots";
import type { TimeSlotEntry } from "@/src/interfaces/adminslots";
import dayjs from "dayjs";
import { 
  Clock, 
  Plus, 
  Trash2, 
  Zap,
  Timer,
  LayoutGrid,
  Info
} from "lucide-react";

const DEFAULT_SLOT_CONFIG = {
  START_TIME: "08:30",
  END_TIME: "16:30",
  INTERVAL_MINS: 60,
};

export default function ManageSlotsPage() {
  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#F26522" } }}>
      <App>
        <ManageSlotsContent />
      </App>
    </ConfigProvider>
  );
}

function ManageSlotsContent() {
  const { message, modal } = App.useApp();
  const [slots, setSlots] = useState<TimeSlotEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // States สำหรับ Manual Add
  const [newStart, setNewStart] = useState<string | null>(null);
  const [newEnd, setNewEnd] = useState<string | null>(null);


  const [genConfig, setGenConfig] = useState({
    start: DEFAULT_SLOT_CONFIG.START_TIME,
    end: DEFAULT_SLOT_CONFIG.END_TIME,
    interval: DEFAULT_SLOT_CONFIG.INTERVAL_MINS,
  });

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const data = await getStandardSlots();
      setSlots(data || []);
    } catch (err: any) {
      message.error(err.message || "ไม่สามารถโหลดข้อมูลได้");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  const handleAutoGenerate = () => {
    modal.confirm({
      title: "สร้างโครงสร้างเวลาใหม่ทั้งหมด?",
      content: (
        <div className="text-slate-500 font-light mt-2">
          ระบบจะ <span className="text-red-500 font-medium">ลบช่วงเวลาเดิมทั้งหมด</span> และแทนที่ด้วยช่วงเวลาละ {genConfig.interval} นาที ตั้งแต่ {genConfig.start} ถึง {genConfig.end} น.
        </div>
      ),
      okText: "ตกลง, สร้างใหม่",
      okType: "danger",
      centered: true,
      onOk: async () => {
        try {
          await generateSlots({
            start_work: genConfig.start,
            end_work: genConfig.end,
            interval_mins: genConfig.interval,
          });
          message.success("สร้างช่วงเวลาใหม่สำเร็จ");
          fetchSlots();
        } catch (err: any) {
          message.error(err.message);
        }
      },
    });
  };

  const handleManualAdd = async () => {
    if (!newStart || !newEnd) return message.warning("กรุณาระบุเวลาให้ครบ");
    try {
      await createStandardSlot({ start_time: newStart, end_time: newEnd });
      message.success("เพิ่มช่วงเวลาสำเร็จ");
      setNewStart(null);
      setNewEnd(null);
      fetchSlots();
    } catch (err: any) {
      message.error(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteStandardSlot(id);
      message.success("ลบช่วงเวลาเรียบร้อย");
      setSlots((prev) => prev.filter((s) => s.id !== id));
    } catch (err: any) {
      message.error(err.message);
    }
  };

  return (
    <div className="bg-transparent px-4 pt-8 pb-[100px] md:px-12 relative animate-in fade-in duration-500 font-kanit max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col gap-1 mb-8">
        <p className="text-slate-400 font-light text-sm flex items-center gap-2">
          <Info size={14} className="text-[#F26522]" />
          กำหนดกรอบเวลาสำหรับการนัดหมาย (ล้างและสร้างใหม่ได้แบบ Dynamic)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left: Control Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-orange-50 flex items-center justify-center text-[#F26522]">
                <Zap size={20} />
              </div>
              <h2 className="text-lg font-medium text-slate-700">สร้างอัตโนมัติ</h2>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-slate-400 uppercase ml-1">เริ่มงาน</label>
                  <TimePicker 
                    format="HH:mm" className="w-full h-12 rounded-2xl" 
                    value={dayjs(genConfig.start, "HH:mm")} 
                    onChange={(t) => setGenConfig({...genConfig, start: t?.format("HH:mm") || DEFAULT_SLOT_CONFIG.START_TIME})} 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-slate-400 uppercase ml-1">เลิกงาน</label>
                  <TimePicker 
                    format="HH:mm" className="w-full h-12 rounded-2xl" 
                    value={dayjs(genConfig.end, "HH:mm")} 
                    onChange={(t) => setGenConfig({...genConfig, end: t?.format("HH:mm") || DEFAULT_SLOT_CONFIG.END_TIME})} 
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-slate-400 uppercase ml-1">ระยะเวลา (นาที)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={genConfig.interval}
                    onChange={(e) => setGenConfig({...genConfig, interval: parseInt(e.target.value) || 0})}
                    className="w-full h-12 pl-12 pr-4 rounded-2xl border border-slate-100 focus:border-[#F26522] outline-none text-sm transition-all bg-slate-50/50"
                  />
                  <Timer className="absolute left-4 top-3.5 text-slate-400" size={18} />
                </div>
              </div>

              <button 
                onClick={handleAutoGenerate}
                className="w-full py-4 bg-[#F26522] hover:bg-[#d35400] text-white rounded-2xl font-medium shadow-lg transition-all active:scale-95"
              >
                ล้างและสร้างใหม่
              </button>
            </div>
          </div>

          <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400">
                <Plus size={20} />
              </div>
              <h2 className="text-lg font-medium text-slate-700">เพิ่มทีละช่วง</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <TimePicker placeholder="เริ่ม" format="HH:mm" className="h-12 rounded-2xl" value={newStart ? dayjs(newStart, "HH:mm") : null} onChange={(t) => setNewStart(t ? t.format("HH:mm") : null)} />
              <TimePicker placeholder="จบ" format="HH:mm" className="h-12 rounded-2xl" value={newEnd ? dayjs(newEnd, "HH:mm") : null} onChange={(t) => setNewEnd(t ? t.format("HH:mm") : null)} />
            </div>
            <button onClick={handleManualAdd} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-sm hover:bg-slate-50 transition-all">เพิ่มเข้าระบบ</button>
          </div>
        </div>

        {/* Right: Display Grid */}
        <div className="lg:col-span-8">
          {loading ? (
            <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#F26522]"></div></div>
          ) : slots.length === 0 ? (
            <div className="text-center py-32 bg-white rounded-[32px] border border-dashed border-slate-200">
              <LayoutGrid className="mx-auto h-12 w-12 text-slate-200" />
              <p className="mt-4 text-slate-400 font-light">ไม่พบช่วงเวลามาตรฐาน</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {slots.map((slot) => (
                <div key={slot.id} className="group bg-white rounded-[24px] p-5 shadow-sm hover:shadow-md transition-all border border-transparent hover:border-orange-100 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-orange-50 group-hover:text-[#F26522] transition-colors">
                      <Clock size={20} strokeWidth={1.5} />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-slate-700 leading-tight">{slot.start_time} – {slot.end_time}</h3>
                      <p className="text-[10px] text-slate-400 font-light uppercase mt-0.5">ระยะเวลา: {slot.end_minute - slot.start_minute} นาที</p>
                    </div>
                  </div>
                  <Popconfirm title="ลบช่วงเวลานี้?" onConfirm={() => handleDelete(slot.id)} okText="ลบ" cancelText="ยกเลิก" okButtonProps={{ danger: true }}>
                    <button className="h-10 w-10 flex items-center justify-center rounded-xl text-slate-300 hover:text-red-400 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all">
                      <Trash2 size={18} strokeWidth={1.5} />
                    </button>
                  </Popconfirm>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}