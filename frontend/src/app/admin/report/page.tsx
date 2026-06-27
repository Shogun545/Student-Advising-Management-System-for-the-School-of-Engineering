"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getReportSummary,
  getReports,
  getReportById,
} from "@/src/services/http/report";

import ReportTable from "@/src/components/report/reporttable";
import ReportModal from "@/src/components/report/reportmodal";
import ReportTopicModal from "@/src/components/report/reporttopicmodal";

import { Input, Select } from "antd";
import { SearchOutlined } from "@ant-design/icons";

export default function ReportPage() {
  // summary
  const [summary, setSummary] = useState<any>(null);

  // report list
  const [reports, setReports] = useState<any[]>([]);

  // modal state
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // filters
  const [topicFilter, setTopicFilter] = useState<number | "all">("all");
  const [statusFilter, setStatusFilter] = useState<number | "all">("all");
  const [search, setSearch] = useState("");

  // topic modal
  const [openTopicModal, setOpenTopicModal] = useState(false);

  const topics = useMemo(() => {
    return Array.from(
      new Map(
        reports
          .filter((r) => r.topic)
          .map((r) => [r.topic.id, r.topic])
      ).values()
    );
  }, [reports]);

  const statuses = useMemo(() => {
    return Array.from(
      new Map(
        reports
          .filter((r) => r.status)
          .map((r) => [r.status.id, r.status])
      ).values()
    );
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const topicMatch = topicFilter === "all" || r.topic?.id === topicFilter;
      const statusMatch =
        statusFilter === "all" || r.status?.id === statusFilter;

      const q = search.trim().toLowerCase();
      const searchMatch =
        !q ||
        String(r.title || "").toLowerCase().includes(q) ||
        String(r.description || "").toLowerCase().includes(q) ||
        String(r.id || r.ID || "").toLowerCase().includes(q);

      return topicMatch && statusMatch && searchMatch;
    });
  }, [reports, topicFilter, statusFilter, search]);

  // first load
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryData, reportList] = await Promise.all([
        getReportSummary(),
        getReports(),
      ]);

      setSummary(summaryData);
      setReports(Array.isArray(reportList) ? reportList : []);
    } finally {
      setLoading(false);
    }
  };

  // edit/open modal
  const handleEdit = async (id: number) => {
    try {
      const data = await getReportById(id);
      setSelected(data);
      setOpen(true);
    } catch (err) {
      alert("ไม่สามารถโหลดข้อมูล Report ได้");
    }
  };

  const handleUpdated = async () => {
    await loadData();
  };

  const calcPercent = (value: number, total: number) => {
    if (!total || total <= 0) return 0;
    return Math.round((value / total) * 100);
  };

  const statusLabelMap: Record<string, string> = {
    Pending: "รอดำเนินการ",
    Inprogress: "กำลังดำเนินการ",
    Resolved: "แก้ไขปัญหาสำเร็จ",
  };

  return (
    <div className="p-6 space-y-6">
      {/* ===== Header ===== */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold text-gray-900 leading-tight">
              ตารางการรายงานปัญหา
            </h1>
            <p className="text-sm text-gray-400">
              จัดการรายงาน / กรองข้อมูล / ตรวจสถานะ
            </p>
          </div>

          <button
            onClick={() => setOpenTopicModal(true)}
            className="w-full md:w-auto px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition"
          >
            + เพิ่มหัวข้อปัญหา
          </button>
        </div>

        {/* ===== Toolbar Filters ===== */}
        <div className="mt-4 flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search */}
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
            size="large"
            placeholder="ค้นหาปัญหา"
            prefix={<SearchOutlined className="text-gray-400" />}
            className="w-full lg:w-[350px]"
          />

          {/* Topic */}
          <Select
            className="w-full lg:w-[260px]"
            size="large"
            placeholder="ทุกหัวข้อ"
            value={topicFilter === "all" ? undefined : topicFilter}
            onChange={(value) =>
              setTopicFilter(value === undefined ? "all" : value)
            }
            allowClear
            options={[
              { value: "all", label: "ทุกหัวข้อ" },
              ...topics.map((t) => ({
                value: t.id,
                label: t.name,
              })),
            ]}
          />

          {/* Status */}
          <Select
            className="w-full lg:w-[260px]"
            size="large"
            placeholder="ทุกสถานะ"
            value={statusFilter === "all" ? undefined : statusFilter}
            onChange={(value) =>
              setStatusFilter(value === undefined ? "all" : value)
            }
            allowClear
            options={[
              { value: "all", label: "ทุกสถานะ" },
              ...statuses.map((s) => ({
                value: s.id,
                label: statusLabelMap[s.name] ?? s.name,
              })),
            ]}
          />

          <div className="flex-1" />

          {/* quick info */}
          <div className="hidden lg:flex items-center gap-2 text-sm text-gray-400 whitespace-nowrap">
            Showing{" "}
            <span className="font-bold text-gray-700">
              {filteredReports.length}
            </span>{" "}
            reports
          </div>
        </div>
      </div>

      {/* ===== Summary ===== */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {[
            {
              label: "ปัญหาทั้งหมด",
              value: summary.total,
              color: "text-gray-900",
              bg: "bg-white",
              barColor: "bg-gray-900/20",
              percent: 100,
            },
            {
              label: "รอดำเนินการ",
              value: summary.pending,
              color: "text-red-600",
              bg: "bg-red-50",
              barColor: "bg-red-500",
              percent: calcPercent(summary.pending, summary.total),
            },
            {
              label: "กำลังดำเนินการ",
              value: summary.inprogress,
              color: "text-blue-600",
              bg: "bg-blue-50",
              barColor: "bg-blue-500",
              percent: calcPercent(summary.inprogress, summary.total),
            },
            {
              label: "แก้ไขแล้ว",
              value: summary.resolved,
              color: "text-green-600",
              bg: "bg-green-50",
              barColor: "bg-green-500",
              percent: calcPercent(summary.resolved, summary.total),
            },
          ].map((item) => (
            <div
              key={item.label}
              className={`${item.bg} border border-gray-100 rounded-2xl p-6 shadow-sm transition-all hover:shadow-md hover:-translate-y-1`}
            >
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                {item.label}
              </p>

              <div className="flex items-end justify-between">
                <p className={`text-4xl font-semibold ${item.color}`}>
                  {Number(item.value || 0).toLocaleString()}
                </p>

                <span className="text-xs font-bold text-gray-400">
                  {item.percent}%
                </span>
              </div>

              <div className="mt-3 h-2 w-full rounded-full bg-white/70 overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.barColor} transition-all duration-500`}
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== Table ===== */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* ✅ IMPORTANT: ทำให้ table responsive */}
        <div className="w-full overflow-x-auto">
          <ReportTable
            reports={filteredReports}
            onEdit={handleEdit}
            loading={loading}
          />
        </div>
      </div>

      {/* ===== Modal ===== */}
      <ReportModal
        open={open}
        report={selected}
        onClose={() => setOpen(false)}
        onUpdated={handleUpdated}
      />

      <ReportTopicModal
        open={openTopicModal}
        onClose={() => setOpenTopicModal(false)}
      />
    </div>
  );
}
