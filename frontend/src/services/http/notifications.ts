// src/services/http/notification.ts

export type NotificationItem = {
  id?: number;
  topic?: string;
  message?: string;
  is_read?: boolean;
  created_at?: string;

  appointment_id?: number | null;
  academic_calendar_id?: number | null;
};

function wsBase() {
  if (typeof window === "undefined") return "";
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${window.location.host}`;
}

// ✅ ต้องชี้ไป backend จริงเท่านั้น (กันชน mock แบบ 100%)
function apiBase(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!base) {
    throw new Error(
      "Missing NEXT_PUBLIC_API_URL. Please set it in frontend .env.local เช่น NEXT_PUBLIC_API_URL=http://localhost:8080 แล้ว restart/rebuild frontend"
    );
  }
  return base.replace(/\/+$/, "");
}

function apiUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
) {
  const base = apiBase();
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

export async function listNotifications(token: string, limit = 20) {
  const url = apiUrl("/api/notifications", { limit });

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`listNotifications failed: ${res.status} ${t}`);
  }

  return (await res.json()) as NotificationItem[];
}

export function connectNotificationWS(token: string) {
  // WS วิ่งผ่าน host เดิม (nginx reverse proxy /ws -> backend)
  const url = `${wsBase()}/ws/notifications?token=${encodeURIComponent(token)}`;
  return new WebSocket(url);
}
