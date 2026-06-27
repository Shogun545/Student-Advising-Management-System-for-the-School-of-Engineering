package service

import (
	"backend/config"
	"backend/internal/app/dto" // นำเข้า DTO
	"backend/internal/app/entity"
	"backend/internal/app/repository"
	"crypto/rand"  // เพิ่มสำหรับสร้าง Token
	"encoding/hex" // เพิ่มสำหรับแปลง byte เป็น string (แก้ error: undefined: hex)
	"errors"
	"golang.org/x/crypto/bcrypt" // เพิ่มสำหรับ Hash Password
	"gopkg.in/gomail.v2"
	"os"
	"time" 
)

type AuthService struct {
	UserRepo *repository.UserRepository
}

func NewAuthService(userRepo *repository.UserRepository) *AuthService {
	return &AuthService{UserRepo: userRepo}
}

func (s *AuthService) Login(sutID, password string) (*entity.User, error) {
    if sutID == "" {
        return nil, errors.New("sut_id is required")
    }
    user, err := s.UserRepo.FindBySutID(sutID)
    if err != nil {
        return nil, errors.New("invalid sut_id or password")
    }

    // เก็บตัวที่มี Logic นี้ไว้ตัวเดียวเท่านั้น
    if !user.Active {
        return nil, errors.New("บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ")
    }

    if !config.CheckPasswordHash([]byte(password), []byte(user.PasswordHash)) {
        return nil, errors.New("invalid sut_id or password")
    }
    now := time.Now()
    user.LastLogin = &now

    if err := s.UserRepo.Update(user); err != nil {
        return nil, err
    }

    return user, nil
}

// internal/service/users/auth_service.go
// ฟังก์ชันขอรีเซ็ต
func (s *AuthService) RequestPasswordReset(req dto.ForgotPasswordRequest) error {
	var user entity.User
	// ค้นหา User จาก Email
	if err := s.UserRepo.DB.Where("email = ?", req.Email).First(&user).Error; err != nil {
		return nil // เพื่อความปลอดภัย ไม่บอกว่าไม่พบอีเมล
	}

	// สร้าง Token
	b := make([]byte, 32)
	rand.Read(b)
	token := hex.EncodeToString(b)

	// บันทึกลงตาราง PasswordReset ผ่าน Repository
	resetEntry := entity.PasswordReset{
		UserID:     user.ID,
		ResetToken: token,
		ExpiresAt:  time.Now().Add(15 * time.Minute),
		Used:       false,
	}

	// เรียกใช้ Repo ฟังก์ชันที่เราสร้างใหม่
	if err := s.UserRepo.CreatePasswordReset(&resetEntry); err != nil {
		return err
	}

	return s.SendResetEmail(user.Email, token)
}

// ฟังก์ชันยืนยันเปลี่ยนรหัส
func (s *AuthService) ConfirmPasswordReset(req dto.ResetPasswordRequest) error {
	// เรียกใช้ Repo เพื่อเช็ค Token (แทนการเขียน Query ใน Service)
	resetRecord, err := s.UserRepo.FindActiveResetToken(req.Token)
	if err != nil {
		return errors.New("ลิงก์หมดอายุหรือถูกใช้งานไปแล้ว")
	}

	// ตรวจสอบความแรงรหัสผ่าน
	tempUser := entity.User{PasswordHash: req.NewPassword}
	if err := tempUser.ValidatePasswordStrength(); err != nil {
		return err
	}

	// Hash รหัสผ่านใหม่
	hashedPassword, _ := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)

	// เรียกใช้ Repo เพื่อ Update ทั้งหมดผ่าน Transaction
	return s.UserRepo.UpdatePasswordWithTransaction(resetRecord.UserID, req.Token, string(hashedPassword))
}
func (s *AuthService) SendResetEmail(toEmail string, token string) error {
    m := gomail.NewMessage()
    
    // ดึงข้อมูลจาก Environment Variables (ถ้าไม่มีให้ใช้ค่า Default)
    senderEmail := os.Getenv("SMTP_EMAIL")
    if senderEmail == "" {
        senderEmail = "sutadvisory@gmail.com" // ค่าเดิม
    }
    
    appPassword := os.Getenv("SMTP_PASSWORD")
    if appPassword == "" {
        appPassword = "pclbbclxeustoliz" // รหัส 16 หลัก
    }

    // ดึง URL ของ Frontend (สำคัญมากตอนขึ้น Domain จริง)
    frontendURL := os.Getenv("FRONTEND_URL")
    if frontendURL == "" {
        frontendURL = "http://localhost:3000" // สำหรับรันในเครื่องตัวเอง
    }

    m.SetHeader("From", senderEmail)
    m.SetHeader("To", toEmail)
    m.SetHeader("Subject", "รีเซ็ตรหัสผ่านของคุณ - SUT System")

    // แก้ไขลิงก์ให้ใช้ frontendURL ที่ดึงมา
    resetLink := frontendURL + "/resetpassword?token=" + token

    body := `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #F26522;">แจ้งขอรีเซ็ตรหัสผ่าน</h2>
            <p>กรุณาคลิกลิงก์ด้านล่างเพื่อตั้งรหัสผ่านใหม่ (ลิงก์มีอายุ 15 นาที):</p>
            <a href="` + resetLink + `" style="display: inline-block; background: #F26522; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">ตั้งรหัสผ่านใหม่ที่นี่</a>
            <p style="margin-top: 20px; color: #888; font-size: 12px;">หากคุณไม่ได้เป็นผู้ขอรีเซ็ต โปรดเพิกเฉยต่ออีเมลฉบับนี้</p>
        </div>
    `
    m.SetBody("text/html", body)
    d := gomail.NewDialer("smtp.gmail.com", 587, senderEmail, appPassword)
    return d.DialAndSend(m)
}