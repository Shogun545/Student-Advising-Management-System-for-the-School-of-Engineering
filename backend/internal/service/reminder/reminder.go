package reminder

import (
	"errors"
	"time"

	"backend/internal/app/entity"
	"backend/internal/app/repository"
)

type Service struct {
	remRepo *repository.AppointmentReminderRepository
}

func NewReminderService(remRepo *repository.AppointmentReminderRepository) *Service {
	return &Service{remRepo: remRepo}
}

type CreateReminderInput struct {
	AppointmentID   uint
	RecipientUserID uint
	AppointmentAt   time.Time
	Days            int
	Hours           int
	Minutes         int
	Title           string
	Message         string
}

func (s *Service) CreateReminder(in CreateReminderInput) (*entity.AppointmentReminder, error) {
	if in.RecipientUserID == 0 {
		return nil, errors.New("missing recipient_user_id")
	}
	if in.AppointmentAt.IsZero() {
		return nil, errors.New("missing appointment_at")
	}
	if in.Days < 0 || in.Hours < 0 || in.Minutes < 0 {
		return nil, errors.New("offset must be non-negative")
	}

	totalMinutes := in.Days*24*60 + in.Hours*60 + in.Minutes
	if totalMinutes <= 0 {
		return nil, errors.New("offset must be > 0")
	}

	scheduledAt := in.AppointmentAt.Add(-time.Duration(totalMinutes) * time.Minute)

	title := in.Title
	if title == "" {
		title = "แจ้งเตือนก่อนถึงเวลานัดหมาย"
	}
	msg := in.Message
	if msg == "" {
		msg = "อีกไม่นานจะถึงเวลานัดหมายของคุณแล้ว"
	}

	rem := &entity.AppointmentReminder{
		AppointmentID:      in.AppointmentID,
		RecipientUserID:    in.RecipientUserID,
		OffsetDays:         in.Days,
		OffsetHours:        in.Hours,
		OffsetMinutes:      in.Minutes,
		TotalOffsetMinutes: totalMinutes,
		AppointmentAt:      in.AppointmentAt,
		ScheduledAt:        scheduledAt,
		Title:              title,
		Message:            msg,
		Status:             entity.ReminderPending,
		AttemptCount:       0,
		IsActive:           true,
	}

	if err := s.remRepo.Create(rem); err != nil {
		return nil, err
	}
	return rem, nil
}

// ======================
// ทางเลือก A: ตั้งเวลาเตือนเอง (absolute scheduled_at)
// ======================
type CreateReminderAtInput struct {
	AppointmentID   uint
	RecipientUserID uint
	ScheduledAt     time.Time

	// ✅ Optional: ถ้าส้มๆส่งวันนัดจริงมาได้ จะเก็บให้ถูกความหมาย
	AppointmentAt time.Time

	Title   string
	Message string
}

func (s *Service) CreateReminderAt(in CreateReminderAtInput) (*entity.AppointmentReminder, error) {
    if in.RecipientUserID == 0 {
        return nil, errors.New("missing recipient_user_id")
    }
    if in.ScheduledAt.IsZero() {
        return nil, errors.New("missing scheduled_at")
    }

    // ✅ ต้องมี appointment_at ที่เป็นวันนัดจริง
    if in.AppointmentAt.IsZero() {
        return nil, errors.New("missing appointment_at")
    }

    // ✅ validate: ต้องเตือนก่อนวันนัด
    if !in.ScheduledAt.Before(in.AppointmentAt) {
        return nil, errors.New("scheduled_at must be before appointment_at")
    }

    // ✅ คำนวณ offset
    diff := in.AppointmentAt.Sub(in.ScheduledAt)
    totalMin := int(diff.Minutes())

    days := totalMin / (24 * 60)
    hours := (totalMin % (24 * 60)) / 60
    mins := totalMin % 60

    title := in.Title
    if title == "" { title = "แจ้งเตือนก่อนถึงเวลานัดหมาย" }
    msg := in.Message
    if msg == "" { msg = "อีกไม่นานจะถึงเวลานัดหมายของคุณแล้ว" }

    rem := &entity.AppointmentReminder{
        AppointmentID:      in.AppointmentID,
        RecipientUserID:    in.RecipientUserID,
        OffsetDays:         days,
        OffsetHours:        hours,
        OffsetMinutes:      mins,
        TotalOffsetMinutes: totalMin,
        AppointmentAt:      in.AppointmentAt,
        ScheduledAt:        in.ScheduledAt,
        Title:              title,
        Message:            msg,
        Status:             entity.ReminderPending,
        AttemptCount:       0,
        IsActive:           true,
    }

    if err := s.remRepo.Create(rem); err != nil {
        return nil, err
    }
    return rem, nil
}

// ✅ list reminders ของผู้ใช้
func (s *Service) ListMyReminders(userID uint, now time.Time, upcoming bool, limit int) ([]entity.AppointmentReminder, error) {
	return s.remRepo.ListByRecipient(userID, now, upcoming, limit)
}
