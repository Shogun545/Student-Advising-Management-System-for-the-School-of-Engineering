import { apiClient } from "@/src/services/http/apiclient";

/* =======================
   Summary
======================= */
export async function getReportSummary() {
  const res = await apiClient.get("/api/report/summary");
  return res.data;
}

/* =======================
   Get all reports
======================= */
export async function getReports() {
  const res = await apiClient.get("/api/reports");
  return res.data;
}

/* =======================
   Get report by id
======================= */
export async function getReportById(id: number) {
  const res = await apiClient.get(`/api/reports/${id}`);
  return res.data;
}

/* =======================
   Update report status
======================= */
export async function updateReportStatus(
  id: number,
  statusId: number
) {
  const res = await apiClient.put(`/api/reports/${id}`, {
    report_status_id: statusId,
  });
  return res.data;
}

/* =======================
   Get report topics
======================= */
export async function getReportTopics() {
  const res = await apiClient.get("/api/report-topics");
  return res.data;
}

/* =======================
   Create report
======================= */
export async function createReport(payload: {
  title: string;
  description: string;
  report_topic_id: number;
}) {
  const res = await apiClient.post("/api/reports", payload);
  return res.data;
}
