"use client";

import { Bell, CalendarDays, User } from "lucide-react";
import { useAuth } from "@/src/contexts/AuthContext";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { ensureAbsoluteUrl } from "@/src/utils/url";

import { getStudentProfile } from "@/src/services/http/studentservice";
import { getAdvisorProfile } from "@/src/services/http/advisorservice";
import { getAdminProfile } from "@/src/services/http/adminservice";
import Link from "next/link";

type Noti = {
  id?: number;
  topic?: string;
  message?: string;
  is_read?: boolean;
  created_at?: string;

  appointment_id?: number | null;
  reminder_at?: string | null;

  // ✅ UI ใช้ is_deleted แต่ backend มักใช้ is_delete
  is_deleted?: boolean;

  // ✅ เติมจากการ fetch รายละเอียดนัดหมาย
  appt?: AppointmentDetail | null;
  appt_loading?: boolean;
  appt_error?: string | null;

  academic_calendar_id?: number | null;
  academic_calendar?: AcademicCalendarDTO | null;
};
type AcademicCalendarDTO = {
  id?: number;
  event_name?: string;
  event_type?: string;
  start_date_time?: string; // ISO
  end_date_time?: string;   // ISO
};
type ReminderRow = {
  id?: number;
  appointment_id?: number;
  AppointmentID?: number;
  scheduled_at?: string;
  ScheduledAt?: string;
  status?: string;
  Status?: string;
  is_active?: boolean;
  IsActive?: boolean;
};

type AppointmentDetail = {
  id?: number;
  description?: string;
  advisor_user_id?: number;
  office_room?: string;
  appointment_date?: string; // ISO
  start_time?: string; // ISO
  end_time?: string; // ISO

  appointment_status_id?: number;
  appointment_status?: {
    status_code?: string;
    status?: string;
  };

  topic?: { topic?: string } | string;
  category?: { category?: string } | string;

  advisor_user?: {
    first_name?: string;
    last_name?: string;
    prefix?: { prefix?: string } | string;
    advisor_profile?: {
      office_room?: string;
    } | null;
  };

  student_user?: {
    first_name?: string;
    last_name?: string;
    sut_id?: string;
    major?: string;
  };

  created_at?: string;
};

const LS_DELETED = "mock_notifications_deleted_v1";
const LS_READ = "mock_notifications_read_v1";

// ✅ รองรับ field is_delete ด้วย (สำคัญมาก)
function normalizeNoti(raw: any): Noti {
  const isDel =
    raw?.is_deleted ??
    raw?.isDelete ??
    raw?.IsDelete ??
    raw?.is_delete ?? // ✅ snake_case จาก backend
    false;

  const isRead = raw?.is_read ?? raw?.isRead ?? raw?.IsRead ?? false;

  return {
    id: raw?.id ?? raw?.ID ?? raw?.Id,
    topic: raw?.topic ?? raw?.Topic,
    message: raw?.message ?? raw?.Message,
    is_read: isRead,
    created_at:
      raw?.created_at ??
      raw?.createdAt ??
      raw?.CreatedAt ??
      raw?.sent_at ??
      raw?.SentAt ??
      raw?.updated_at ??
      raw?.UpdatedAt,
    appointment_id: raw?.appointment_id ?? raw?.appointmentId ?? raw?.AppointmentID ?? null,
    reminder_at: raw?.reminder_at ?? raw?.reminderAt ?? null,
    is_deleted: isDel,
    academic_calendar_id: raw?.academic_calendar_id ?? raw?.AcademicCalendarID ?? null,
  academic_calendar: raw?.academic_calendar ?? raw?.AcademicCalendar ?? null,
  };
}

function isValidNoti(n: Noti): boolean {
  const topic = (n.topic ?? "").trim();
  const message = (n.message ?? "").trim();
  return !!topic || !!message;
}

