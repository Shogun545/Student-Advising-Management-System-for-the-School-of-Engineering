package routes

import (
	"backend/internal/app/controller"
	"backend/internal/middlewares"
	"github.com/gin-gonic/gin"
)

// ===== FAQ (Student / Public) =====
func SetupFAQRoutes(r *gin.Engine) {
	faq := r.Group("/api/faqs")
	faq.Use(middlewares.AuthMiddleware())
	{
		faq.GET("", controller.GetPublishedFAQs)
		faq.GET("/:id", controller.GetFAQ)

		faq.PATCH("/:id/view", controller.IncrementFAQView)
	}
}

func SetupTeacherFAQRoutes(r *gin.Engine) {
	teacherFAQ := r.Group("/api/teacher/faqs")
	teacherFAQ.Use(middlewares.AuthMiddleware())
	{
		teacherFAQ.GET("", controller.GetMyFAQs)
		teacherFAQ.POST("", controller.CreateFAQ)
		teacherFAQ.PUT("/:id", controller.UpdateFAQ)
		teacherFAQ.DELETE("/:id", controller.DeleteFAQ)
	}
}
