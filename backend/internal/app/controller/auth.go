package controller

import (
    "net/http"
    "os"
    "time"
    "github.com/gin-gonic/gin"
    "github.com/golang-jwt/jwt/v5"
    "backend/internal/service/users"
    "backend/internal/app/dto"
)

type AuthController struct {
    AuthService *service.AuthService
    UserService *service.UserService
}

func NewAuthController(authService *service.AuthService, userService *service.UserService) *AuthController {
    return &AuthController{
        AuthService: authService,
        UserService: userService, 
    }
}

type LoginRequest struct {
    SutID    string `json:"sut_id" binding:"required"`
    Password string `json:"password" binding:"required"`
}

func jwtSecret() []byte {
    s := os.Getenv("JWT_SECRET")
    if s == "" {
        s = "replace-with-secure-secret"
    }
    return []byte(s)
}

// เพิ่ม struct claims แบบชัดเจน
type CustomClaims struct {
    UserID uint   `json:"user_id"`
    SutID  string `json:"sut_id"`
    Role   string `json:"role"`
    jwt.RegisteredClaims
}

func (ctr *AuthController) Login(c *gin.Context) {
    var req LoginRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
        return
    }

    user, err := ctr.AuthService.Login(req.SutID, req.Password)
    if err != nil {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid username or password"})
        return
    }

    now := time.Now()
    claims := CustomClaims{
        UserID: user.ID,
        SutID:  user.SutId,
        Role:   user.Role.Role,
        RegisteredClaims: jwt.RegisteredClaims{
            IssuedAt:  jwt.NewNumericDate(now),
            ExpiresAt: jwt.NewNumericDate(now.Add(2 * time.Hour)),
            Issuer:    "your-app", // เปลี่ยนตามต้องการ
            Subject:   "auth-token",
        },
    }

    token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
    signedToken, err := token.SignedString(jwtSecret())
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "could not create token"})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "token": signedToken,
        "user": gin.H{
            "id":    user.ID,
            "sutId": user.SutId,
            "role":  user.Role.Role,
        },
    })
}

// internal/app/controller/auth_controller.go
func (ctr *AuthController) ForgotPassword(ctx *gin.Context) {
    var req dto.ForgotPasswordRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": "อีเมลไม่ถูกต้อง"})
        return
    }

    err := ctr.AuthService.RequestPasswordReset(req)
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": "เกิดข้อผิดพลาดในการส่งอีเมล"})
        return
    }
    ctx.JSON(http.StatusOK, gin.H{"message": "หากมีอีเมลนี้ในระบบ ลิงก์รีเซ็ตจะถูกส่งไปแล้ว"})
}

func (ctr *AuthController) ResetPassword(ctx *gin.Context) {
    var req dto.ResetPasswordRequest
    if err := ctx.ShouldBindJSON(&req); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้องหรือรหัสผ่านสั้นเกินไป"})
        return
    }

    err := ctr.AuthService.ConfirmPasswordReset(req)
    if err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
    ctx.JSON(http.StatusOK, gin.H{"message": "เปลี่ยนรหัสผ่านสำเร็จ"})
}

func (ctr *AuthController) AdminRegister(c *gin.Context) { // ใช้ ctr ให้เหมือน Login
    var req dto.CreateUserRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // เปลี่ยนจาก ctrl.svc เป็น ctr.UserService
    if err := ctr.UserService.RegisterUser(req); err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"message": "User created successfully"})
}

// internal/app/controller/admin_controller.go

func (c *AuthController) DeleteUser(ctx *gin.Context) {
    sutID := ctx.Param("sut_id") // รับค่าจาก URL path เช่น /api/admin/users/B6200000

    if err := c.UserService.DeleteUser(sutID); err != nil {
        ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    ctx.JSON(http.StatusOK, gin.H{"message": "ลบผู้ใช้งานเรียบร้อยแล้ว"})
}