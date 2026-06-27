package repository

import (
	"backend/internal/app/entity"
	"gorm.io/gorm"
	"time"
	"fmt"
)

type AppointmentRepository interface {
	GetAdvisors() ([]entity.User, error)
	GetAllCategories() ([]entity.AppointmentCategory, error)
	GetTopicsByCategoryID(categoryID uint) ([]entity.AppointmentTopic, error)
	GetBusySlots(advisorID uint, date string) ([]entity.TimeNonAvailability, []entity.Appointment, error)
	GetAdvisorByID(id uint) (entity.User, error)
	GetAllStandardSlots() ([]entity.TimeSlot, error)
	Create(appointment *entity.Appointment) error
	GetUserByID(id uint) (entity.User, error)
	GetAppointmentsByStudentID(studentID uint) ([]entity.Appointment, error)
	UpdateStatus(appID uint, statusID uint) error
	GetAppointmentByID(id uint) (entity.Appointment, error)
	GetAdvisorPendingAppointments(advisorID uint) ([]entity.Appointment, error)
	CreateStandardSlot(slot *entity.TimeSlot) error
	DeleteStandardSlot(id uint) error
	GetAllMajors() ([]entity.Major, error)
	CreateWithAttachments(appointment *entity.Appointment, attachments []entity.AppointmentAttachment) error
	UpdateScheduleAndStatus(appID uint, date time.Time, start time.Time, end time.Time, statusID uint) error

	
}

type appointmentRepository struct {
	db *gorm.DB
}

func NewAppointmentRepository(db *gorm.DB) AppointmentRepository {
	return &appointmentRepository{db: db} //dbขวามาจาก main.go 
}

// ฟังก์ชันดึงรายชื่ออาจารย์ (สมมติว่าอาจารย์มี RoleID = 2)
func (r *appointmentRepository) GetAdvisors() ([]entity.User, error) {
	var advisors []entity.User
	// ใช้ Join แบบระบุชื่อตารางไปเลยเพื่อความชัวร์ (เลี่ยงปัญหา First role not found)
	err := r.db.
		Preload("Prefix").
		Preload("Major").
		Preload("AdvisorProfile").
		Joins("JOIN roles ON roles.id = users.role_id").
		Where("roles.role = ? OR roles.role = ?", "advisor", "Advisor").
		Find(&advisors).Error

	return advisors, err
}

func (r *appointmentRepository) GetAllCategories() ([]entity.AppointmentCategory, error) {
	var categories []entity.AppointmentCategory
	err := r.db.Find(&categories).Error
	return categories, err
}

func (r *appointmentRepository) GetTopicsByCategoryID(categoryID uint) ([]entity.AppointmentTopic, error) {
	topics := make([]entity.AppointmentTopic, 0)

	query := r.db.Where("is_active = ?", true)

	// ถ้ามีการส่ง category_id มา (ค่าไม่เป็น 0) ถึงจะใช้เงื่อนไขกรอง
	if categoryID != 0 {
		query = query.Where("category_id = ?", categoryID)
	}

	err := query.Find(&topics).Error
	return topics, err
}

func (r *appointmentRepository) GetBusySlots(advisorID uint, date string) ([]entity.TimeNonAvailability, []entity.Appointment, error) {
    var teaching []entity.TimeNonAvailability
    var apps []entity.Appointment

    // 1. จัดการเรื่อง Timezone ให้แม่นยำ
    loc, err := time.LoadLocation("Asia/Bangkok")
    if err != nil {
        loc = time.FixedZone("Asia/Bangkok", 7*60*60)
    }

    // แปลงวันที่จากหน้าจอ (2026-01-14) ให้เป็นจุดเริ่มต้นและจุดสิ้นสุดของวันในเวลาไทย
    t, _ := time.ParseInLocation("2006-01-02", date, loc)
    startOfDay := t // 2026-01-14 00:00:00 +0700
    endOfDay := t.Add(24 * time.Hour).Add(-1 * time.Nanosecond) // 2026-01-14 23:59:59 +0700

    days := []string{"อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"}
	dayOfWeekThai := days[int(t.Weekday())]

    // 2. Query ตารางสอน (เหมือนเดิม)
    err = r.db.Table("time_non_availabilities").
        Select("time_non_availabilities.*").
        Joins("JOIN advisor_non_availabilities ON advisor_non_availabilities.time_id = time_non_availabilities.id").
        Where("advisor_non_availabilities.advisor_id = ?", advisorID).
        Where(
            r.db.Where("advisor_non_availabilities.date = ?", date).
                Or("advisor_non_availabilities.day = ? AND advisor_non_availabilities.is_recurring = ?", dayOfWeekThai, true),
        ).
        Find(&teaching).Error

    if err != nil {
        return nil, nil, err
    }

    // 3. Query นัดหมาย (ใช้ BETWEEN เพื่อให้ GORM แปลง Zone ให้เอง)
    // การส่ง startOfDay/endOfDay ที่มี Zone ไป GORM จะจัดการเทียบกับ +00 ใน DB ให้ถูกต้อง
    err = r.db.Where("advisor_user_id = ?", advisorID).
        Where("appointment_date BETWEEN ? AND ?", startOfDay, endOfDay).
        Where("appointment_status_id NOT IN ?", []uint{4}).
        Find(&apps).Error

    return teaching, apps, err
}

func (r *appointmentRepository) GetAdvisorByID(id uint) (entity.User, error) {
	var advisor entity.User
	err := r.db.Preload("Prefix").First(&advisor, id).Error
	return advisor, err
}