function getWsBase(): string {
  if (typeof window === "undefined") return "";
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${window.location.host}`;
}

function apiBaseOrThrow(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!base) {
    throw new Error(
      "Missing NEXT_PUBLIC_API_URL. ตั้งค่าใน frontend .env.local เช่น NEXT_PUBLIC_API_URL=http://localhost:8080 แล้ว restart/rebuild frontend"
    );
  }
  return base.replace(/\/+$/, "");
}

function apiUrl(path: string, query?: Record<string, string | number | boolean | undefined | null>) {
  const base = apiBaseOrThrow();
  const u = new URL(`${base}${path.startsWith("/") ? path : `/${path}`}`);

  if (query) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue;
      sp.set(k, String(v));
    }
    u.search = sp.toString();
  }
  return u.toString();
}

function mergeUnique(prev: Noti[], incoming: Noti[]) {
  const cleanedPrev = prev.filter(isValidNoti);
  const cleanedIncoming = incoming.filter(isValidNoti);

  const keyOf = (n: Noti) =>
    n.id != null
      ? `id:${n.id}`
      : `k:${(n.topic ?? "").trim()}|${(n.message ?? "").trim()}|${n.created_at ?? ""}`;

  const map = new Map<string, Noti>();
  for (const n of cleanedPrev) map.set(keyOf(n), n);
  for (const n of cleanedIncoming) {
    const k = keyOf(n);
    map.set(k, { ...map.get(k), ...n });
  }

  const merged = Array.from(map.values());
  merged.sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  });
  return merged;
}

// ---------- localStorage helpers ----------
function readLSMap(key: string): Record<string, any> {
  try {
    if (typeof window === "undefined") return {};
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}
function writeLSMap(key: string, map: Record<string, any>) {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(map));
  } catch {}
}

// ✅ LS ช่วย UI แต่ DB ต้องยิง API (เราทำให้แล้ว)
function applyLocalFlags(notis: Noti[]) {
  const deleted = readLSMap(LS_DELETED) as Record<string, boolean>;
  const read = readLSMap(LS_READ) as Record<string, boolean>;

  return notis.map((n) => {
    if (n.id == null) return n;
    const id = String(n.id);
    return {
      ...n,
      is_deleted: deleted[id] ?? n.is_deleted ?? false,
      is_read: read[id] ? true : n.is_read ?? false,
    };
  });
}

function formatTimeThai(iso?: string | null) {
  if (!iso) return "ไม่ทราบเวลา";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("th-TH", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isoToLocalInputValue(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function localInputToIso(v: string) {
  if (!v) return null;

  if (v.includes("T")) {
    const [datePart, timePart] = v.split("T");
    const [y, m, d] = datePart.split("-").map(Number);
    const [hh, mm] = timePart.split(":").map(Number);
    if ([y, m, d, hh, mm].some((x) => !Number.isFinite(x))) return null;
    const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toISOString();
  }

  const cleaned = v.replace(",", "").trim();
  const [dpart, tpart] = cleaned.split(/\s+/);
  if (!dpart || !tpart) return null;
  const [dd, mm2, yyyy] = dpart.split("/").map(Number);
  const [hh2, mi2] = tpart.split(":").map(Number);
  if ([dd, mm2, yyyy, hh2, mi2].some((x) => !Number.isFinite(x))) return null;
  const dt2 = new Date(yyyy, mm2 - 1, dd, hh2, mi2, 0, 0);
  if (Number.isNaN(dt2.getTime())) return null;
  return dt2.toISOString();
}

function buildReminderMap(rows: ReminderRow[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const r of rows) {
    const apptId = r.appointment_id ?? r.AppointmentID;
    const sched = r.scheduled_at ?? r.ScheduledAt;
    if (!apptId || !sched) continue;

    const key = String(apptId);
    if (map[key]) continue;
    map[key] = sched;
  }
  return map;
}

function applyReminderMap(notis: Noti[], apptToReminderAt: Record<string, string>) {
  if (!apptToReminderAt || Object.keys(apptToReminderAt).length === 0) return notis;
  return notis.map((n) => {
    if (!n.appointment_id) return n;
    const k = String(n.appointment_id);
    const v = apptToReminderAt[k];
    if (!v) return n;
    return { ...n, reminder_at: v };
  });
}

// ✅ helper
function safeText(v?: any): string {
  if (typeof v === "string") return v.trim();
  return "";
}
function pickTopic(appt?: AppointmentDetail | null): string {
  if (!appt) return "";
  if (typeof appt.topic === "string") return appt.topic;
  if (appt.topic && typeof appt.topic === "object") return safeText((appt.topic as any).topic);
  return "";
}
function pickCategory(appt?: AppointmentDetail | null): string {
  if (!appt) return "";
  if (typeof appt.category === "string") return appt.category;
  if (appt.category && typeof appt.category === "object")
    return safeText((appt.category as any).category);
  return "";
}
function pickAdvisorName(appt?: AppointmentDetail | null): string {
  if (!appt || !appt.advisor_user) return "";
  const au: any = appt.advisor_user;
  const prefix =
    typeof au.prefix === "string"
      ? au.prefix
      : au.prefix && typeof au.prefix === "object"
      ? safeText(au.prefix.prefix)
      : "";
  const fn = safeText(au.first_name);
  const ln = safeText(au.last_name);
  return `${prefix}${fn} ${ln}`.trim();
}
function pickOfficeRoom(appt?: AppointmentDetail | null): string {
  if (!appt) return "";
  const fromRoot = typeof (appt as any).office_room === "string" ? (appt as any).office_room : "";
  const fromNested =
    typeof (appt as any)?.advisor_user?.advisor_profile?.office_room === "string"
      ? (appt as any).advisor_user.advisor_profile.office_room
      : "";
  return (fromRoot || fromNested || "").trim();
}

export default function Topbar() {
  const { user, token } = useAuth();

  const displayId = user ? (user as any).sut_id ?? (user as any).sutId ?? "ไม่พบรหัส" : "Guest";
  const displayRole = (user as any)?.role ?? "Unknown";

  const [profileImage, setProfileImage] = useState<string | null>(null);

  const [notiOpen, setNotiOpen] = useState(false);
  const [notifications, setNotifications] = useState<Noti[]>([]);
  const [loadingNoti, setLoadingNoti] = useState(false);
  // ปฏิทิน: เปลี่ยนเป็นคลิกแล้วไปหน้าปฏิทินทันที (ไม่มี popup)

  const wsRef = useRef<WebSocket | null>(null);

  const [tab, setTab] = useState<"inbox" | "trash">("inbox");

  // ✅ (สำคัญ) state ของ modal ต้องมี “รอบเดียว” เท่านั้น
  const [reminderOpen, setReminderOpen] = useState(false);
  const [activeNotiId, setActiveNotiId] = useState<number | null>(null);
  const [reminderInput, setReminderInput] = useState<string>("");

  const [reminderMap, setReminderMap] = useState<Record<string, string>>({});

  const apptCacheRef = useRef<Record<string, AppointmentDetail>>({});

  const unread = useMemo(() => {
    return notifications.filter((n) => n.is_deleted !== true && n.is_read === false).length;
  }, [notifications]);

  useEffect(() => {
    if (!user) return;
    const currentUser: any = user;

    async function loadProfileImage() {
      try {
        if (currentUser.profile_image) {
          setProfileImage(ensureAbsoluteUrl(currentUser.profile_image));
          return;
        }

        const role = (currentUser.role || "").toLowerCase();
        if (role === "student") {
          const p = await getStudentProfile();
          setProfileImage(ensureAbsoluteUrl((p as any).profile_image));
        } else if (role === "advisor") {
          const p = await getAdvisorProfile();
          setProfileImage(ensureAbsoluteUrl((p as any).profile_image));
        } else if (role === "admin") {
          const p = await getAdminProfile();
          setProfileImage(ensureAbsoluteUrl((p as any).profile_image));
        } else {
          setProfileImage(null);
        }
      } catch {
        setProfileImage(null);
      }
    }

    loadProfileImage();
  }, [user]);

  const fetchReminders = useCallback(async () => {
    try {
      if (!token) return;

      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };

      const url = apiUrl("/api/reminders", { limit: 200, upcoming: 1 });
      const res = await fetch(url, { headers, cache: "no-store" });
      if (!res.ok) return;

      const rows: ReminderRow[] = await res.json();
      const map = buildReminderMap(Array.isArray(rows) ? rows : []);

      setReminderMap(map);
      setNotifications((prev) => applyReminderMap(prev, map));
    } catch (e) {
      console.error("fetchReminders error:", e);
    }
  }, [token]);

  const fetchAppointmentDetail = useCallback(
    async (appointmentId: number) => {
      try {
        if (!token) return null;

        const key = String(appointmentId);
        const cached = apptCacheRef.current[key];
        if (cached) return cached;

        const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
        const url = apiUrl(`/api/appointments/${appointmentId}`);
        const res = await fetch(url, { headers, cache: "no-store" });
        if (!res.ok) return null;

        const data = (await res.json()) as AppointmentDetail;
        if (data && typeof data === "object") {
          apptCacheRef.current[key] = data;
        }
        return data ?? null;
      } catch (e) {
        console.error("fetchAppointmentDetail error:", e);
        return null;
      }
    },
    [token]
  );

  const hydrateAppointmentDetails = useCallback(
    async (list: Noti[]) => {
      const ids = Array.from(
        new Set(
          list
            .map((n) => n.appointment_id)
            .filter((x): x is number => typeof x === "number" && x > 0)
        )
      );

      if (ids.length === 0) return;

      const limited = ids.slice(0, 20);

      setNotifications((prev) =>
        prev.map((n) =>
          n.appointment_id && limited.includes(n.appointment_id)
            ? { ...n, appt_loading: n.appt ? false : true }
            : n
        )
      );

      await Promise.all(
        limited.map(async (id) => {
          const d = await fetchAppointmentDetail(id);
          if (!d) {
            setNotifications((prev) =>
              prev.map((n) =>
                n.appointment_id === id && !n.appt
                  ? { ...n, appt_loading: false, appt_error: "โหลดรายละเอียดไม่สำเร็จ" }
                  : n
              )
            );
            return;
          }
          setNotifications((prev) =>
            prev.map((n) =>
              n.appointment_id === id ? { ...n, appt: d, appt_loading: false, appt_error: null } : n
            )
          );
        })
      );
    },
    [fetchAppointmentDetail]
  );

  const fetchNotifications = useCallback(async () => {
    setLoadingNoti(true);
    try {
      if (!token) return;

      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };

      // ✅ ต้อง include_deleted เพื่อให้ "ถังขยะ" มีข้อมูลจาก DB
      const url = apiUrl("/api/notifications", { limit: 50, include_deleted: 1 });
      const res = await fetch(url, { headers, cache: "no-store" });
      if (!res.ok) return;

      const raw = await res.json();
      const data: Noti[] = Array.isArray(raw) ? raw.map(normalizeNoti).filter(isValidNoti) : [];
      const withFlags = applyLocalFlags(data);

      const withReminders = applyReminderMap(withFlags, reminderMap);
      setNotifications((prev) => mergeUnique(prev, withReminders));

      await hydrateAppointmentDetails(withReminders);
    } catch (e) {
      console.error("fetchNotifications error:", e);
    } finally {
      setLoadingNoti(false);
    }
  }, [token, reminderMap, hydrateAppointmentDetails]);

  // ✅ ยิง PATCH ไป backend เพื่อ sync DB
  const patchNotification = useCallback(
    async (id: number, payload: Record<string, any>) => {
      if (!token) throw new Error("missing token");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      const url = apiUrl(`/api/notifications/${id}`);
      const res = await fetch(url, {
        method: "PATCH",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error ?? data?.message ?? "อัปเดตแจ้งเตือนไม่สำเร็จ";
        throw new Error(msg);
      }
      return data;
    },
    [token]
  );

  useEffect(() => {
    if (!user || !token) return;
    fetchReminders();
  }, [user, token, fetchReminders]);

  useEffect(() => {
    if (!user || !token) return;
    if (wsRef.current) return;

    const wsUrl = `${getWsBase()}/ws/notifications?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = async (ev) => {
      try {
        const raw = JSON.parse(ev.data);
        const noti = normalizeNoti(raw);
        if (!isValidNoti(noti)) return;

        const withReminder = applyReminderMap([noti], reminderMap);
        const arr = applyLocalFlags(withReminder);
        setNotifications((prev) => mergeUnique(prev, arr));

        const apptId = withReminder[0]?.appointment_id;
        if (apptId && typeof apptId === "number") {
          const d = await fetchAppointmentDetail(apptId);
          if (d) {
            setNotifications((prev) =>
              prev.map((n) =>
                n.appointment_id === apptId ? { ...n, appt: d, appt_loading: false } : n
              )
            );
          }
        }
      } catch (e) {
        console.error("ws message parse error:", e);
      }
    };

    ws.onclose = () => (wsRef.current = null);
    ws.onerror = () => (wsRef.current = null);

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [user, token, reminderMap, fetchAppointmentDetail]);

  const role = ((user as any)?.role || "").toLowerCase();
  let calendarPath = "/student/calendar";
  if (role === "admin") calendarPath = "/admin/calendar";
  else if (role === "advisor") calendarPath = "/advisor/calendar";

  // ✅ async + sync DB
  const toggleRead = async (id: number) => {
    const current = notifications.find((n) => n.id === id);
    if (!current) return;

    const nextRead = !current.is_read;
    const prevState = notifications;

    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: nextRead } : n)));

    // LS optional
    const map = readLSMap(LS_READ);
    const key = String(id);
    if (nextRead) map[key] = true;
    else delete map[key];
    writeLSMap(LS_READ, map);

    try {
      await patchNotification(id, {
        is_read: nextRead,
        read_at: nextRead ? new Date().toISOString() : null,
      });
      await fetchNotifications();
    } catch (e: any) {
      console.error("toggleRead patch error:", e);
      alert(e?.message ?? "อัปเดตสถานะอ่านไม่สำเร็จ");
      setNotifications(prevState);
    }
  };

  const deleteNoti = async (id: number) => {
    const prevState = notifications;

    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_deleted: true } : n)));

    const map = readLSMap(LS_DELETED);
    map[String(id)] = true;
    writeLSMap(LS_DELETED, map);

    try {
      // ✅ backend รับ is_delete
      await patchNotification(id, { is_delete: true });
      await fetchNotifications();
    } catch (e: any) {
      console.error("deleteNoti patch error:", e);
      alert(e?.message ?? "ลบแจ้งเตือนไม่สำเร็จ");
      setNotifications(prevState);
    }
  };

  const restoreNoti = async (id: number) => {
    const prevState = notifications;

    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_deleted: false } : n)));

    const map = readLSMap(LS_DELETED);
    delete map[String(id)];
    writeLSMap(LS_DELETED, map);

    try {
      await patchNotification(id, { is_delete: false });
      await fetchNotifications();
    } catch (e: any) {
      console.error("restoreNoti patch error:", e);
      alert(e?.message ?? "กู้คืนแจ้งเตือนไม่สำเร็จ");
      setNotifications(prevState);
    }
  };

  const openReminderModal = (noti: Noti) => {
    if (noti.id == null) return;
    setActiveNotiId(noti.id);
    setReminderInput(isoToLocalInputValue(noti.reminder_at));
    setReminderOpen(true);
  };

  const closeReminder = () => {
    setReminderOpen(false);
    setActiveNotiId(null);
  };

  const saveReminder = async () => {
    if (activeNotiId == null) return;

    const iso = localInputToIso(reminderInput);
    if (!iso) {
      alert("กรุณาเลือกวันและเวลาให้ถูกต้องก่อนกดบันทึก");
      return;
    }

    const target = notifications.find((n) => n.id === activeNotiId);
    if (!target) {
      alert("ไม่พบรายการแจ้งเตือนนี้");
      return;
    }
    if (!target.appointment_id) {
      alert("แจ้งเตือนนี้ไม่ได้ผูกกับการนัดหมาย จึงไม่สามารถตั้งเตือนได้");
      return;
    }

    const appointmentAtIso = target.appt?.start_time || "";
    if (!appointmentAtIso) {
      alert("ไม่พบเวลานัดหมาย (appointment_at) กรุณาลองเปิดแจ้งเตือนใหม่เพื่อให้ระบบโหลดรายละเอียดนัดหมายก่อน");
      return;
    }

    if (new Date(iso).getTime() >= new Date(appointmentAtIso).getTime()) {
      alert("เวลาที่ตั้งเตือนต้องอยู่ก่อนเวลานัดหมาย");
      return;
    }

    try {
      if (!token) return;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      const url = apiUrl("/api/reminders/at");
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          appointment_id: target.appointment_id,
          scheduled_at: iso,
          appointment_at: appointmentAtIso,
          title: (target.topic ?? "").trim() || "แจ้งเตือนก่อนถึงเวลานัดหมาย",
          message: (target.message ?? "").trim() || "อีกไม่นานจะถึงเวลานัดหมายของคุณแล้ว",
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        alert(data?.error ?? "บันทึกแจ้งเตือนไม่สำเร็จ");
        return;
      }

      setNotifications((prev) =>
        prev.map((n) => (n.id === activeNotiId ? { ...n, reminder_at: iso } : n))
      );

      await fetchReminders();

      setReminderOpen(false);
      setActiveNotiId(null);
    } catch (e) {
      console.error("saveReminder error:", e);
      alert("เกิดข้อผิดพลาดในการบันทึกแจ้งเตือน");
    }
  };

  const shown = useMemo(() => {
    return notifications
      .filter((n) => (tab === "inbox" ? n.is_deleted !== true : n.is_deleted === true))
      .slice(0, 50);
  }, [notifications, tab]);

  // ยกเลิกการเตรียมข้อมูลปฏิทินสำหรับ popup (เราไม่ใช้ popup แล้ว)

  return (
    <div className="w-full h-[70px] rounded-[25px] bg-[#f26522] px-8 flex items-center text-white shadow-md">
      {/* LEFT */}
      <div className="flex items-center gap-6">
      <div className="hidden md:block">
        <h2 className="text-base font-bold tracking-wide text-white">
          ENGI <span className="text-orange-100/80 font-normal">ADVISORY</span>
        </h2>
        <p className="text-[10px] text-orange-100/60 uppercase tracking-widest">Suranaree University</p>
      </div>
      
      {/* Divider เล็กๆ */}
      <div className="hidden md:block h-8 w-[1px] bg-white/20 mx-2" />
      
      <div className="text-sm font-medium text-white/90">
        ยินดีต้อนรับสู่ระบบนัดหมาย
      </div>
    </div>

      {/* RIGHT */}
        <div className="flex items-center gap-5 ml-auto">        
        {/* 📅 Calendar: คลิกแล้วไปหน้าปฏิทินทันที (ไม่มี popup) */}
        <div className="relative">
          <Link
            href={calendarPath}
            className="p-2.5 rounded-xl hover:bg-white/20 transition-all group relative cursor-pointer"
            title="ปฏิทิน"
          >
            <CalendarDays className="w-5 h-5 text-white/80 group-hover:text-white transition-transform" />
          </Link>
        </div>

        {/* 🔔 Bell + Popup */}
        <div className="relative">
          <button
            data-testid="noti-bell-btn"
            onClick={async () => {
              const next = !notiOpen;
              setNotiOpen(next);
              if (next) {
                await fetchNotifications();
                await fetchReminders();
              }
            }}
            className="p-2.5 rounded-xl hover:bg-white/20 transition-all group relative cursor-pointer"
            type="button"
          >
            <Bell className="w-5 h-5 text-white/80 group-hover:text-white group-hover:rotate-12 transition-all" />
            {unread > 0 && (
              <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 border-2 border-[#E96A26] text-[9px] font-bold flex items-center justify-center rounded-full animate-bounce shadow-md">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>

          {notiOpen && (
            <div className="absolute right-0 mt-3 w-[440px] z-50">
              <div className="bg-white/95 backdrop-blur rounded-2xl shadow-[0_20px_60px_-20px_rgba(0,0,0,0.35)] overflow-hidden border border-orange-100">
                {/* Header */}
                <div className="px-4 py-3 flex items-center justify-between border-b border-orange-100 bg-gradient-to-r from-orange-500 to-[#e96a26] text-white">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div className="leading-tight">
                      <div className="font-semibold">การแจ้งเตือน</div>
                      <div className="text-[11px] opacity-90">
                        {unread > 0 ? `ยังไม่อ่าน ${unread} รายการ` : "ไม่มีรายการที่ยังไม่อ่าน"}
                      </div>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setTab("inbox")}
                      className={`px-3 py-1.5 rounded-full border transition ${
                        tab === "inbox"
                          ? "bg-white text-orange-700 border-white/60 shadow-sm"
                          : "bg-white/10 text-white border-white/25 hover:bg-white/15"
                      }`}
                    >
                      กล่องข้อความ
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("trash")}
                      className={`px-3 py-1.5 rounded-full border transition ${
                        tab === "trash"
                          ? "bg-white text-orange-700 border-white/60 shadow-sm"
                          : "bg-white/10 text-white border-white/25 hover:bg-white/15"
                      }`}
                    >
                      ถังขยะ
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="max-h-[460px] overflow-auto">
                  {loadingNoti ? (
                    <div className="p-5 text-sm text-gray-600">
                      <div className="flex items-center gap-3">
                        <div className="w-5 h-5 rounded-full border-2 border-orange-200 border-t-orange-500 animate-spin" />
                        กำลังโหลด...
                      </div>
                    </div>
                  ) : shown.length === 0 ? (
                    <div className="p-6 text-sm text-gray-600">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600">
                          <Bell className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-800">
                            {tab === "inbox" ? "ยังไม่มีการแจ้งเตือน" : "ยังไม่มีการแจ้งเตือนในถังขยะ"}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            เมื่อมีการอนุมัติ/ขอเสนอเวลาใหม่ ระบบจะแจ้งเตือนที่นี่
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 space-y-2">
                      {shown.map((n, i) => {
                        const isAppt = n.appointment_id != null;

                        const appt = n.appt ?? null;
                        const apptDate = appt?.appointment_date;
                        const apptStart = appt?.start_time;
                        const apptEnd = appt?.end_time;

                        const topic = pickTopic(appt);
                        const category = pickCategory(appt);
                        const advisorName = pickAdvisorName(appt);
                        const officeRoom = pickOfficeRoom(appt);

                      
                        const statusText =
                          safeText(appt?.appointment_status?.status) ||
                          safeText(appt?.appointment_status?.status_code);
                    const ac = n.academic_calendar;
                    const isUniEvent = (n as any)?.event_type === "UNIEVENT";

                        const isUnread = n.is_read === false;

                        return (
                          <div
                            key={n.id != null ? `id-${n.id}` : `k-${n.created_at ?? "no-time"}-${i}`}
                            className={`group rounded-2xl border transition overflow-hidden ${
                              isUnread
                                ? "border-orange-200 bg-gradient-to-r from-orange-50 to-white"
                                : "border-gray-100 bg-white hover:bg-gray-50"
                            }`}
                          >
                            <div className={`h-1 w-full ${isUnread ? "bg-orange-500" : "bg-transparent"}`} />

                            <div className="px-4 py-3">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div
                                    className="text-sm font-semibold text-gray-900 min-w-0 truncate"
                                    title={(n.topic ?? "").trim()}
                                  >
                                    {(n.topic ?? "").trim() || "แจ้งเตือน"}
                                  </div>

                                  <div className="mt-1 text-xs text-gray-600 break-words">
                                    {(n.message ?? "").trim()}
                                  </div>
                                  {/* ✅ แสดงวัน/เวลา เฉพาะกิจกรรมมหาวิทยาลัย */} 
                                  {ac?.start_date_time ? (
                                    <div className="mt-2 text-[11px] text-gray-600">
                                      <div>
                                        <span className="font-semibold text-gray-900">วันจัดกิจกรรม:</span>{" "}
                                        {formatTimeThai(ac.start_date_time).slice(0, 10)}
                                      </div>
                                      <div>
                                        <span className="font-semibold text-gray-900">เวลาจัดกิจกรรม:</span>{" "}
                                        {formatTimeThai(ac.start_date_time).slice(-5)}
                                        {ac.end_date_time ? ` - ${formatTimeThai(ac.end_date_time).slice(-5)}` : ""}
                                      </div>
                                    </div>
                                  ) : null}

                                  <div className="mt-2 text-[11px] text-gray-500 flex items-center gap-2">
                                    <span className="inline-flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                                      แจ้งเตือนเมื่อ: {formatTimeThai(n.created_at)}
                                    </span>
                                  </div>

                                  {isAppt ? (
                                    <div className="mt-3 rounded-xl border border-orange-100 bg-orange-50/60 p-3">
                                      {n.appt_loading ? (
                                        <div className="text-[12px] text-gray-700 flex items-center gap-2">
                                          <div className="w-4 h-4 rounded-full border-2 border-orange-200 border-t-orange-500 animate-spin" />
                                          กำลังโหลดรายละเอียดการนัดหมาย...
                                        </div>
                                      ) : n.appt_error ? (
                                        <div className="text-[12px] text-red-600">{n.appt_error}</div>
                                      ) : appt ? (
                                        <div className="space-y-1 text-[12px] text-gray-800">
                                          {advisorName ? (
                                            <div>
                                              <span className="font-semibold text-gray-900">อาจารย์:</span>{" "}
                                              {advisorName}
                                            </div>
                                          ) : null}

                                          {(topic || category) ? (
                                            <div className="flex flex-wrap items-center gap-2">
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-orange-100 text-orange-700">
                                                <span className="font-semibold">หัวข้อ:</span> {topic || "-"}
                                              </span>
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-orange-100 text-orange-700">
                                                <span className="font-semibold">หมวด:</span> {category || "-"}
                                              </span>
                                            </div>
                                          ) : null}

                                          {(apptDate || apptStart || apptEnd) ? (
                                            <div className="text-gray-700 space-y-0.5">
                                              <div>
                                                <span className="font-semibold text-gray-900">วันที่นัดหมาย:</span>{" "}
                                                <span className="font-medium">
                                                  {apptDate ? formatTimeThai(apptDate).slice(0, 10) : "-"}
                                                </span>
                                              </div>

                                              <div>
                                                <span className="font-semibold text-gray-900">เวลาที่นัดหมาย:</span>{" "}
                                                <span className="font-medium text-gray-800">
                                                  {apptStart ? formatTimeThai(apptStart).slice(-5) : "-"}
                                                  {apptEnd ? ` - ${formatTimeThai(apptEnd).slice(-5)}` : ""}
                                                </span>
                                              </div>
                                            </div>
                                          ) : null}

                                          {officeRoom ? (
                                            <div className="text-gray-700">
                                              <span className="font-semibold text-gray-900">ห้องที่นัดหมาย:</span>{" "}
                                              <span className="font-medium text-gray-800">{officeRoom}</span>
                                            </div>
                                          ) : null}

                                          {statusText ? (
                                            <div className="text-gray-700">
                                              <span className="font-semibold text-gray-900">สถานะ:</span>{" "}
                                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white border border-orange-100 text-orange-700">
                                                {statusText}
                                              </span>
                                            </div>
                                          ) : null}

                                          {safeText(appt.description) ? (
                                            <div className="text-gray-600">
                                              <span className="font-semibold text-gray-900">รายละเอียด:</span>{" "}
                                              {safeText(appt.description)}
                                            </div>
                                          ) : null}
                                        </div>
                                      ) : (
                                        <div className="text-[12px] text-gray-600">ไม่มีรายละเอียดการนัดหมาย</div>
                                      )}
                                    </div>
                                  ) : null}

                                  {n.reminder_at ? (
                                    <div className="mt-2 text-[11px] inline-flex items-center gap-2 text-orange-700 bg-orange-50 border border-orange-100 rounded-full px-3 py-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                                      จะเตือนอีกครั้ง: {formatTimeThai(n.reminder_at)}
                                    </div>
                                  ) : null}
                                </div>

                                {/* RIGHT: actions */}
                                <div className="flex flex-col items-end gap-2 shrink-0">
                                  {tab === "inbox" ? (
                                    <>
                                      {n.id != null ? (
                                        <button
                                          type="button"
                                          className={`text-[11px] px-3 py-1.5 rounded-full border transition whitespace-nowrap text-black ${
                                            n.is_read
                                              ? "border-green-200 bg-green-50 hover:bg-green-100"
                                              : "border-orange-200 bg-orange-100 hover:bg-orange-200"
                                          }`}
                                          onClick={() => toggleRead(n.id!)}
                                        >
                                          {n.is_read ? "อ่านแล้ว" : "ทำเครื่องหมายว่าอ่านแล้ว"}
                                        </button>
                                      ) : null}

                                      {isAppt && n.id != null ? (
                                        <button
                                          type="button"
                                          className="text-[11px] px-3 py-1.5 rounded-full bg-orange-500 text-white hover:bg-orange-600 shadow-sm transition whitespace-nowrap"
                                          onClick={() => openReminderModal(n)}
                                        >
                                          ตั้งค่าแจ้งเตือน
                                        </button>
                                      ) : null}

                                      {n.id != null ? (
                                        <button
                                          type="button"
                                          className="text-[11px] px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 transition text-black whitespace-nowrap"
                                          onClick={() => deleteNoti(n.id!)}
                                        >
                                          ลบ
                                        </button>
                                      ) : null}
                                    </>
                                  ) : (
                                    <>
                                      {n.id != null ? (
                                        <button
                                          type="button"
                                          className="text-[11px] px-3 py-1.5 rounded-full bg-orange-500 text-white hover:bg-orange-600 shadow-sm transition whitespace-nowrap"
                                          onClick={() => restoreNoti(n.id!)}
                                        >
                                          กู้คืน
                                        </button>
                                      ) : null}
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="px-4 py-3 border-t border-orange-100 bg-white">
                  <div className="text-[11px] text-gray-500">
                    Tip: คลิก “อ่านแล้ว/ยังไม่อ่าน” เพื่อจัดการรายการ • ตั้งเตือนซ้ำได้เฉพาะรายการนัดหมาย
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="flex items-center gap-3 bg-white/10 rounded-full px-3 py-1">
          <div className="text-xs leading-tight">
            <div className="font-semibold">{displayId}</div>
            <div className="text-[10px] opacity-80">{displayRole}</div>
          </div>
          <div className="w-9 h-9 rounded-full overflow-hidden bg-gray-200">
            {profileImage ? (
              <img
                src={profileImage}
                alt="Profile"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <User size={20} className="text-slate-300 m-auto mt-3" />
            )}
          </div>
        </div>
      </div>

      {/* Modal ตั้งเตือนซ้ำ */}
      {reminderOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="w-full max-w-[460px] bg-white rounded-3xl shadow-[0_30px_90px_-40px_rgba(0,0,0,0.45)] overflow-hidden border border-orange-100">
            <div className="px-6 py-5 border-b border-orange-100 bg-gradient-to-r from-orange-500 to-[#e96a26] text-white">
              <div className="font-semibold text-base">ตั้งค่าแจ้งเตือนก่อนวันนัด</div>
              <div className="text-[12px] opacity-90 mt-1">เลือกวันและเวลาเพื่อให้ระบบแจ้งเตือนอีกครั้ง</div>
            </div>

            <div className="px-6 py-5">
              <label className="block text-sm font-medium text-gray-800 mb-2">วันและเวลาแจ้งเตือน</label>

              <input
                type="datetime-local"
                className="w-full border border-orange-200 rounded-2xl px-4 py-3 text-sm
                bg-white text-black
                outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-300 transition
                [color-scheme:light]"
                value={reminderInput}
                onChange={(e) => setReminderInput(e.target.value)}
              />

              <div className="mt-3 text-[11px] text-gray-500">
                ระบบจะบันทึกเป็นเวลาในเครื่องของผู้ใช้ และส่งเป็น ISO ไปยัง backend
              </div>
            </div>

            <div className="px-6 py-5 border-t border-orange-100 flex justify-end gap-2 bg-orange-50/40">
              <button
                type="button"
                className="px-4 py-2 rounded-full text-sm bg-white border border-gray-200 hover:bg-gray-50 transition text-black"
                onClick={closeReminder}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                className="px-5 py-2 rounded-full text-sm bg-orange-500 text-white hover:bg-orange-600 shadow-sm transition"
                onClick={saveReminder}
              >
                บันทึก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
