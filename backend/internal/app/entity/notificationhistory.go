package entity

import "gorm.io/gorm"

type NotificationsHistory struct {
	gorm.Model

	// ✅ ให้เหมือน Notification: บาง noti ไม่มี appointment ก็ได้
	AppointmentID *uint       `json:"appointment_id"`
	Appointment   Appointment `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;" json:"appointment"`

	RecipientUserID uint `json:"recipient_user_id"`
	RecipientUser   User `gorm:"constraint:OnUpdate:CASCADE,OnDelete:SET NULL;" json:"recipient_user"`

	EventType NotificationEventType `gorm:"type:varchar(20)" json:"event_type"`

	TitleSnapshot   string `gorm:"type:varchar(255)" json:"title_snapshot"`
	MessageSnapshot string `gorm:"type:text" json:"message_snapshot"`

	AcademicCalendarID *uint `json:"academic_calendar_id"`


	NotificationID uint         `json:"notification_id"`
    Notification   Notification `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;" json:"notification"`

}

// ✅ บังคับชื่อตารางให้ตรงกับที่คุณต้องการ
func (NotificationsHistory) TableName() string {
	return "notifications_histories"
}
