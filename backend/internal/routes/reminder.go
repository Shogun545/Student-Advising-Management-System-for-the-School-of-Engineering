package routes

import (
	"sync"

	"github.com/gin-gonic/gin"

	"backend/config"
	"backend/internal/app/controller"
	"backend/internal/app/repository"
	"backend/internal/jobs"
	"backend/internal/middlewares"
	notificationSvc "backend/internal/service/notification"
	reminderSvc "backend/internal/service/reminder"
	"backend/internal/ws"
)

var reminderOnce sync.Once

func SetupReminderRoutes(r *gin.Engine, hub *ws.NotificationHub) {
	db := config.DB()

	remRepo := repository.NewAppointmentReminderRepository(db)
	remSvc := reminderSvc.NewReminderService(remRepo)
	remCtrl := controller.NewReminderController(remSvc)

	api := r.Group("/api")
	api.Use(middlewares.AuthMiddleware())
	{
		api.POST("/reminders", remCtrl.Create)
		api.POST("/reminders/at", remCtrl.CreateAt)

		// ✅ NEW: GET reminders from DB
		api.GET("/reminders", remCtrl.ListMine)
	}

	reminderOnce.Do(func() {
		notiRepo := repository.NewNotificationRepository(db)
		notiSvc := notificationSvc.NewNotificationService(notiRepo, hub)

		worker := jobs.NewReminderWorker(remRepo, notiSvc)
		go worker.Run()
	})
}
