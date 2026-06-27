/**
 * Auth Utilities
 */

import { decodeJwtPayload } from "./formatters";

/**
 * ดึง Advisor ID จาก JWT token ใน localStorage
 */
export function getAdvisorIdFromToken(): number | null {
    if (typeof window === "undefined") return null;

    const token = window.localStorage.getItem("token") || "";
    if (!token) return null;

    try {
        const payload = decodeJwtPayload(token);
        return Number(payload?.user_id) || null;
    } catch {
        return null;
    }
}

/**
 * ดึง User Role จาก JWT token
 */
export function getUserRoleFromToken(): string | null {
    if (typeof window === "undefined") return null;

    const token = window.localStorage.getItem("token") || "";
    if (!token) return null;

    try {
        const payload = decodeJwtPayload(token);
        return payload?.role || null;
    } catch {
        return null;
    }
}
