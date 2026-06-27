export interface Report {
  ID?: number;
  topic?: string;
  description?: string;
  createdAt?: string;
  report_by_id?: number;
  report_status_id?: number;
  report_topic_id?: number;
  report_image?: number;
}



export interface ReportInterface {
  description: string;
  report_topic?: number;
  report_by?: number;
  report_status?: number;
  report_image?: number;
}
