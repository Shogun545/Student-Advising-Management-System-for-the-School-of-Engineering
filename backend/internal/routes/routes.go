package routes

import (
	"github.com/gin-gonic/gin"

	"backend/internal/ws"
)

// ฟังก์ชันรวม route ทั้งหมด
func SetupRoutes(r *gin.Engine) {
	hub := ws.NewNotificationHub()

	// ลำดับไหนก่อนหลังก็ได้ แต่เพื่อความชัดก็ตามนี้
	SetupAuthRoutes(r)    // /api/auth/login (ไม่ต้อง login)
	SetupStudentRoutes(r) // /api/student/me/profile (ต้อง login)
	SetupAdvisorRoutes(r) // /api/advisor/me/profile (ต้อง login)
	// SetupAppointmentRoutes(r)  // /api/appointments/... (ต้อง login)
	SetupAdminRoutes(r,hub)
	SetupMasterRoutes(r)
	SetupBookingRoutes(r,hub) // /api/bookings (Booking) (ต้อง login)

	// Notification + WebSocket
	SetupNotificationRoutes(r, hub)

	// Reminder (ตั้งค่าแจ้งเตือนล่วงหน้า)
	SetupReminderRoutes(r, hub)

	//SetupNotificationRoutes(r)
	//SetupReminderRoutes(r)
	//SetupUniversityEventRoutes(r)

	SetupReportRoutes(r)
	SetupReportStatusRoutes(r)
	SetupReportTopicRoutes(r)

	SetupFAQRoutes(r)
	SetupTeacherFAQRoutes(r)

}
