package jobs

import (
	"log"
	"time"

	"backend/internal/app/entity"
	"backend/internal/app/repository"
	notificationSvc "backend/internal/service/notification"
)

type ReminderWorker struct {
	remRepo *repository.AppointmentReminderRepository
	notiSvc *notificationSvc.Service
}

func NewReminderWorker(remRepo *repository.AppointmentReminderRepository, notiSvc *notificationSvc.Service) *ReminderWorker {
	return &ReminderWorker{remRepo: remRepo, notiSvc: notiSvc}
}

func (w *ReminderWorker) Run() {
	ticker := time.NewTicker(1 * time.Minute)
	defer ticker.Stop()

	log.Println("⏰ ReminderWorker started")

	for {
		now := time.Now()
		items, err := w.remRepo.FindDue(now, 200)
		if err != nil {
			log.Println("ReminderWorker FindDue error:", err)
			<-ticker.C
			continue
		}

		for _, r := range items {
			// ✅ ผูก appointment_id ให้ notification (ถ้ามี)
			var apptPtr *uint
			if r.AppointmentID != 0 {
				aid := r.AppointmentID
				apptPtr = &aid
			}

			n := &entity.Notification{
				AppointmentID:   apptPtr,
				RecipientUserID: r.RecipientUserID,
				SenderUserID:    r.RecipientUserID, // demo: ส่งเข้าตัวเอง
				EventType:       entity.EventFollowup,
				Topic:           r.Title,
				Message:         r.Message,
				IsRead:          false,
				IsDelete:        false,
			}

			if err := w.notiSvc.NotifyToUser(n); err != nil {
				log.Println("ReminderWorker notify error:", err)
				_ = w.remRepo.MarkFailed(r.ID, time.Now())
				continue
			}

			_ = w.remRepo.MarkSent(r.ID, time.Now())
		}

		<-ticker.C
	}
}
