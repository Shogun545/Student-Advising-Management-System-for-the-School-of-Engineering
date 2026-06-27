"use client";

import { FAQItem } from "@/src/interfaces/faq";
import { Edit2, Trash2, Eye, Star, Clock, Tag } from "lucide-react";
import { Popconfirm, Tooltip } from "antd";

type Props = {
  faq: FAQItem;
  onEdit: (faq: FAQItem) => void;
  onDelete: (id: number) => void;
};

export default function TeacherFAQCard({ faq, onEdit, onDelete }: Props) {
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("th-TH", {
      day: "numeric", month: "short", year: "numeric"
    });
  };

  const statusMap: Record<string, { label: string; className: string }> = {
    Published: { label: "สาธารณะ", className: "text-green-600" },
    Draft: { label: "แบบร่าง", className: "text-yellow-600" },
    Hidden: { label: "ซ่อน", className: "text-gray-500" },
  };

  const statusInfo = statusMap[faq.status] ?? { label: faq.status, className: "text-gray-400" };

  return (
    <div className="group bg-white p-5 transition-all hover:bg-orange-50/30">
      <div className="flex items-start justify-between gap-6">

        {/* Left Side: Content ชิดซ้ายทั้งหมด */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            {faq.is_pinned && (
              <Star size={14} className="fill-yellow-400 text-yellow-400 shrink-0" />
            )}
            <div className="flex items-center gap-1 text-[11px] font-medium text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
              <Tag size={12} />
              {faq.topic_name}
            </div>
            <span className={`text-[10px] uppercase tracking-wider font-bold ${statusInfo.className}`}>
              • {statusInfo.label}
            </span>

          </div>

          <h3 className="text-[16px] font-bold text-gray-800 mb-1 truncate group-hover:text-orange-600 transition-colors">
            {faq.question}
          </h3>

          <p className="text-gray-500 text-sm line-clamp-1 mb-3">
            {faq.answer}
          </p>

          <div className="flex items-center gap-5 text-[11px] text-gray-400">
            <span className="flex items-center gap-1.5">
              <Eye size={13} /> {faq.view_count.toLocaleString()} ครั้ง
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={13} /> อัปเดต {formatDate(faq.updated_at)}
            </span>
          </div>
        </div>

        {/* Right Side: Actions จัดวางให้ดูเบาบางแต่ใช้ง่าย */}
        <div className="flex items-center gap-1 shrink-0">
          <Tooltip title="แก้ไข">
            <button
              onClick={() => onEdit(faq)}
              className="p-2.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <Edit2 size={18} />
            </button>
          </Tooltip>

          <Popconfirm
            title="ลบคำถามนี้?"
            onConfirm={() => onDelete(faq.id)}
            okText="ลบ"
            cancelText="ยกเลิก"
            okButtonProps={{ danger: true }}
          >
            <button className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
              <Trash2 size={18} />
            </button>
          </Popconfirm>
        </div>
      </div>
    </div>
  );
}