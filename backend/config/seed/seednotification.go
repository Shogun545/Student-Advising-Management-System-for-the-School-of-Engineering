package seed

import (
	"errors" // ✅ เพิ่ม
	"backend/internal/app/entity"
	"log"
	"time"

	"gorm.io/gorm"
)

func SeedNotificationsAndReminders(db *gorm.DB, appt *entity.Appointment) error {
	log.Println("🔔 Seeding notifications & reminders...")

	now := time.Now()

	const seedTopic = "ส่งคำขอนัดหมายสำเร็จ"
	const seedMessage = "ระบบได้รับคำขอนัดหมายแล้ว ตอนนี้อยู่สถานะรอพิจารณา"

	// ---------------------------
	// 1) Seed Notification (idempotent)
	// ---------------------------
	var existNoti entity.Notification //เอาไว้รับผลถ้าเจอ records
	err := db.Model(&entity.Notification{}).
		Where("appointment_id = ?", appt.ID).
		Where("recipient_user_id = ?", appt.StudentUserID).
		Where("sender_user_id = ?", appt.AdvisorUserID).
		Where("event_type = ?", entity.EventFollowup).
		Where("topic = ?", seedTopic).
		First(&existNoti).Error

	if err == nil {
		log.Println("ℹ️ Notification seed already exists, skipping")
	} else if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	} else {
		n := entity.Notification{
			AppointmentID:   &appt.ID,
			RecipientUserID: appt.StudentUserID,
			SenderUserID:    appt.AdvisorUserID,
			EventType:       entity.EventFollowup,
			StatusSnapshot:  "",
			Topic:           seedTopic,
			Message:         seedMessage,
			SentAt:          &now,
			IsRead:          false,
			IsDelete:        false,
		}
		if err := db.Create(&n).Error; err != nil {
			return err
		}

		var existH entity.NotificationsHistory
		hErr := db.Model(&entity.NotificationsHistory{}).
			Where("appointment_id = ?", appt.ID).
			Where("recipient_user_id = ?", appt.StudentUserID).
			Where("event_type = ?", entity.EventFollowup).
			Where("title_snapshot = ?", seedTopic).
			First(&existH).Error

		if hErr == nil {
			log.Println("ℹ️ NotificationsHistory seed already exists, skipping")
		} else if !errors.Is(hErr, gorm.ErrRecordNotFound) {
			return hErr
		} else {
    h := entity.NotificationsHistory{
        AppointmentID:   &appt.ID, // ✅ pointer
        RecipientUserID: appt.StudentUserID,
        EventType:       entity.EventFollowup,
        TitleSnapshot:   seedTopic,
        MessageSnapshot: seedMessage,
    }

    if err := db.Create(&h).Error; err != nil {
        return err
    }
}


	}

	// ---------------------------
	// 2) Seed Reminder (idempotent)
	// ---------------------------

	appointmentAt := time.Now().Add(72 * time.Hour).Truncate(time.Minute)
	appointmentAt = time.Date(
		appointmentAt.Year(),
		appointmentAt.Month(),
		appointmentAt.Day(),
		10, 0, 0, 0,
		appointmentAt.Location(),
	)

	offsetMinutes := 3 * 60
	scheduledAt := appointmentAt.Add(-time.Duration(offsetMinutes) * time.Minute)

	var existRm entity.AppointmentReminder
	rmErr := db.Model(&entity.AppointmentReminder{}).
		Where("appointment_id = ?", appt.ID).
		Where("recipient_user_id = ?", appt.StudentUserID).
		Where("scheduled_at = ?", scheduledAt).
		Where("is_active = true").
		First(&existRm).Error

	if rmErr == nil {
		log.Println("ℹ️ Reminder seed already exists, skipping")
	} else if !errors.Is(rmErr, gorm.ErrRecordNotFound) {
		return rmErr
	} else {
		rm := entity.AppointmentReminder{
			AppointmentID:      appt.ID,
			RecipientUserID:    appt.StudentUserID,
			OffsetDays:         0,
			OffsetHours:        3,
			OffsetMinutes:      0,
			TotalOffsetMinutes: offsetMinutes,
			AppointmentAt:      appointmentAt,
			ScheduledAt:        scheduledAt,
			Status:             entity.ReminderPending,
			AttemptCount:       0,
			IsActive:           true,
		}
		if err := db.Create(&rm).Error; err != nil {
			return err
		}
	}

	log.Println("✅ Notifications & reminders seed completed")
	return nil
}
