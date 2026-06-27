package routes

import (
	"backend/config"
	"backend/internal/app/controller"
	"backend/internal/app/repository"
	"backend/internal/middlewares"
	 "backend/internal/service/academiccalendar"// หรือ backend/internal/app/service แล้วแต่โครงสร้างจริง
	"backend/internal/service/adminprofile"     // ใช้แพ็กเกจ service ของ admin
	"github.com/gin-gonic/gin"
	notificationSvc "backend/internal/service/notification"
	"backend/internal/ws"
	semService "backend/internal/service/semesters"
)

func SetupAdminRoutes(r *gin.Engine, hub *ws.NotificationHub) {
	// 1. เชื่อมต่อ Database
	db := config.DB()
	notiRepo := repository.NewNotificationRepository(db)
	notiSvc := notificationSvc.NewNotificationService(notiRepo, hub)
	userRepo := repository.NewUserRepository(db)

	// 2. Initialize Dependency Injection (เรียงลำดับการส่งต่อ)
	academicRepo := repository.NewAcademicCalendarRepository(db)
	notiRepo = repository.NewNotificationRepository(db)

academicService := service.NewAcademicCalendarService(
	academicRepo,
	notiRepo,
)
	academicCtrl := controller.NewAcademicCalendarController(academicService,notiSvc,userRepo)

	adminRepo := repository.NewAdminProfileRepositoryImpl(db)
	adminSvc := adminprofile.NewAdminProfileService(adminRepo, db)
	adminCtrl := controller.NewAdminProfileController(adminSvc)

	semRepo := repository.NewSemesterRepository(db)
    semSvc := semService.NewSemesterService(semRepo)
    semCtrl := controller.NewSemesterController(semSvc)

	


	// 3. สร้าง Group Route
	api := r.Group("/api")
	api.GET("/holidays", academicCtrl.GetHolidaysByYear)

	api.Use(middlewares.AuthMiddleware())
	{
		api.POST("/events", academicCtrl.CreateEvent)
		api.PUT("/events/:id", academicCtrl.UpdateEvent)
		api.DELETE("/events/:id", academicCtrl.DeleteEvent)

		//semester routes
		api.GET("/admin/semesters", semCtrl.GetAll)      
        api.POST("/admin/semesters", semCtrl.Create)
        api.PUT("/admin/semesters/:id", semCtrl.Update)
        api.DELETE("/admin/semesters/:id", semCtrl.Delete)
        api.PATCH("/admin/semesters/:id/set-current", semCtrl.SetCurrent)

		api.GET("/admin/me/profile", adminCtrl.GetMyAdminProfile)
		api.PUT("/admin/me/profile", adminCtrl.UpdateMyAdminProfile)

		//NEW: Admin Management Endpoints
		api.GET("/admin/users", adminCtrl.GetManagedUsers)        // เพิ่มตรงนี้
		api.GET("/admin/users/:sut_id", adminCtrl.GetUserBySutID) // ดึงรายละเอียดผู้ใช้รายคน
		api.GET("/admin/majors", adminCtrl.GetMajors)             // ดึงรายการสาขาวิชา
		// เส้นทางสำหรับ Admin (ใช้ระงับบัญชี - LOGIN ไม่ได้)
		api.PUT("/admin/users/:sut_id/status", adminCtrl.UpdateUserAccountStatus) 
		// เส้นทางสำหรับ Advisor (ใช้หยุดรับนัด - แต่ยัง LOGIN ได้ปกติ)
		api.PUT("/advisor/me/availability", adminCtrl.UpdateAdvisorAvailability)
		api.GET("/admin/users/:sut_id/created-date", adminCtrl.GetUserCreatedDate)
		api.PUT("/admin/users/:sut_id", adminCtrl.UpdateUser) // อัปเดตข้อมูลผู้ใช้ที่ Admin ดูแล

		api.DELETE("/admin/users/:sut_id", adminCtrl.DeleteUser) // ลบผู้ใช้ที่ Admin ดูแล

		

	}
}
