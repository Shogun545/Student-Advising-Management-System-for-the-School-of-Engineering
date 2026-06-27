"use client";

import { useEffect, useState, useCallback } from "react";
import { FAQItem } from "@/src/interfaces/faq";
import { getMyFAQs } from "@/src/services/http/faq";
import TeacherFAQCard from "./components/TeacherFAQCard";
import { Plus, ClipboardList, HelpCircle } from "lucide-react";
import { ConfigProvider, App, Select, Switch } from "antd";
import CreateFAQModal from "./components/CreateFAQModal";
import { Topic } from "@/src/services/http/faq";
import { deleteFAQ } from "@/src/services/http/faq";
import { getTopics } from "@/src/services/http/faq";

const FAQCardSkeleton = () => (
  <div className="w-full py-4 px-4 border-b border-gray-100 animate-pulse">
    <div className="flex gap-4 items-center">
      <div className="w-8 h-8 bg-gray-200 rounded-full shrink-0" />
      <div className="space-y-2 w-full">
        <div className="h-4 bg-gray-200 rounded w-1/3" />
      </div>
    </div>
  </div>
);

export default function TeacherFAQPage() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const findTopicIdByName = (name: string) => {
    //const [searchQuery, setSearchQuery] = useState("");
    return topicList.find((t) => t.topic === name)?.id;
  };
  const [topicList, setTopicList] = useState<Topic[]>([]);
  // ✅ modal state
  const [openCreate, setOpenCreate] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editingFAQ, setEditingFAQ] = useState<FAQItem | null>(null);


  // ===== filter state =====
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<number | "all">("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "Draft" | "Published" | "Hidden"
  >("all");
  const [pinnedOnly, setPinnedOnly] = useState(false);


  const filteredFAQs = faqs.filter((faq) => {
    // 🔍 search
    if (
      searchQuery &&
      !faq.question.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }

    // 🏷 topic
    if (selectedTopic !== "all") {
      const topicId = findTopicIdByName(faq.topic_name);
      if (topicId !== selectedTopic) return false;
    }

    // 🟢 status
    if (statusFilter !== "all" && faq.status !== statusFilter) {
      return false;
    }

    // 📌 pinned
    if (pinnedOnly && !faq.is_pinned) {
      return false;
    }

    return true;
  });

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const data = await getTopics();
        setTopicList(data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchTopics();
  }, []);

  const fetchFAQs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getMyFAQs();
      const safeData = Array.isArray(data) ? data : [];

      const sorted = [...safeData].sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return (
          new Date(b.updated_at).getTime() -
          new Date(a.updated_at).getTime()
        );
      });

      setFaqs(sorted);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFAQs();
  }, [fetchFAQs]);

  const handleDelete = async (id: number) => {
    try {
      await deleteFAQ(id);
      fetchFAQs(); // reload list
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#f97316",
          borderRadius: 8,
        },
      }}
    >
      {/* ===============================
          UI หลัก (Tailwind Only)
      =============================== */}
      <div className="w-full py-8 px-8 min-h-screen">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-50 rounded-xl text-orange-600">
              <ClipboardList size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">
                จัดการ FAQ
              </h1>
              <p className="text-gray-400 text-sm">
                รายการคำถามที่คุณสร้างไว้ทั้งหมด (
                <span className="text-orange-500 font-semibold">
                  {faqs.length}
                </span>
                ) รายการ
              </p>
            </div>
          </div>

          {/* ✅ Create */}
          <button
            onClick={() => {
              setMode("create");
              setEditingFAQ(null);
              setOpenCreate(true);
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 text-white rounded-lg hover:bg-orange-600 active:scale-95"
          >
            <Plus size={18} />
            เพิ่ม FAQ ใหม่
          </button>
        </div>

        {/* =============================== Filter Bar =============================== */}
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-6">
          <div className="flex flex-wrap gap-4">

            {/* 🔍 Search */}
            <div className="flex-1 min-w-[260px]">
              <label className="text-[12px] font-semibold text-gray-400 mb-1.5 block ml-1">
                ค้นหา FAQ
              </label>
              <input
                type="text"
                placeholder="พิมพ์คำถามหรือคำตอบ..."
                className="w-full px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-1 focus:ring-orange-200 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* 🏷 Topic */}
            <div className="flex-1 min-w-[220px] max-w-[320px]">
              <label className="text-[12px] font-semibold text-gray-400 mb-1.5 block ml-1">
                หมวดหมู่
              </label>
              <Select
                className="w-full"
                size="middle"
                value={selectedTopic}
                onChange={setSelectedTopic}
                options={[
                  { label: "ทุกหมวดหมู่", value: "all" },
                  ...topicList.map((t) => ({
                    label: t.topic,
                    value: t.id,
                  })),
                ]}
                popupMatchSelectWidth={false}
              />
            </div>

            {/* 🟢 Status */}
            <div className="flex-1 min-w-[200px] max-w-[260px]">
              <label className="text-[12px] font-semibold text-gray-400 mb-1.5 block ml-1">
                สถานะ
              </label>
              <Select
                className="w-full"
                size="middle"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { label: "ทุกสถานะ", value: "all" },
                  { label: "ฉบับร่าง", value: "Draft" },
                  { label: "สาธารณะ", value: "Published" },
                  { label: "ซ่อน", value: "Hidden" },
                ]}
              />
            </div>

            {/* 📌 Pinned */}
            <div className="flex items-center gap-2 min-w-[160px] mt-6">
              <Switch
                checked={pinnedOnly}
                onChange={setPinnedOnly}
              />
              <span className="text-sm text-gray-600">
                เฉพาะปักหมุด
              </span>
            </div>

          </div>
        </div>


        {/* Content */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
          {loading ? (
            <div>{[1, 2, 3, 4, 5].map((i) => <FAQCardSkeleton key={i} />)}</div>
          ) : faqs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <HelpCircle size={48} className="text-gray-200 mb-2" />
              <h3 className="text-gray-400 font-medium">
                ไม่พบคำถามที่คุณสร้างไว้
              </h3>
            </div>
          ) : (
            <div className="flex flex-col">
              {filteredFAQs.map((faq) => (
                <TeacherFAQCard
                  key={faq.id}
                  faq={faq}
                  onDelete={(id) => { handleDelete(id) }}
                  onEdit={(f) => {
                    // ✅ Edit
                    setMode("edit");
                    setEditingFAQ(f);
                    setOpenCreate(true);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ===============================
          Ant Design Layer (Isolated)
      =============================== */}
      <App>
        <CreateFAQModal
          open={openCreate}
          mode={mode}
          initialData={
            editingFAQ
              ? {
                id: editingFAQ.id,
                question: editingFAQ.question,
                answer: editingFAQ.answer,
                topic_id: editingFAQ.topic_id!,
                status: editingFAQ.status as "Draft" | "Published" | "Hidden",
                is_pinned: editingFAQ.is_pinned,
              }
              : undefined
          }
          onClose={() => {
            setOpenCreate(false);
            setEditingFAQ(null);
          }}
          onSuccess={fetchFAQs}
        />
      </App>
    </ConfigProvider>
  );
}
