"use client";

import { useEffect, useState, useMemo } from "react";
import { getFAQs } from "@/src/services/http/faq";
import { FAQItem } from "@/src/interfaces/faq";
import FAQCard from "@/src/app/student/faq/components/FAQcard";
import { Search, BookOpen, UserSearch, SortAsc } from "lucide-react";
import { Select, ConfigProvider } from "antd";

export default function FAQPage() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [advisorSearch, setAdvisorSearch] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("ทั้งหมด");
  const [advisorSort, setAdvisorSort] = useState<"asc" | "desc" | null>(null);

  useEffect(() => {
    const fetchFAQs = async () => {
      try {
        const data = await getFAQs();
        setFaqs(data);
      } catch (error) {
        console.error("Failed to load FAQs", error);
      } finally {
        setLoading(false);
      }
    };
    fetchFAQs();
  }, []);

  const topicOptions = useMemo(() => {
    const uniqueTopics = Array.from(new Set(faqs.map((f) => f.topic_name)));
    return [
      { value: "ทั้งหมด", label: "ทุกหมวดหมู่" },
      ...uniqueTopics.map(topic => ({ value: topic, label: topic }))
    ];
  }, [faqs]);

  const processedFaqs = useMemo(() => {
    let result = faqs.filter((faq) => {
      const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTopic = selectedTopic === "ทั้งหมด" || faq.topic_name === selectedTopic;
      const matchesAdvisor = faq.teacher_name.toLowerCase().includes(advisorSearch.toLowerCase());
      return matchesSearch && matchesTopic && matchesAdvisor;
    });

    if (advisorSort) {
      result.sort((a, b) => {
        return advisorSort === "asc" 
          ? a.teacher_name.localeCompare(b.teacher_name)
          : b.teacher_name.localeCompare(a.teacher_name);
      });
    }
    return result;
  }, [faqs, searchQuery, selectedTopic, advisorSearch, advisorSort]);

  if (loading) return <div className="p-4 text-gray-400">กำลังโหลด...</div>;

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#f97316',
          borderRadius: 12,
        },
      }}
    >
      <div className="w-full py-4 px-2 md:px-4">
        
        <div className="flex items-center gap-3 mb-6 ml-2">
          <BookOpen className="w-6 h-6 text-orange-500" />
          <h1 className="text-xl font-bold text-gray-800">ศูนย์ช่วยเหลือและคำถามที่พบบ่อย</h1>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-6">
          <div className="flex flex-wrap items-end gap-6">
            
            {/* 1. ค้นหาคำถาม */}
            <div className="w-80">
              <label className="text-[12px] font-semibold text-gray-400 mb-1.5 block ml-1">ค้นหาคำถาม</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="พิมพ์คำถามที่คุณสงสัย..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-1 focus:ring-orange-200 transition-all text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* 2. หมวดหมู่ - ปรับความยาวเพิ่มขึ้นเพื่อรองรับตัวอักษร */}
            <div className="w-[450px]"> 
              <label className="text-[12px] font-semibold text-gray-400 mb-1.5 block ml-1">หมวดหมู่</label>
              <Select
                className="w-full"
                size="middle"
                value={selectedTopic}
                onChange={setSelectedTopic}
                options={topicOptions}
                // เพิ่ม dropdownMatchSelectWidth เพื่อให้ตัวเลือกข้างล่างกว้างตามเนื้อหา
                popupMatchSelectWidth={false} 
              />
            </div>

            {/* 3. Advisor Search */}
            <div className="flex-1 min-w-[300px]">
              <label className="text-[12px] font-semibold text-gray-400 mb-1.5 block ml-1">Advisor</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <UserSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="ค้นหาชื่ออาจารย์..."
                    className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-1 focus:ring-orange-200 transition-all text-sm"
                    value={advisorSearch}
                    onChange={(e) => setAdvisorSearch(e.target.value)}
                  />
                </div>

              </div>
            </div>

          </div>
        </div>

        {/* FAQ Items */}
        <div className="space-y-2 w-full">
          {processedFaqs.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-100">
              <p className="text-gray-400">ไม่พบคำตอบที่คุณค้นหา</p>
            </div>
          ) : (
            processedFaqs.map((faq) => (
              <FAQCard key={faq.id} faq={faq} />
            ))
          )}
        </div>
      </div>
    </ConfigProvider>
  );
}