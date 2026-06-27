// internal/routes/auth_routes.go
package routes

import (
    "github.com/gin-gonic/gin"

    "backend/config"
    "backend/internal/app/controller"
    "backend/internal/app/repository"
    userservice "backend/internal/service/users"
)

func SetupAuthRoutes(r *gin.Engine) {
    db := config.DB()

    userRepo := repository.NewUserRepository(db)
    
    // 1. สร้าง Service ทั้งสองตัว
    authService := userservice.NewAuthService(userRepo)
    userService := userservice.NewUserService(userRepo) // เพิ่มบรรทัดนี้

    // 2. ส่งทั้งสอง Service เข้าไปใน Controller
    authController := controller.NewAuthController(authService, userService) 

    authGroup := r.Group("/api/auth")
    {
        authGroup.POST("/login", authController.Login)
        authGroup.POST("/forgot-password", authController.ForgotPassword)
        authGroup.POST("/reset-password", authController.ResetPassword)
    }

    adminGroup := r.Group("/api/admin")
    {
        adminGroup.POST("/register", authController.AdminRegister)
    }
}