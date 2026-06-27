package routes
/*
import (
	"backend/config"
	"backend/internal/app/controller"
	"backend/internal/app/repository"
	notificationSvc "backend/internal/service/notification"
	middleware "backend/internal/middlewares"

	"github.com/gin-gonic/gin"
)

func SetupUniversityEventRoutes(r *gin.Engine) {
	db := config.DB()

	svc := notificationSvc.NewNotificationService(
		db,
		repository.NewNotificationRepository(db),
		repository.NewReminderRepository(db),
		repository.NewAppointmentRepository(db),
	)

	ctr := controller.NewUniversityEventController(svc)

	g := r.Group("/api/university-events")
	g.Use(middleware.AuthMiddleware())
	g.POST("/broadcast", ctr.Broadcast)
}
*/