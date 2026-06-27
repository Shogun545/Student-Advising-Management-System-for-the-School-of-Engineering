import { FAQItem, CreateFAQPayload, UpdateFAQPayload } from "@/src/interfaces/faq";
import { apiClient } from "./apiclient";

// READ
export async function getFAQs(): Promise<FAQItem[]> {
  const res = await apiClient.get("/api/faqs");
  return res.data;
}

export async function getMyFAQs(): Promise<FAQItem[]> {
  const res = await apiClient.get("/api/teacher/faqs");
  return res.data || [];
}

// WRITE

// CREATE
export async function createFAQ(payload: CreateFAQPayload) {
  const res = await apiClient.post("/api/teacher/faqs", payload);
  return res.data;
}

// UPDATE
export async function updateFAQ(id: number, payload: UpdateFAQPayload) {
  const res = await apiClient.put(`/api/teacher/faqs/${id}`, payload);
  return res.data;
}

// DELETE (Hide)
export async function deleteFAQ(id: number) {
  const res = await apiClient.delete(`/api/teacher/faqs/${id}`);
  return res.data;
}

export async function getTopics(): Promise<Topic[]> {
  const res = await apiClient.get("/api/topics");
  return res.data || [];
}

export interface Topic {
  id: number;
  topic: string;
}