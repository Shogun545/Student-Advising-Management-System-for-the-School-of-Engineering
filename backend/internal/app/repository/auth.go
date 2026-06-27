package repository

import (
	"backend/internal/app/entity"
	"gorm.io/gorm"
	"time"
)

type UserRepository struct {
	DB *gorm.DB
}
type UserRepositoryInterface interface {
    FindBySutID(sutID string) (*entity.User, error)
    Update(user *entity.User) error
    CreatePasswordReset(reset *entity.PasswordReset) error
    FindActiveResetToken(token string) (*entity.PasswordReset, error)
    UpdatePasswordWithTransaction(userID uint, token string, hashedPassword string) error
    ListStudentUserIDs() ([]uint, error)
    CreateUserWithProfile(user *entity.User) error
    GetRoleByID(id uint) (*entity.Role, error)
    GetPrefixes() ([]entity.Prefix, error)
    GetMajors() ([]entity.Major, error)
    DeleteBySutID(sutID string) error
}
func NewUserRepository(db *gorm.DB) *UserRepository {
	return &UserRepository{DB: db}
}

func (r *UserRepository) FindBySutID(sutID string) (*entity.User, error) {
	var user entity.User
	err := r.DB.
		Preload("Role").
		Where("sut_id = ?", sutID).
		First(&user).Error
	return &user, err
}
func (r *UserRepository) Update(user *entity.User) error {
	return r.DB.Save(user).Error
}
// CreatePasswordReset บันทึกข้อมูลการขอ Reset ลง DB
func (r *UserRepository) CreatePasswordReset(reset *entity.PasswordReset) error {
    return r.DB.Create(reset).Error
}

// FindActiveResetToken หา Token ที่ยังไม่หมดอายุและยังไม่ถูกใช้
func (r *UserRepository) FindActiveResetToken(token string) (*entity.PasswordReset, error) {
    var reset entity.PasswordReset
    err := r.DB.Where("reset_token = ? AND used = ? AND expires_at > ?", token, false, time.Now()).
                First(&reset).Error
    return &reset, err
}

// UpdatePasswordWithTransaction อัปเดตรหัสผ่านและมาร์ค Token ว่าใช้แล้ว (Transaction)
func (r *UserRepository) UpdatePasswordWithTransaction(userID uint, token string, hashedPassword string) error {
    return r.DB.Transaction(func(tx *gorm.DB) error {
        // 1. อัปเดตรหัสผ่านที่ตาราง User
        if err := tx.Model(&entity.User{}).Where("id = ?", userID).Update("password_hash", hashedPassword).Error; err != nil {
            return err
        }
        // 2. มาร์ค Token ในตาราง PasswordReset ว่าใช้แล้ว
        if err := tx.Model(&entity.PasswordReset{}).Where("reset_token = ?", token).Update("used", true).Error; err != nil {
            return err
        }
        return nil
    })
}
func (r *UserRepository) ListStudentUserIDs() ([]uint, error) {
	var ids []uint
	err := r.DB.
		Table("users").
		Joins("JOIN roles ON roles.id = users.role_id").
		Where("roles.role = ?", "student").
		Pluck("users.id", &ids).Error
	return ids, err
}

// CreateUserWithProfile ใช้ Transaction เพื่อบันทึก User และ Profile (Student/Advisor) พร้อมกัน
func (r *UserRepository) CreateUserWithProfile(user *entity.User) error {
    return r.DB.Transaction(func(tx *gorm.DB) error {
        return tx.Session(&gorm.Session{FullSaveAssociations: true}).Create(user).Error
    })
}

// GetRoleByID สำหรับดึงข้อมูล Role มาตรวจสอบก่อนบันทึก
func (r *UserRepository) GetRoleByID(id uint) (*entity.Role, error) {
    var role entity.Role
    err := r.DB.First(&role, id).Error
    return &role, err
}

func (r *UserRepository) GetPrefixes() ([]entity.Prefix, error) {
    var prefixes []entity.Prefix
    err := r.DB.Find(&prefixes).Error // ดึงข้อมูลทุกแถวจากตาราง prefixes
    return prefixes, err
}

func (r *UserRepository) DeleteBySutID(sutID string) error {
    return r.DB.Transaction(func(tx *gorm.DB) error {
        // ค้นหาข้อมูล User ก่อนเพื่อเอา ID
        var user entity.User
        if err := tx.Where("sut_id = ?", sutID).First(&user).Error; err != nil {
            return err
        }

        // ทำ Soft Delete ตารางลูกที่เกี่ยวข้อง (ลบ .Unscoped() ออก)
        // ข้อมูลจะยังอยู่ใน DB แต่ฟิลด์ deleted_at จะมีค่าเวลาโผล่ขึ้นมา
        if err := tx.Where("user_id = ?", user.ID).Delete(&entity.StudentProfile{}).Error; err != nil {
            return err
        }
        
        if err := tx.Where("user_id = ?", user.ID).Delete(&entity.AdvisorProfile{}).Error; err != nil {
            return err
        }

        //  ทำ Soft Delete ที่ตาราง User หลัก
        if err := tx.Delete(&user).Error; err != nil {
            return err
        }

        return nil
    })
}

// ส้มเพิ่มเพื่อสร้าง event แล้วสร้าง noti ดึง student IDs จาก student_profiles (ชัวร์สุด)
func (r *UserRepository) ListStudentUserIDsFromProfiles() ([]uint, error) {
	var ids []uint
	err := r.DB.
		Table("student_profiles sp").
		Joins("JOIN users u ON u.id = sp.user_id").
		Where("sp.user_id IS NOT NULL").
		Distinct().
		Pluck("sp.user_id", &ids).Error
	return ids, err
}

func (r *UserRepository) ListAdvisorUserIDsFromProfiles() ([]uint, error) {
	var ids []uint
	err := r.DB.
		Table("advisor_profiles").
		Select("advisor_profiles.user_id").
		Scan(&ids).Error
	return ids, err
}

