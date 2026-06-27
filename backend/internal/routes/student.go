package routes

import (
    "github.com/gin-gonic/gin"
    "backend/config"
    "backend/internal/app/controller" 
    "backend/internal/app/repository"
    "backend/internal/service/studentprofile"
    "backend/internal/middlewares"
    "backend/internal/service/progressreport"
)

func SetupStudentRoutes(r *gin.Engine) {
    db := config.DB()

    repo := repository.NewProfileRepository(db)
    svc := service.NewProfileService(repo)
    profileCtrl := controller.NewProfileController(svc)
    
    progReportSvc := progressreport.NewProgressReportService(db)
    reportCtrl := controller.NewProgressReportController(progReportSvc)

    api := r.Group("/api")
    api.Use(middlewares.AuthMiddleware())

    api.GET("/student/me/profile", profileCtrl.GetMyStudentProfile)
    api.PUT("/student/me/profile", profileCtrl.UpdateMyStudentProfile)

    api.POST("/progress_reports", reportCtrl.Create)
    api.GET("/progress_reports/log/:log_id", reportCtrl.GetByLogID)
    api.PUT("/progress_reports/:id", reportCtrl.Update)
}