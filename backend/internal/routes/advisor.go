package routes

import (
	"backend/config"
	"backend/internal/app/controller"
	"backend/internal/app/repository"
	"backend/internal/middlewares"
	"backend/internal/service/advisorlog"
	"backend/internal/service/advisorprofile"
	advisor_availability "backend/internal/service/advisornonavailability"
	"github.com/gin-gonic/gin"
	"backend/internal/service/progressreport"
)

func SetupAdvisorRoutes(r *gin.Engine) {
	db := config.DB()

	repo := repository.NewAdvisorProfileRepository(db)
	svc := advisorprofile.NewAdvisorProfileService(repo, db)
	profileCtrl := controller.NewAdvisorProfileController(svc)
	logSvc := advisorlog.New(db, "uploads")
	logCtrl := controller.NewAdvisorLogController(logSvc)
	progReportSvc := progressreport.NewProgressReportService(db)
	reportCtrl := controller.NewProgressReportController(progReportSvc)

	scheduleRepo := repository.NewAdvisorAvailabilityRepository(db)
	scheduleSvc := advisor_availability.NewAdvisorAvailabilityService(scheduleRepo)
	scheduleCtrl := controller.NewAdvisorAvailabilityController(scheduleSvc)

	api := r.Group("/api")
	api.Use(middlewares.AuthMiddleware())

	api.GET("/advisor/me/profile", profileCtrl.GetMyAdvisorProfile)
	api.PUT("/advisor/me/profile", profileCtrl.UpdateMyAdvisorProfile)
	api.GET("/advisor/me/students", profileCtrl.GetMyStudents)
	api.GET("/advisor/me/students/:sut_id", profileCtrl.GetStudentBySutID)

	// -------------------------
	// Advisor Logs (เรียงถูกต้อง)
	// -------------------------
	api.GET("/advisor_logs", logCtrl.ListAll)
	api.POST("/advisor_logs", logCtrl.Create)
	api.GET("/advisor_logs/by_student/:student_id", logCtrl.ListByStudent)
	api.PATCH("/advisor_logs/:id", logCtrl.UpdateStatus)
	api.GET("/advisor_logs/:id", logCtrl.GetByID)
	api.PATCH("/advisor_logs/:id/edit", logCtrl.Update)
	api.GET("/advisor_logs/:id/files/:index", logCtrl.DownloadFile)

	// -------------------------
	// Report & Feedback
	// -------------------------
	api.PATCH("/progress_reports/:id/review", reportCtrl.Review)

	// -------------------------
	// ✅ Advisor Non-Availability Routes
	// -------------------------
	api.GET("/advisor/me/schedule", scheduleCtrl.GetMySchedule)
	api.POST("/advisor/me/schedule", scheduleCtrl.Create)
	api.PUT("/advisor/me/schedule/:id", scheduleCtrl.Update)
	api.DELETE("/advisor/me/schedule/:id", scheduleCtrl.Delete)
	api.POST("/advisor/me/schedule/copy", scheduleCtrl.CopySchedule)
	

	
	



	

}
