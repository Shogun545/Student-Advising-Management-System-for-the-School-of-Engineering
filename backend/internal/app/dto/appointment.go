package dto

// ข้อมูลอาจารย์ที่จะส่งไปให้นักศึกษาเลือกใน Dropdown
type AdvisorResponse struct {
	ID           uint   `json:"id"`
	Prefix       string `json:"prefix"`
	FirstName    string `json:"first_name"`
	LastName     string `json:"last_name"`
	Major        string `json:"major"`
	ProfileImage string `json:"profile_image"`
	OfficeRoom   string `json:"officeRoom,omitempty"`
	Specialties  string `json:"specialties,omitempty"`
	IsActive     bool   `json:"is_active"`
}

type StudentResponse struct {
	ID        uint   `json:"id"`
	SutID     string `json:"sut_id"`
	Prefix    string `json:"prefix"`
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
	Major     string `json:"major"`
}

type CategoryResponse struct {
	ID       uint   `json:"id"`
	Category string `json:"category"`
}

type TopicResponse struct {
	ID          uint   `json:"id"`
	Topic       string `json:"topic"`
	Description string `json:"description"`
	CategoryID  uint   `json:"category_id"`
}

type AdvisorSlotsResponse struct {
	AdvisorID uint               `json:"advisor_id"`
	Prefix    string             `json:"prefix"`
	FirstName string             `json:"first_name"`
	LastName  string             `json:"last_name"`
	Date      string             `json:"date"`
	Slots     []TimeSlotResponse `json:"slots"`
}

type TimeSlotResponse struct {
	StartTime string `json:"start_time"` // "09:00"
	EndTime   string `json:"end_time"`   // "10:00"
	Available bool   `json:"available"`  // true = กดจองได้, false = ติดสอน(ปุ่มเทา)
	Count     int    `json:"count"`      // จำนวนคนที่จองไปแล้วใน slot นี้
	Reason    string `json:"reason"`     // "ว่าง", "ติดสอน", "มีคนจองแล้ว 2 คิว"
}

type CreateAppointmentRequest struct {
	AdvisorID      uint     `json:"advisor_id" binding:"required"`
	TopicID        uint     `json:"topic_id" binding:"required"`
	CategoryID     uint     `json:"category_id" binding:"required"`
	Date           string   `json:"date" binding:"required"`       // รูปแบบ "2025-12-29"
	StartTime      string   `json:"start_time" binding:"required"` // รูปแบบ "13:00"
	EndTime        string   `json:"end_time" binding:"required"`   // รูปแบบ "13:30"
	Description    string   `json:"description"`
	AttachmentURLs []string `json:"attachment_urls"`
}

type AppointmentSummaryResponse struct {
	AppointmentID uint     `json:"appointment_id"`
	AdvisorName   string   `json:"advisor_name"`
	Date          string   `json:"date"`
	TimeSlot      string   `json:"time_slot"` // เช่น "13:00 - 13:30"
	Topic         string   `json:"topic"`
	Status        string   `json:"status"`
	Attachments   []string `json:"attachments,omitempty"`
}

type MyAppointmentResponse struct {
	ID                  uint     `json:"id"`
	AdvisorName         string   `json:"advisor_name"`
	AdvisorImage        string   `json:"advisor_image"`
	Topic               string   `json:"topic"`
	Category            string   `json:"category"`
	Date                string   `json:"date"`
	TimeSlot            string   `json:"time_slot"`
	Status              string   `json:"status"`
	AppointmentStatusID uint     `json:"appointment_status_id"` // เพิ่มฟิลด์นี้สำหรับใช้เช็ค ID 1, 2, 3, 4
	Description         string   `json:"description"`
	AttachmentURLs      []string `json:"attachment_urls,omitempty"`
}

type AdvisorIncomingAppointmentResponse struct {
	AppointmentID       uint     `json:"appointment_id"`
	SutID               string   `json:"sut_id"`
	StudentName         string   `json:"student_name"` // ชื่อ-นามสกุล นักศึกษา
	StudentImage        string   `json:"student_image"`
	Major               string   `json:"major"`
	Topic               string   `json:"topic"`
	Category            string   `json:"category"`
	Date                string   `json:"date"`      // "2025-12-29"
	TimeSlot            string   `json:"time_slot"` // "13:00 - 13:30"
	Description         string   `json:"description"`
	Status              string   `json:"status"`
	AppointmentStatusID uint     `json:"appointment_status_id"`
	AttachmentURLs      []string `json:"attachment_urls"`
}

type CreateTimeSlotRequest struct {
	StartTime string `json:"start_time" binding:"required"` // "09:00"
	EndTime   string `json:"end_time" binding:"required"`   // "09:30"
}

type MajorResponse struct {
	ID    uint   `json:"id"`
	Major string `json:"major"`
}

type StandardSlotResponse struct {
    ID          uint   `json:"id"`
    StartTime   string `json:"start_time"`
    EndTime     string `json:"end_time"`
    StartMinute int    `json:"start_minute"`
    EndMinute   int    `json:"end_minute"`
}

type AutoGenerateSlotsRequest struct {
    StartWork    string `json:"start_work" binding:"required"`    // เช่น "09:00"
    EndWork      string `json:"end_work" binding:"required"`      // เช่น "16:00"
    IntervalMins int    `json:"interval_mins" binding:"required"` // เช่น 30 หรือ 60
}