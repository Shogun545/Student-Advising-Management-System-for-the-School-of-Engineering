package dto

// รับข้อมูลจาก Frontend (Flat Structure)
type CreateAvailabilityRequest struct {
	Day          string `json:"day"`         // "จันทร์", "2024-02-20"
	StartTime    string `json:"start_time"`  // "09:00"
	EndTime      string `json:"end_time"`    // "12:00"
	CourseCode   string `json:"course_code"`
	CourseName   string `json:"course_name"` // ใช้เป็น Subjects
	Room         string `json:"room"`        // ใช้เป็น Description
	Type         string `json:"type"`        // "lecture", "lab", ...
	Term         int    `json:"term"`        // เทอมการศึกษา
	AcademicYear string `json:"academic_year"` // ✅ [เพิ่ม] ปีการศึกษา
}

// ส่งข้อมูลกลับ Frontend
type AvailabilityResponse struct {
	ID           uint   `json:"id"`
	Day          string `json:"day"`           // "จันทร์"
	Date         string `json:"date"`          // "2025-01-01"
	IsRecurring  bool   `json:"is_recurring"`
	StartTime    string `json:"start_time"`
	EndTime      string `json:"end_time"`
	CourseCode   string `json:"course_code"`
	CourseName   string `json:"course_name"`
	Room         string `json:"room"`
	Type         string `json:"type"`
	Term         int    `json:"term"`
	AcademicYear string `json:"academic_year"` // ✅ [เพิ่ม]
}