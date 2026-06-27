package routes

import (
	"backend/config"
	"backend/internal/app/controller"
	"backend/internal/app/repository"
	"backend/internal/middlewares"
	academiccalendar "backend/internal/service/academiccalendar"
	appointmentSvc "backend/internal/service/appointment"
	notificationSvc "backend/internal/service/notification"
	"backend/internal/ws"

	"github.com/gin-gonic/gin"
)

func SetupBookingRoutes(r *gin.Engine, hub *ws.NotificationHub) {
	db := config.DB()
	notiRepo := repository.NewNotificationRepository(db)
	notiSvc := notificationSvc.NewNotificationService(notiRepo, hub)
	repo := repository.NewAppointmentRepository(db)
	// academic calendar service (for holiday checks)
	academicRepo := repository.NewAcademicCalendarRepository(db)
	academicSvc := academiccalendar.NewAcademicCalendarService(academicRepo, notiRepo)
	svc := appointmentSvc.NewAppointmentService(repo, db, notiSvc, academicSvc)
	ctrl := controller.NewAppointmentController(svc)

	api := r.Group("/api")
	api.Use(middlewares.AuthMiddleware())
	{
		// --- ส่วนของนักศึกษา (Student) ---
		// [GET] ดึงรายชื่ออาจารย์ทั้งหมดมาแสดงในหน้าเลือกอาจารย์
		api.GET("/advisors", ctrl.GetAdvisors)
		// [GET] ดึงหมวดหมู่การนัดหมาย (เช่น วิชาการ, สหกิจ)
		api.GET("/categories", ctrl.GetCategories)
		// [GET] ดึงหัวข้อตามหมวดหมู่ (เลือกหมวดหมู่ก่อน แล้วค่อยดึงหัวข้อมาโชว์)
		api.GET("/topics", ctrl.GetTopics)
		// [GET] ดึงช่วงเวลาที่ว่างของอาจารย์รายคนในวันที่ระบุ (ใช้เช็คว่ากี่โมงว่างบ้าง)
		api.GET("/advisor/:id/slots", ctrl.GetAvailableSlots)
		// [GET] ดึงข้อมูลโปรไฟล์ของตัวนักศึกษาเอง (ชื่อ, รหัสนักศึกษา, สาขา)
		api.GET("/me", ctrl.GetStudentProfile)
		// [POST] บันทึกการจองนัดหมายใหม่ (ส่งข้อมูลจากฟอร์มจองมาที่นี่)
		api.POST("/appointments", ctrl.CreateAppointment)
		// [GET] ดึงรายการนัดหมายทั้งหมดที่ตัวเรา (นักศึกษา) เคยจองไว้
		api.GET("/myappointments", ctrl.GetMyAppointments)
		// [PATCH] ยกเลิกการนัดหมาย (ใช้ตอนนักศึกษาเปลี่ยนใจขอยกเลิกเอง)
		api.PATCH("/appointments/:id/cancel", ctrl.CancelAppointment)

		// --- ส่วนของอาจารย์ (Advisor) ---
		// [GET] ดึงนัดหมายที่มีคนจองเข้ามาหาอาจารย์ (แสดงใน Dashboard ของอาจารย์)
		api.GET("/advisor/appointments", ctrl.GetIncomingAppointments)
		api.POST("/advisor/appointments/:id/approve", ctrl.ApproveAppointment)
		api.GET("/appointments/:id", ctrl.GetAppointmentById)

		// [POST] เสนอเวลาใหม่ (Advisor ส่งวัน/เวลาใหม่)

		// ✅ [POST] กดปุ่มเดียว แจ้งเตือนให้นักศึกษาเสนอเวลาใหม่ (ไม่มี body)
		api.POST("/advisor/appointments/:id/request-reschedule", ctrl.RequestRescheduleByAdvisor)

		// --- Student: นักศึกษาเป็นคนเสนอเวลาใหม่ (มี body)
		// api.POST("/student/appointments/:id/reschedule", ctrl.RescheduleByStudent)
		
		// เปลี่ยนจาก .POST เป็น .PATCH
		api.PATCH("/student/appointments/:id/reschedule", ctrl.RescheduleByStudent)
		//Complete appointment
		api.POST("/advisor/appointments/:id/complete", ctrl.CompleteAppointment)

		// --- ส่วนของแอดมิน (Admin) ---
		// [POST] เพิ่มช่วงเวลามาตรฐาน (เช่น เพิ่ม Slot 09:00 - 09:30 เข้าไปในระบบ)
		api.POST("/admin/time-slots", ctrl.AdminCreateSlot)
		// [DELETE] ลบช่วงเวลามาตรฐานที่ไม่ต้องการออก
		api.DELETE("/admin/time-slots/:id", ctrl.AdminDeleteSlot)
		api.GET("/admin/time-slots", ctrl.AdminGetSlots)
		api.POST("/admin/time-slots/generate", ctrl.AdminGenerateSlots)

		// ใช้ Controller ตัวเดิมที่มีอยู่ได้เลย
		api.GET("/majors", ctrl.GetMajors)
	}
}
