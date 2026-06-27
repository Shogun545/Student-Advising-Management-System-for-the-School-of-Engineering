package service

import (
    "crypto/rand"
    "encoding/hex"
    "errors"
    "time"
    "backend/internal/app/entity"
    "golang.org/x/crypto/bcrypt"
    "gorm.io/gorm"
    "backend/internal/app/repository"
    "gopkg.in/gomail.v2"
)
type AdminProfileService struct {
    Repo repository.AdminProfileRepository
    db   *gorm.DB
}

// RequestPasswordReset สำหรับสร้าง Token และส่งอีเมล
func (s *AdminProfileService) RequestPasswordReset(email string) error {
    var user entity.User
    if err := s.db.Where("email = ?", email).First(&user).Error; err != nil {
        return errors.New("ไม่พบผู้ใช้งานที่ใช้อีเมลนี้")
    }

    // 1. สร้าง Token แบบสุ่ม (32 bytes)
    b := make([]byte, 32)
    rand.Read(b)
    token := hex.EncodeToString(b)

    // 2. บันทึกลงตาราง PasswordReset
    resetEntry := entity.PasswordReset{
        UserID:     user.ID,
        ResetToken: token,
        ExpiresAt:  time.Now().Add(15 * time.Minute), // ลิงก์มีอายุ 15 นาที
        Used:       false,
    }
    if err := s.db.Create(&resetEntry).Error; err != nil {
        return err
    }

    // 3. ส่งอีเมล (เรียกฟังก์ชันส่งเมล)
    return s.SendResetEmail(user.Email, token)
}

// ConfirmPasswordReset สำหรับตรวจสอบ Token และเปลี่ยนรหัสผ่านจริง
func (s *AdminProfileService) ConfirmPasswordReset(token string, newPassword string) error {
    var resetRecord entity.PasswordReset
    
    // ตรวจสอบ Token: ต้องยังไม่ใช้ และยังไม่หมดอายุ
    err := s.db.Where("reset_token = ? AND used = ? AND expires_at > ?", token, false, time.Now()).First(&resetRecord).Error
    if err != nil {
        return errors.New("ลิงก์หมดอายุหรือถูกใช้งานไปแล้ว")
    }

    // Hash รหัสผ่านใหม่
    hashedPassword, _ := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)

    // อัปเดต DB แบบ Transaction
    return s.db.Transaction(func(tx *gorm.DB) error {
        if err := tx.Model(&entity.User{}).Where("id = ?", resetRecord.UserID).Update("password_hash", string(hashedPassword)).Error; err != nil {
            return err
        }
        if err := tx.Model(&resetRecord).Update("used", true).Error; err != nil {
            return err
        }
        return nil
    })
}

// นิยามฟังก์ชัน SendResetEmail ให้กับ AdminProfileService
func (s *AdminProfileService) SendResetEmail(toEmail string, token string) error {
	m := gomail.NewMessage()
	
	// 1. ตั้งค่าพื้นฐาน (เปลี่ยนเป็นอีเมลของคุณ)
	m.SetHeader("From", "your-email@gmail.com") 
	m.SetHeader("To", toEmail)
	m.SetHeader("Subject", "รีเซ็ตรหัสผ่านของคุณ - SUT System")

	// 2. สร้าง Link (ตรวจสอบ Port ของ Frontend ให้ตรงกัน)
	resetLink := "http://localhost:3000/reset-password?token=" + token

	// 3. เนื้อหาอีเมล
	body := `
		<div style="font-family: sans-serif; padding: 20px;">
			<h2 style="color: #F26522;">แจ้งขอรีเซ็ตรหัสผ่าน</h2>
			<p>กรุณาคลิกลิงก์ด้านล่างเพื่อตั้งรหัสผ่านใหม่ (ลิงก์มีอายุ 15 นาที):</p>
			<a href="` + resetLink + `" style="background: #F26522; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">ตั้งรหัสผ่านใหม่ที่นี่</a>
			<p style="margin-top: 20px; color: #888; font-size: 12px;">หากคุณไม่ได้เป็นผู้ขอรีเซ็ต โปรดเพิกเฉยต่ออีเมลฉบับนี้</p>
		</div>
	`
	m.SetBody("text/html", body)

	// 4. ตั้งค่า SMTP (ต้องใช้ App Password 16 หลัก)
	d := gomail.NewDialer("smtp.gmail.com", 587, "your-email@gmail.com", "your-app-password")

	return d.DialAndSend(m)
}