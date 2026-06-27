package routes

import (
	"backend/internal/app/controller"
	"backend/internal/middlewares"
	"github.com/gin-gonic/gin"
)

// ===== Report =====
func SetupReportRoutes(r *gin.Engine) {
	report := r.Group("/api/reports")
	report.Use(middlewares.AuthMiddleware())
	
	{
		report.GET("", controller.GetAllReport)
		report.GET("/:id", controller.GetReport)
		report.POST("", controller.CreateReport)

		report.PUT("/:id", controller.UpdateReport)
		report.DELETE("/:id", controller.DeleteReport)

		report.POST("/:id/images", controller.UploadReportImages)

	}
	r.GET("/api/download/:filename", controller.DownloadFile)
	r.GET("/api/report/summary", controller.GetDashboardSummary)
}

// ===== Report Status =====
func SetupReportStatusRoutes(r *gin.Engine) {
	status := r.Group("/api/report-status")
	status.Use(middlewares.AuthMiddleware())
	{
		status.GET("", controller.GetAllReportStatus)
		status.GET("/:id", controller.GetReportStatus)
		status.POST("", controller.CreateReportStatus)
		status.PUT("/:id", controller.UpdateReportStatus)
		status.DELETE("/:id", controller.DeleteReportStatus)
	}
}

// ===== Report Topic =====
func SetupReportTopicRoutes(r *gin.Engine) {
	topic := r.Group("/api/report-topics")
	topic.Use(middlewares.AuthMiddleware())
	{
		topic.GET("", controller.GetAllReportTopic)
		topic.GET("/:id", controller.GetReportTopic)
		topic.POST("", controller.CreateReportTopic)
		topic.PUT("/:id", controller.UpdateReportTopic)
		topic.PATCH("/:id", controller.UpdateReportTopic)
		topic.DELETE("/:id", controller.DeleteReportTopic)
	}
}

