// Format วันที่ภาษาไทย
export function formatDate(s?: string) {
  if (!s) return "";
  try {
    return new Date(s).toLocaleString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return s;
  }
}

// แยกชื่อไฟล์จาก CSV
export function splitCsv(s?: string) {
  if (!s) return [];
  return s.split(",").map((x) => x.trim()).filter(Boolean);
}

// --- JWT Helper (Simplified) ---
export function decodeJwtPayload(token: string): any | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

// Helper เลือกค่าจาก Object
export function pick<T>(obj: any, keys: string[], fallback: T): T {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null) return v as T;
  }
  return fallback;
}

// Safe number conversion
export const toNum = (v: any): number =>
  Number.isFinite(Number(v)) ? Number(v) : 0;

// Format วันที่แบบไทย (ปี 2 หลัก) รองรับ Safari
export function formatDateTimeThai(s?: string): string {
  if (!s) return "-";

  // แปลง Space เป็น T เพื่อให้เป็น ISO Format (Safari compatibility)
  const safeDateStr = s.includes("T") ? s : s.replace(" ", "T");

  const d = new Date(safeDateStr);
  if (Number.isNaN(d.getTime())) return "-";

  return d.toLocaleString("th-TH", {
    year: "2-digit",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}