"use client";

import { useEffect, useRef, useState } from "react";
import { App, Select } from "antd";
import { getReportTopics, createReport } from "@/src/services/http/report";
import type { Reporttopic } from "@/src/interfaces/ireporttopic";
import { apiClient } from "@/src/services/http/apiclient";
import axios from "axios";
import { X } from "lucide-react";

export default function AdvisorReportPage() {
  const { message } = App.useApp(); // ✅ FIX: ใช้ message จาก context

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [topics, setTopics] = useState<Reporttopic[]>([]);
  const [topicId, setTopicId] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // ===== โหลด topic =====
  useEffect(() => {
    const loadTopics = async () => {
      try {
        const data = await getReportTopics();
        setTopics(data);
      } catch (err) {
        console.error("load topics failed", err);
      }
    };
    loadTopics();
  }, []);

  // ===== เลือกรูป (รองรับหลายรูป + preview) =====
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const files = Array.from(e.target.files);
    const invalid = files.find((f) => !f.type.startsWith("image/"));

    if (invalid) {
      message.error("อนุญาตเฉพาะไฟล์รูปภาพเท่านั้น");
      return;
    }

    const newFiles = [...images, ...files];
    setImages(newFiles);

    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setPreviews((prev) => [...prev, ...newPreviews]);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ===== ลบรูป =====
  const removeImage = (index: number) => {
    const updatedImages = images.filter((_, i) => i !== index);
    const updatedPreviews = previews.filter((_, i) => i !== index);

    URL.revokeObjectURL(previews[index]);

    setImages(updatedImages);
    setPreviews(updatedPreviews);
  };

  // ===== Submit =====
  const handleSubmit = async () => {
    let reportId: number | null = null;

    if (!title || title.trim() === "") {
      message.warning("กรุณากรอกหัวข้อปัญหา");
      return;
    }
    if (topicId === 0) {
      message.warning("กรุณาเลือกหมวดหมู่ปัญหา");
      return;
    }
    if (!description || description.trim() === "") {
      message.warning("กรุณากรอกรายละเอียดปัญหา");
      return;
    }

    try {
      setLoading(true);

      // 1) Create report
      const res = await createReport({
        title,
        description,
        report_topic_id: topicId,
      });

      reportId = res.id;

      // 2) Upload images (ถ้ามี)
      if (images.length > 0) {
        const formData = new FormData();
        images.forEach((img) => formData.append("images", img));

        // ✅ สำคัญ: apiClient ตั้ง Content-Type เป็น json ตายตัว
        // ดังนั้นต้อง override เฉพาะ request นี้ให้เป็น multipart
        await apiClient.post(`/api/reports/${reportId}/images`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      message.success("ส่งรายงานสำเร็จ", 4);

      setTitle("");
      setDescription("");
      setTopicId(0);
      setImages([]);
      setPreviews([]);
    } catch (err) {
      console.error("SUBMIT ERROR:", err);

      // debug backend
      if (axios.isAxiosError(err)) {
        console.log("STATUS:", err.response?.status);
        console.log("BACKEND DATA:", err.response?.data);
      }

      // rollback ถ้าสร้าง report แล้ว แต่ upload fail
      if (reportId) {
        try {
          await apiClient.delete(`/api/reports/${reportId}`);
        } catch (e) {
          console.error("ROLLBACK DELETE FAILED:", e);
        }
      }

      if (axios.isAxiosError(err)) {
        const backendMsg = err.response?.data?.error || "ส่งรายงานไม่สำเร็จ";
        message.error(backendMsg, 5);
      } else {
        message.error("เกิดข้อผิดพลาดไม่ทราบสาเหตุ", 5);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold mb-2 text-gray-800">
        การรายงานปัญหา
      </h1>
      <p className="text-sm text-gray-500 mb-6">
        กรุณากรอกข้อมูลปัญหาที่พบ เพื่อให้เจ้าหน้าที่ตรวจสอบ
      </p>

      {/* Input Title */}
      <div className="mb-5">
        <label className="text-sm font-medium text-gray-700 block mb-1">
          หัวข้อเรื่อง
        </label>
        <input
          type="text"
          className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          placeholder="เช่น ไม่สามารถเข้าสู่ระบบได้"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      {/* Select Topic */}
      <div className="mb-5">
        <label className="text-sm font-medium text-gray-700 block mb-1">
          หมวดหมู่ปัญหา
        </label>
        <Select
          className="w-full h-[50px]"
          placeholder="เลือก Topic"
          value={topicId || undefined}
          onChange={(value) => setTopicId(value)}
          options={topics.map((t) => ({
            value: t.ID,
            label: t.reporttopic_name,
          }))}
        />
      </div>

      {/* Textarea Description */}
      <div className="mb-5">
        <label className="text-sm font-medium text-gray-700 block mb-1">
          รายละเอียดปัญหา
        </label>
        <textarea
          className="w-full border border-gray-300 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-400"
          rows={6}
          placeholder="อธิบายปัญหาที่พบโดยละเอียด..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {/* Preview */}
      {previews.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-4">
          {previews.map((url, index) => (
            <div
              key={index}
              className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200 shadow-sm group"
            >
              <img
                src={url}
                alt="preview"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between items-center mt-4">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 border border-dashed border-orange-400 rounded-lg text-orange-600 hover:bg-orange-50 transition text-sm"
          >
            <span className="text-lg">📷</span>
            เพิ่มรูปภาพ
          </button>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="px-6 py-2 rounded-lg text-white font-medium bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {loading ? "Submitting..." : "Submit"}
        </button>
      </div>
    </div>
  );
}
