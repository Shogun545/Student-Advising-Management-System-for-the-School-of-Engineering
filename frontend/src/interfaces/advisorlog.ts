export interface AdvisorLogInterface {
  ID?: number;

  /* ---------- Relation ---------- */
  AppointmentID?: number;

  /* ---------- Main Content ---------- */
  Title?: string;
  Body?: string;

  /* ---------- Status ---------- */
  Status?: AdvisorLogStatus;
  RequiresReport?: boolean;

  /* ---------- Files (comma-separated from backend) ---------- */
  FileName?: string; // "a.pdf,b.jpg"
  FilePath?: string; // "uploads/uuid1.pdf,uploads/uuid2.png"

  /* ---------- Timestamps ---------- */
  CreatedAt?: string;
  UpdatedAt?: string;
}

export type AdvisorLogStatus =
  | "Draft"
  | "PendingReport"
  | "Completed";

// src/interfaces/advisor-log.interface.ts

export type LogStatus = "Draft" | "PendingReport" | "Completed" | string;

export interface AdvisorLogItem {
  id: number;
  appointmentId?: number;
  title?: string;
  body?: string;
  status?: LogStatus;
  requiresReport?: boolean;
  fileName?: string;
  filePath?: string;
  createdAt?: string;
  updatedAt?: string;
  advisorName?: string;
}

/* =========================
   Normalized Types (for UI)
========================= */
export interface AppointmentNorm {
  id: number;
  topic?: string;
  startAt?: string;
  student: {
    sutId?: string;
    fullName?: string;
  };
}

export interface AdvisorLogNorm {
  id: number;
  appointmentId: number;
  status: LogStatus;
  requiresReport: boolean;
  fileName?: string;
  filePath?: string;
  createdAt?: string;
}

export interface CardData {
  appointment: AppointmentNorm;
  advisorLog: AdvisorLogNorm | null;
}