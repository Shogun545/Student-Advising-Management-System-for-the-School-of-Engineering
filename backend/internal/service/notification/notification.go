package notification

import (
	"backend/internal/app/entity"
	"backend/internal/app/repository"
	"backend/internal/ws"
)

type Service struct {
	repo *repository.NotificationRepository
	hub  *ws.NotificationHub
}

func NewNotificationService(
	repo *repository.NotificationRepository,
	hub *ws.NotificationHub,
) *Service {
	return &Service{repo: repo, hub: hub}
}

func (s *Service) NotifyToUser(n *entity.Notification) error {
    // 1) save notification
    if err := s.repo.Create(n); err != nil {
        return err
    }

    // 2) save history snapshot
    h := &entity.NotificationsHistory{
        NotificationID:    n.ID,                 
        AppointmentID:     n.AppointmentID,
        RecipientUserID:   n.RecipientUserID,
        EventType:         n.EventType,
        TitleSnapshot:     n.Topic,
        MessageSnapshot:   n.Message,
        AcademicCalendarID: n.AcademicCalendarID,  
    }

    if err := s.repo.CreateHistory(h); err != nil {
        return err
    }

    // 3) push realtime
    s.hub.SendToUser(n.RecipientUserID, n)
    return nil
}
