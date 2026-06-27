package dto

import "mime/multipart"

type CreateProgressReportRequest struct {
	AdvisorLogsID uint                  `form:"advisor_logs_id" binding:"required"`
	Body          string                `form:"body" binding:"required"`
	File          *multipart.FileHeader `form:"file"` // Optional
}

type ReviewProgressReportRequest struct {
	Status   string `json:"status" binding:"required,oneof='Completed' 'Need Revision'"`
	Feedback string `json:"feedback"`
}

type ProgressReportResponse struct {
	ID            uint                     `json:"id"`
	AdvisorLogsID uint                     `json:"advisor_logs_id"`
	Body          string                   `json:"body"`
	Status        string                   `json:"status"`

	FileName  string `json:"file_name,omitempty"`
	FilePath  string `json:"file_path,omitempty"`
	CreatedAt string `json:"created_at"`

	Feedbacks []ReportFeedbackResponse `json:"feedbacks,omitempty"`
}

type ReportFeedbackResponse struct {
	ID        uint   `json:"id"`
	Body      string `json:"body"`
	CreatedAt string `json:"created_at"`
}

type UpdateProgressReportInput struct {
	Body string                `form:"body"` 
	File *multipart.FileHeader `form:"file"` 
}