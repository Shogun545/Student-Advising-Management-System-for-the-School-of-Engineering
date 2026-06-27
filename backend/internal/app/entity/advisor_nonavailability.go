package entity

import (
	"errors"
	"time"

	"github.com/asaskevich/govalidator"
	"gorm.io/gorm"
)

type AdvisorNonAvailability struct {
	gorm.Model

	Location          string    `json:"location" valid:"required~กรุณาระบุห้อง/สถานที่"`
	TypeAvailabillity string    `json:"type_availabillity" valid:"required~กรุณาระบุประเภทกิจกรรม,in(lecture|other)~ประเภทกิจกรรมไม่ถูกต้อง"`
	Day               string    `json:"day" valid:"required~กรุณาระบุวัน"`
	Date              time.Time `json:"date" gorm:"type:date"`
	Term              int       `json:"term" gorm:"default:1"`
	AcademicYear      string    `json:"academic_year"` // ✅ [เพิ่ม] ฟิลด์ปีการศึกษา
	
	IsRecurring bool `json:"is_recurring"`

	TimeID              uint
	AdvisorID           uint                `json:"advisor_id"`
	TimeNonAvailability TimeNonAvailability `json:"time_nonavailability" gorm:"foreignKey:TimeID" valid:"-"`

	User User `json:"user" gorm:"foreignKey:AdvisorID" valid:"-"`
}

// Validate ฟังก์ชันตรวจสอบความถูกต้องของข้อมูล
func (e *AdvisorNonAvailability) Validate() error {
	if _, err := govalidator.ValidateStruct(e); err != nil {
		return err
	}

	if !e.TimeNonAvailability.EndTime.After(e.TimeNonAvailability.StartTime) {
		return errors.New("เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น")
	}

	// ✅ แก้ไข: ใช้ switch แทน if-else เพื่อแก้ Warning
	switch e.TypeAvailabillity {
	case "lecture":
		if e.TimeNonAvailability.SubjectsID == nil || *e.TimeNonAvailability.SubjectsID == "" {
			return errors.New("กรุณาระบุรหัสวิชา")
		}
		if e.TimeNonAvailability.Subjects == nil || *e.TimeNonAvailability.Subjects == "" {
			return errors.New("กรุณาระบุชื่อวิชา")
		}
	case "other":
		if e.TimeNonAvailability.Title == nil || *e.TimeNonAvailability.Title == "" {
			return errors.New("กรุณาระบุหัวข้อธุระ")
		}
	}

	return nil
}