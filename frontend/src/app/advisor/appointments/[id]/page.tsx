"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { message } from "antd";
import { App } from "antd";

import {
  getAppointmentById,
  type AppointmentDetail,
  type AppointmentStatus,
} from "@/src/services/http/approvalservice";

import {
  approveAppointment as approveAppointmentApi,
  requestReschedule,
} from "@/src/services/http/advisorappointmentservice";


type AppointmentDetailPageProps = {
  params: Promise<{ id: string }>;
};

const getStatusLabel = (s: AppointmentStatus) => {
  switch (s) {
    case "PENDING":
      return "รอพิจารณา";
    case "APPROVED":
      return "อนุมัติแล้ว";
    case "RESCHEDULE":
      return "เสนอเวลาใหม่";
    default:
      return s;
  }
};

// ---------- helpers ----------
const pad2 = (n: number) => String(n).padStart(2, "0");

const toISODate = (d: Date) => {
  const yyyy = d.getFullYear();
  const mm = pad2(d.getMonth() + 1);
  const dd = pad2(d.getDate());
  return `${yyyy}-${mm}-${dd}`;
};

const addMinutesHHMM = (hhmm: string, add: number) => {
  const [hh, mm] = hhmm.split(":").map((x) => Number(x));
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return "10:30";
  const total = hh * 60 + mm + add;
  const h2 = Math.floor((total % (24 * 60)) / 60);
  const m2 = total % 60;
  return `${pad2(h2)}:${pad2(m2)}`;
};

// ดึงข้อความ error จาก axios ให้ชัด (เช่น backend ส่ง {error:"..."})
const getAxiosErrorMessage = (e: any) => {
  return (
    e?.response?.data?.error ||
    e?.response?.data?.message ||
    e?.message ||
    "เกิดข้อผิดพลาด"
  );
};

export default function AppointmentDetailPage({ params }: AppointmentDetailPageProps) {
  const router = useRouter();

  // ✅ unwrap Promise ด้วย React.use()
  const { id: idParam } = use(params);
  const { message } = App.useApp(); // ส้มเพิ่มใส่ตรงนี้ (ก่อน approve)

  const idNum = Number(idParam);
  const isValidId = Number.isFinite(idNum) && idNum > 0;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [data, setData] = useState<AppointmentDetail | null>(null);

  // -----------------------
  // load appointment
  // -----------------------
  const loadAppointment = async () => {
    setLoading(true);
    setError(null);

    try {
      if (!isValidId) throw new Error("invalid id");
      const detail = await getAppointmentById(idNum);
      setData(detail);
    } catch (e: any) {
      const status = e?.response?.status;

      if (status === 401) {
        router.push("/login");
        return;
      }

      const msg = getAxiosErrorMessage(e);
      setError(msg);
      setData(null);
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idParam]);


  // -----------------------
  // actions
  // -----------------------
  const approve = async () => {
    if (!data) return;

    setSubmitting(true);
    setError(null);

    try {
      await approveAppointmentApi(data.id);
      message.success("อนุมัติคำขอสำเร็จ");
      await loadAppointment();
    } catch (e: any) {
      const status = e?.response?.status;

      if (status === 401) {
        router.push("/login");
        return;
      }

      const msg = getAxiosErrorMessage(e) || "อนุมัติไม่สำเร็จ";
      setError(msg);
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const requestRescheduleByAdvisor = async () => {
  if (!data) return;

  setSubmitting(true);
  setError(null);

  try {
    await requestReschedule(data.id);
    message.success("ส่งคำขอให้นักศึกษาเสนอเวลาใหม่แล้ว");
    await loadAppointment();
  } catch (e: any) {
    const status = e?.response?.status;

    if (status === 401) {
      router.push("/login");
      return;
    }

    const msg = getAxiosErrorMessage(e) || "ไม่สามารถส่งคำขอเสนอเวลาใหม่ได้";
    setError(msg);
    message.error(msg);
  } finally {
    setSubmitting(false);
  }
};

  // -----------------------
  // render
  // -----------------------
  if (loading) {
    return <div className="p-6 text-sm">กำลังโหลดข้อมูล...</div>;
  }

  if (!data) {
    return (
      <div className="p-6 text-sm text-red-500">
        ไม่พบข้อมูลคำขอนัดหมาย
        {error ? <div className="mt-2 text-xs text-red-600">{error}</div> : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#E3743D]">รายละเอียดคำขอนัดหมาย</h1>
        <span className="rounded-full bg-[#FFF1E6] px-4 py-1 text-xs font-semibold text-[#E3743D]">
          หมายเลขคำขอ #{data.id}
        </span>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</div>
      )}

      <div className="rounded-2xl border bg-white p-6">
        <div className="mb-4 flex justify-between">
          <span className="text-sm font-semibold text-slate-500">สถานะปัจจุบัน:</span>
          <span className="rounded-full border px-4 py-1 text-xs font-semibold text-[#E3743D]">
            {getStatusLabel(data.status)} ({data.status})
          </span>
        </div>

        <div className="grid gap-6 text-sm md:grid-cols-2">
          <div>
            <p>
              <b>ชื่อนักศึกษา:</b> {data.studentName}
            </p>
            <p>
              <b>รหัสนักศึกษา:</b> {data.sutId}
            </p>
            <p>
              <b>วันที่ยื่น:</b> {data.submittedAt}
            </p>
          </div>
          <div>
            <p>
              <b>หัวข้อ:</b> {data.topic}
            </p>
            <p>
              <b>รายละเอียด:</b> {data.description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-between border-t pt-4">
          <button
            data-testid="back-to-list-btn"
            onClick={() => router.push("/advisor/appointments")}
            className="rounded-full border px-4 py-2 text-xs"
          >
            กลับไปหน้ารายการ
          </button>

          <div className="flex gap-3">
            <button
              data-testid="approve-btn"
              disabled={submitting || data.status !== "PENDING"}
              onClick={approve}
              className="rounded-full border border-[#E3743D] px-4 py-2 text-xs text-[#E3743D] disabled:opacity-50"
            >
              อนุมัติคำขอ
            </button>

            <button
              data-testid="reschedule-btn"
              disabled={submitting || data.status !== "PENDING"}
              onClick={requestRescheduleByAdvisor}
              className="rounded-full bg-[#E3743D] px-4 py-2 text-xs text-white disabled:opacity-50"
            >
              เสนอเวลาใหม่
            </button>
          </div>
        </div>
      </div>

      {/* (optional) แสดง default ที่จะส่งไว้ให้เห็น/ดีบัก */}
      
    </div>
  );
}
