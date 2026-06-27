package dto

import (
	"time"
)

// ===== CREATE =====
type CreateFAQRequest struct {
	Question string `json:"question" valid:"required"`
	Answer   string `json:"answer" valid:"required"`
	TopicID  uint   `json:"topic_id" valid:"required"`
	Status   string `json:"status"`
	IsPinned *bool  `json:"is_pinned"`
}

// ===== UPDATE =====
type UpdateFAQRequest struct {
	Question string `json:"question"`
	Answer   string `json:"answer"`
	Status   string `json:"status"`
	TopicID  uint   `json:"topic_id"`
	IsPinned *bool  `json:"is_pinned"`
}

// ===== RESPONSE =====
type FAQResponse struct {
	ID       uint   `json:"id"`
	Question string `json:"question"`
	Answer   string `json:"answer"`
	TeacherName string `json:"teacher_name"`
	TopicID   uint   `json:"topic_id"`
	TopicName string `json:"topic_name"`
	Status    string    `json:"status"`
	ViewCount uint      `json:"view_count"`
	IsPinned  bool      `json:"is_pinned"`
	UpdatedAt time.Time `json:"updated_at"`
}
