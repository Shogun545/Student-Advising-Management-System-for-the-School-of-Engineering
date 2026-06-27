export interface ReportFeedbackInterface {
  ID: number;
  Body: string;
  CreatedAt?: string; // RFC3339
}

export interface ProgressReportInterface {
  ID: number;
  AdvisorLogsID: number;
  Body: string;
  Status: string;

  FileName?: string;
  FilePath?: string;
  CreatedAt?: string;

  Feedbacks?: ReportFeedbackInterface[];
}

export type CreateReportDTO = {
  advisor_logs_id: number;
  body: string;
  file?: File;
};
