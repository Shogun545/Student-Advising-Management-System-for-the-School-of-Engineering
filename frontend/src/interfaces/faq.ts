// ===== FAQ Item (ใช้กับ list / card) =====
export interface FAQItem {
  id: number;
  question: string;
  answer: string;
  teacher_name: string;
  topic_id: number;
  topic_name: string;
  status: string;      // "Draft" | "Published" | "Hidden"
  view_count: number;
  is_pinned: boolean;
  updated_at: string
  
}

// ===== Response: FAQ List =====
export interface FAQListResponse {
  data: FAQItem[];
}

// ===== Create FAQ (Teacher) =====
export interface CreateFAQPayload {
  question: string;
  answer: string;
  topic_id: number;
  is_pinned: boolean;
  status: string;
}

// ===== Update FAQ (Teacher) =====
export interface UpdateFAQPayload {
  question?: string;
  answer?: string;
  status?: string;
  is_pinned?: boolean;
  topic_id?: number;
}

export interface Topic {
  id: number;
  topic: string;
}