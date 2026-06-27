"use client";
import { Select, Input } from "antd";
import { User } from "lucide-react";
import { Category, Topic, StudentProfile } from "@/src/interfaces/appointment";

interface Props {
  student: StudentProfile | null;
  categories: Category[];
  topics: Topic[];
  selectedCategory: number | null;
  onCategoryChange: (id: number) => void;
  selectedTopic: number | null;
  onTopicChange: (id: number) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
}

export default function AppointmentDetails({
  student, categories, topics, selectedCategory, onCategoryChange,
  selectedTopic, onTopicChange, description, onDescriptionChange
}: Props) {
  if (!student) return null;

  return (
    <div className="space-y-10">
      {/* ส่วนที่ 1: ข้อมูลนักศึกษา (Pill Design) */}
      <div className="bg-slate-50/50 p-8 rounded-[32px] border border-slate-100">
        <div className="flex items-center gap-3 mb-6">
          <User size={20} className="text-[#F26522]" />
          <h3 className="font-bold text-slate-800 text-lg">ข้อมูลผู้จองนัดหมาย</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">ชื่อ-นามสกุล</p>
            <p className="text-slate-700 font-medium">{student.prefix}{student.first_name} {student.last_name}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">รหัสนักศึกษา</p>
            <p className="text-slate-700 font-medium">{student.sut_id}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">สาขาวิชา</p>
            <p className="text-slate-700 font-medium">{student.major}</p>
          </div>
        </div>
      </div>

      {/* ส่วนที่ 2: เลือกหมวดหมู่และหัวข้อ */}
      <div className="space-y-8">
        <div className="space-y-4">
          <p className="text-sm font-bold text-slate-700">หมวดหมู่การปรึกษา</p>
          <div className="flex flex-wrap gap-3">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onCategoryChange(cat.id)}
                className={`px-6 py-2.5 rounded-full text-sm font-medium transition-none ${
                  selectedCategory === cat.id ? "bg-[#F26522] text-white" : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                }`}
              >
                {cat.category}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-bold text-slate-700">หัวข้อที่ต้องการปรึกษา</p>
          <Select
            className="w-full h-14"
            placeholder="เลือกหัวข้อ"
            disabled={!selectedCategory}
            value={selectedTopic}
            onChange={onTopicChange}
            options={topics.map(t => ({ label: t.topic, value: t.id }))}
          />
        </div>

        <div className="space-y-4">
          <p className="text-sm font-bold text-slate-700">รายละเอียดเพิ่มเติม</p>
          <Input.TextArea
            rows={4}
            placeholder="ระบุเหตุผล..."
            className="rounded-2xl p-4 bg-slate-50/30"
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}