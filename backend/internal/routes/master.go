package routes

import (
	"backend/config"
	"backend/internal/app/controller"
	"backend/internal/app/repository"
	"backend/internal/service/master"
	"github.com/gin-gonic/gin"
)

func SetupMasterRoutes(r *gin.Engine) {
	db := config.DB()

	masterRepo := repository.NewMasterRepository(db)
	masterSvc := master.NewMasterService(masterRepo)
	masterCtrl := controller.NewMasterController(masterSvc)

	api := r.Group("/api")
	{
		api.GET("/master/prefixes", masterCtrl.GetPrefixes)
		api.GET("/master/majors", masterCtrl.GetMajors)
		api.GET("/master/departments", masterCtrl.GetDepartments)
	}
}
