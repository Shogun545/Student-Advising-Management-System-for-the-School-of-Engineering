package repository

import (
	"time"

	"backend/internal/app/entity"
	"gorm.io/gorm"
)

type AppointmentReminderRepository struct {
	db *gorm.DB
}

func NewAppointmentReminderRepository(db *gorm.DB) *AppointmentReminderRepository {
	return &AppointmentReminderRepository{db: db}
}

func (r *AppointmentReminderRepository) Create(rem *entity.AppointmentReminder) error {
	return r.db.Create(rem).Error
}

// ✅ NEW: list reminders ของผู้ใช้ (default: upcoming = true)
// - upcoming=true: เอาเฉพาะ pending + active + scheduled_at >= now
// - upcoming=false: เอา active ทั้งหมด
func (r *AppointmentReminderRepository) ListByRecipient(userID uint, now time.Time, upcoming bool, limit int) ([]entity.AppointmentReminder, error) {
	if limit <= 0 {
		limit = 200
	}

	q := r.db.Model(&entity.AppointmentReminder{}).
		Where("recipient_user_id = ?", userID).
		Where("is_active = true")

	if upcoming {
		q = q.Where("status = ?", entity.ReminderPending).
			Where("scheduled_at >= ?", now)
	}

	// upcoming อยากได้ "ใกล้ถึงก่อน" → ASC
	// ถ้าไม่ upcoming ก็ยังใช้ ASC ก็ได้ (หรือจะ DESC ก็ได้) แต่เอา ASC ให้ consistent
	var items []entity.AppointmentReminder
	err := q.Order("scheduled_at ASC").
		Limit(limit).
		Find(&items).Error

	return items, err
}

// due reminders: ถึงเวลาแล้วและยัง pending + active
func (r *AppointmentReminderRepository) FindDue(now time.Time, limit int) ([]entity.AppointmentReminder, error) {
	if limit <= 0 {
		limit = 200
	}
	var items []entity.AppointmentReminder
	err := r.db.
		Where("is_active = true").
		Where("status = ?", entity.ReminderPending).
		Where("scheduled_at <= ?", now).
		Order("scheduled_at ASC").
		Limit(limit).
		Find(&items).Error
	return items, err
}

func (r *AppointmentReminderRepository) MarkSent(id uint, sentAt time.Time) error {
	return r.db.Model(&entity.AppointmentReminder{}).
		Where("id = ?", id).
		Updates(map[string]any{
			"status":          entity.ReminderSent,
			"last_attempt_at": &sentAt,
			"attempt_count":   gorm.Expr("attempt_count + 1"),
		}).Error
}

func (r *AppointmentReminderRepository) MarkFailed(id uint, t time.Time) error {
	return r.db.Model(&entity.AppointmentReminder{}).
		Where("id = ?", id).
		Updates(map[string]any{
			"status":          entity.ReminderFailed,
			"last_attempt_at": &t,
			"attempt_count":   gorm.Expr("attempt_count + 1"),
		}).Error
}

func (r *AppointmentReminderRepository) CancelByAppointment(appointmentID uint) error {
	return r.db.Model(&entity.AppointmentReminder{}).
		Where("appointment_id = ? AND is_active = true", appointmentID).
		Updates(map[string]any{
			"status":    entity.ReminderCancelled,
			"is_active": false,
		}).Error
}
