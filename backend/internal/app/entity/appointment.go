package entity

import (
	"gorm.io/gorm"
	"time"
	"github.com/asaskevich/govalidator"
)


type Appointment struct {
	gorm.Model
	Description string `gorm:"type:text" json:"description" valid:"required~Description is required"`

	AdvisorUserID       uint                `json:"advisor_user_id" valid:"required~Advisor is required"`
	AdvisorUser         User                `gorm:"foreignKey:AdvisorUserID" json:"advisor_user"`
	StudentUserID       uint                `json:"student_user_id" valid:"required~Student is required"`
	StudentUser         User                `gorm:"foreignKey:StudentUserID" json:"student_user"`
	TopicID             uint                `json:"topic_id" valid:"required~Topic is required"`
	Topic               AppointmentTopic    `gorm:"foreignKey:TopicID"`
	CategoryID          uint                `json:"category_id" valid:"required~Category is required"`
	Category            AppointmentCategory `gorm:"foreignKey:CategoryID"`
	AppointmentStatusID uint                `json:"appointment_status_id"`
	AppointmentStatus   AppointmentStatus   `gorm:"foreignKey:AppointmentStatusID"`
	AdvisorLog          *AdvisorLog         `gorm:"foreignKey:AppointmentID" json:"advisor_log"`

	// เพิ่มฟิลด์สำหรับจัดการวันเวลา
	AppointmentDate time.Time `json:"appointment_date" valid:"required~Date is required"`
	StartTime       time.Time `json:"start_time" valid:"required~Start time is required"`
	EndTime         time.Time `json:"end_time" valid:"required~End time is required"`

	Attachments []AppointmentAttachment `gorm:"foreignKey:AppointmentID" json:"attachments"`
}

func ValidateAppointment(a *Appointment) error {
	_, err := govalidator.ValidateStruct(a)
	return err
}