func (r *appointmentRepository) GetAllStandardSlots() ([]entity.TimeSlot, error) {
	var slots []entity.TimeSlot
	// SELECT หาช่วงเวลาทั้งหมดจากตารางที่ Seed ไว้
	err := r.db.Order("start_minute asc").Find(&slots).Error
	return slots, err
}

func (r *appointmentRepository) Create(appointment *entity.Appointment) error {
	return r.db.Create(appointment).Error
}

func (r *appointmentRepository) GetUserByID(id uint) (entity.User, error) {
	var user entity.User
	err := r.db.
		Preload("Prefix").
		Preload("Major").First(&user, id).Error
	return user, err
}

func (r *appointmentRepository) GetAppointmentsByStudentID(studentID uint) ([]entity.Appointment, error) {
	var apps []entity.Appointment
	err := r.db.
		Preload("AdvisorUser.Prefix"). // ดึงข้อมูลอาจารย์
		Preload("Topic").              // ดึงหัวข้อ
		Preload("Category").           // ดึงหมวดหมู่
		Preload("AppointmentStatus").  // ดึงชื่อสถานะ
		Preload("Attachments.FileAssets").
		Where("student_user_id = ?", studentID).
		Order("appointment_date desc, start_time desc"). // เรียงจากล่าสุดขึ้นก่อน
		Find(&apps).Error
	return apps, err
}

func (r *appointmentRepository) UpdateStatus(appID uint, statusID uint) error {
	return r.db.Model(&entity.Appointment{}).Where("id = ?", appID).Update("appointment_status_id", statusID).Error
}

func (r *appointmentRepository) GetAppointmentByID(id uint) (entity.Appointment, error) {
	var app entity.Appointment
	err := r.db.
		Preload("StudentUser.Prefix").
		Preload("StudentUser.Major").
		Preload("AdvisorUser.Prefix").
		Preload("AdvisorUser.Major").
		Preload("Topic").
		Preload("Category").
		Preload("AppointmentStatus").
		First(&app, id).Error
	return app, err
}

func (r *appointmentRepository) GetAdvisorPendingAppointments(advisorID uint) ([]entity.Appointment, error) {
	var apps []entity.Appointment

	// กำหนดกลุ่มสถานะที่ต้องการแสดงบนหน้าจออาจารย์ (ไม่รวมที่ยกเลิกไปแล้ว)
	targetStatuses := []uint{
		entity.StatusPendingID,  // ให้ตรงกับชื่อ StatusPendingID ในไฟล์ที่คุณส่งมา
		entity.StatusApprovedID, // ให้ตรงกับชื่อ StatusApprovedID
		entity.StatusRescheduleID,
		entity.StatusCompletedID,
	}

	err := r.db.
		Preload("StudentUser.Prefix").
		Preload("StudentUser.Major").
		Preload("Topic").
		Preload("Category").
		Preload("AppointmentStatus").
		Preload("Attachments.FileAssets").
		Where("advisor_user_id = ? AND appointment_status_id IN ?", advisorID, targetStatuses).
		Order("appointment_date asc, start_time asc").
		Find(&apps).Error

	return apps, err
}

func (r *appointmentRepository) CreateStandardSlot(slot *entity.TimeSlot) error {
	return r.db.Create(slot).Error
}

func (r *appointmentRepository) DeleteStandardSlot(id uint) error {
	return r.db.Delete(&entity.TimeSlot{}, id).Error
}

func (r *appointmentRepository) GetAllMajors() ([]entity.Major, error) {
	var majors []entity.Major
	// Query จากตาราง majors ตรงๆ
	err := r.db.Order("major asc").Find(&majors).Error
	return majors, err
}

/// แก้ไขใหม่: ป้องกัน Transaction Aborted และแก้ปัญหา Invalid Input Syntax สำหรับ StartTime
func (r *appointmentRepository) CreateWithAttachments(appointment *entity.Appointment, attachments []entity.AppointmentAttachment) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		var count int64
		
		// 1. ตรวจสอบการจองซ้ำ (ส่ง StartTime เป็น time.Time แทนการ Format เป็นสตริง)
		err := tx.Table("appointments").
			Where("advisor_user_id = ? AND appointment_date = ? AND start_time = ? AND appointment_status_id != ?", 
				appointment.AdvisorUserID, 
				appointment.AppointmentDate.Format("2006-01-02"), 
				appointment.StartTime, // ส่ง time.Time โดยตรง
				4).
			Count(&count).Error

		if err != nil {
			return fmt.Errorf("check busy slot failed: %w", err) // Return ทันทีถ้า SQL พัง
		}

		if count > 0 {
			return fmt.Errorf("SLOT_ALREADY_BOOKED")
		}

		// 2. บันทึกตัวนัดหมาย
		if err := tx.Create(appointment).Error; err != nil {
			return err
		}

		// 3. บันทึกไฟล์แนบ
		for _, att := range attachments {
			if err := tx.Create(att.FileAssets).Error; err != nil {
				return err
			}
			
			att.AppointmentID = appointment.ID
			att.FileAssetsID = att.FileAssets.ID
			
			if err := tx.Create(&att).Error; err != nil {
				return err
			}
		}
		
		return nil
	})
}

func (r *appointmentRepository) UpdateScheduleAndStatus(
	appID uint,
	date time.Time,
	start time.Time,
	end time.Time,
	statusID uint,
) error {
	return r.db.Model(&entity.Appointment{}).
		Where("id = ?", appID).
		Updates(map[string]interface{}{
			"appointment_date":      date,
			"start_time":            start,
			"end_time":              end,
			"appointment_status_id": statusID,
		}).Error

}
