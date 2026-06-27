package test

import (
	"context"
	"errors"
	"sort"
	"testing"
	"time"
)



type Notification struct {
	ID             uint
	RecipientUserID uint
	Topic          string
	Message        string

	CreatedAt time.Time

	IsRead    bool
	IsDeleted bool

	AppointmentID *uint
	ReminderAt    *time.Time
}

//
// ===== Repository Interface =====
// ในโปรเจคจริงของส้มๆ จะเป็น gorm repo ก็ได้ แต่ใน unit test เราใช้ in-memory แทน
//

type NotificationRepo interface {
	ListByRecipient(ctx context.Context, recipientID uint, includeDeleted bool, limit int) ([]Notification, error)
	GetByID(ctx context.Context, id uint) (Notification, error)
	Save(ctx context.Context, n Notification) (Notification, error)
}

var (
	ErrNotFound     = errors.New("not found")
	ErrForbidden    = errors.New("forbidden")
	ErrInvalidInput = errors.New("invalid input")
)

//
// ===== Service =====
// ใส่ logic ที่ต้องการทดสอบ: list/read/delete/restore/setReminder
//

type NotificationService struct {
	repo NotificationRepo
	now  func() time.Time
}

func NewNotificationService(repo NotificationRepo, now func() time.Time) *NotificationService {
	if now == nil {
		now = time.Now
	}
	return &NotificationService{repo: repo, now: now}
}

func (s *NotificationService) List(ctx context.Context, userID uint, tab string, limit int) ([]Notification, error) {
	includeDeleted := false
	if tab == "trash" {
		includeDeleted = true
	}
	items, err := s.repo.ListByRecipient(ctx, userID, includeDeleted, limit)
	if err != nil {
		return nil, err
	}

	// ให้ behavior ชัด: inbox ต้องไม่เห็น deleted, trash ต้องเห็นเฉพาะ deleted
	out := make([]Notification, 0, len(items))
	for _, n := range items {
		if tab == "inbox" && n.IsDeleted {
			continue
		}
		if tab == "trash" && !n.IsDeleted {
			continue
		}
		out = append(out, n)
	}

	// sort ใหม่→เก่าสุดท้าย
	sort.Slice(out, func(i, j int) bool {
		return out[i].CreatedAt.After(out[j].CreatedAt)
	})
	return out, nil
}

// ทำเครื่องหมายอ่านแล้ว (idempotent: อ่านแล้วกดซ้ำไม่ error)
func (s *NotificationService) MarkRead(ctx context.Context, userID, notiID uint) (Notification, error) {
	n, err := s.repo.GetByID(ctx, notiID)
	if err != nil {
		return Notification{}, err
	}
	if n.RecipientUserID != userID {
		return Notification{}, ErrForbidden
	}
	if n.IsDeleted {
		// จะอนุญาตให้ mark read ในถังขยะไหม? เลือก policy ที่ชัดเจน:
		// ในที่นี้ "ไม่ให้" เพื่อสอดคล้องการใช้งานทั่วไป
		return Notification{}, ErrInvalidInput
	}
	n.IsRead = true
	return s.repo.Save(ctx, n)
}

// ลบ (soft delete) idempotent: ลบแล้วลบซ้ำไม่ error
func (s *NotificationService) Delete(ctx context.Context, userID, notiID uint) (Notification, error) {
	n, err := s.repo.GetByID(ctx, notiID)
	if err != nil {
		return Notification{}, err
	}
	if n.RecipientUserID != userID {
		return Notification{}, ErrForbidden
	}
	n.IsDeleted = true
	return s.repo.Save(ctx, n)
}

// กู้คืนจากถังขยะ
func (s *NotificationService) Restore(ctx context.Context, userID, notiID uint) (Notification, error) {
	n, err := s.repo.GetByID(ctx, notiID)
	if err != nil {
		return Notification{}, err
	}
	if n.RecipientUserID != userID {
		return Notification{}, ErrForbidden
	}
	if !n.IsDeleted {
		return Notification{}, ErrInvalidInput
	}
	n.IsDeleted = false
	return s.repo.Save(ctx, n)
}

// ตั้งเตือนซ้ำ (เลือก policy: ต้องเป็น noti ที่ผูกนัดหมาย + เวลาเตือนต้องอยู่อนาคต)
func (s *NotificationService) SetReminder(ctx context.Context, userID, notiID uint, reminderAt time.Time) (Notification, error) {
	n, err := s.repo.GetByID(ctx, notiID)
	if err != nil {
		return Notification{}, err
	}
	if n.RecipientUserID != userID {
		return Notification{}, ErrForbidden
	}
	if n.IsDeleted {
		return Notification{}, ErrInvalidInput
	}
	if n.AppointmentID == nil {
		return Notification{}, ErrInvalidInput
	}
	if !reminderAt.After(s.now()) {
		return Notification{}, ErrInvalidInput
	}
	n.ReminderAt = &reminderAt
	return s.repo.Save(ctx, n)
}

//
// ===== In-memory repo for unit test =====
//

type memRepo struct {
	m map[uint]Notification
}

func newMemRepo(seed []Notification) *memRepo {
	m := make(map[uint]Notification)
	for _, n := range seed {
		m[n.ID] = n
	}
	return &memRepo{m: m}
}

func (r *memRepo) ListByRecipient(ctx context.Context, recipientID uint, includeDeleted bool, limit int) ([]Notification, error) {
	out := []Notification{}
	for _, n := range r.m {
		if n.RecipientUserID != recipientID {
			continue
		}
		// includeDeleted แค่หมายถึง "อาจจะส่ง deleted มาด้วย" แล้วให้ service กรองอีกที
		if !includeDeleted && n.IsDeleted {
			continue
		}
		out = append(out, n)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].CreatedAt.After(out[j].CreatedAt) })
	if limit > 0 && len(out) > limit {
		out = out[:limit]
	}
	return out, nil
}

func (r *memRepo) GetByID(ctx context.Context, id uint) (Notification, error) {
	n, ok := r.m[id]
	if !ok {
		return Notification{}, ErrNotFound
	}
	return n, nil
}

func (r *memRepo) Save(ctx context.Context, n Notification) (Notification, error) {
	r.m[n.ID] = n
	return n, nil
}

//
// ===== Test Cases =====
//

func TestNotification_List_Inbox_Trash(t *testing.T) {
	now := time.Date(2026, 1, 8, 10, 0, 0, 0, time.UTC)
	apptID := uint(101)

	repo := newMemRepo([]Notification{
		{ID: 1, RecipientUserID: 999, Topic: "A", Message: "a", CreatedAt: now.Add(-1 * time.Hour), IsDeleted: false},
		{ID: 2, RecipientUserID: 999, Topic: "B", Message: "b", CreatedAt: now.Add(-2 * time.Hour), IsDeleted: true},
		{ID: 3, RecipientUserID: 999, Topic: "C", Message: "c", CreatedAt: now.Add(-3 * time.Hour), IsDeleted: false, AppointmentID: &apptID},
		{ID: 4, RecipientUserID: 111, Topic: "OtherUser", Message: "x", CreatedAt: now, IsDeleted: false},
	})

	svc := NewNotificationService(repo, func() time.Time { return now })

	// Inbox: ไม่ควรเห็นตัวที่ deleted
	inbox, err := svc.List(context.Background(), 999, "inbox", 50)
	if err != nil {
		t.Fatalf("List inbox error: %v", err)
	}
	if len(inbox) != 2 {
		t.Fatalf("expected inbox 2, got %d", len(inbox))
	}
	for _, n := range inbox {
		if n.IsDeleted {
			t.Fatalf("inbox should not include deleted noti: %+v", n)
		}
	}

	// Trash: ควรเห็นเฉพาะ deleted
	trash, err := svc.List(context.Background(), 999, "trash", 50)
	if err != nil {
		t.Fatalf("List trash error: %v", err)
	}
	if len(trash) != 1 {
		t.Fatalf("expected trash 1, got %d", len(trash))
	}
	if !trash[0].IsDeleted || trash[0].ID != 2 {
		t.Fatalf("expected deleted id=2, got %+v", trash[0])
	}
}

func TestNotification_MarkRead(t *testing.T) {
	now := time.Date(2026, 1, 8, 10, 0, 0, 0, time.UTC)
	repo := newMemRepo([]Notification{
		{ID: 1, RecipientUserID: 999, Topic: "T", Message: "M", CreatedAt: now, IsRead: false, IsDeleted: false},
		{ID: 2, RecipientUserID: 111, Topic: "Other", Message: "X", CreatedAt: now},
		{ID: 3, RecipientUserID: 999, Topic: "Deleted", Message: "D", CreatedAt: now, IsDeleted: true},
	})
	svc := NewNotificationService(repo, func() time.Time { return now })

	t.Run("success mark read -> is_read true + show 'อ่านแล้ว' on UI", func(t *testing.T) {
		updated, err := svc.MarkRead(context.Background(), 999, 1)
		if err != nil {
			t.Fatalf("expected nil err, got %v", err)
		}
		if !updated.IsRead {
			t.Fatalf("expected IsRead=true")
		}
	})

	t.Run("idempotent: already read -> still ok", func(t *testing.T) {
		_, _ = svc.MarkRead(context.Background(), 999, 1)
		updated, err := svc.MarkRead(context.Background(), 999, 1)
		if err != nil {
			t.Fatalf("expected nil err, got %v", err)
		}
		if !updated.IsRead {
			t.Fatalf("expected IsRead=true")
		}
	})

	t.Run("forbidden: different recipient", func(t *testing.T) {
		_, err := svc.MarkRead(context.Background(), 999, 2)
		if !errors.Is(err, ErrForbidden) {
			t.Fatalf("expected ErrForbidden, got %v", err)
		}
	})

	t.Run("invalid: cannot mark read deleted noti", func(t *testing.T) {
		_, err := svc.MarkRead(context.Background(), 999, 3)
		if !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})
}

func TestNotification_Delete_And_Restore(t *testing.T) {
	now := time.Date(2026, 1, 8, 10, 0, 0, 0, time.UTC)
	repo := newMemRepo([]Notification{
		{ID: 1, RecipientUserID: 999, Topic: "T", Message: "M", CreatedAt: now, IsDeleted: false},
		{ID: 2, RecipientUserID: 999, Topic: "AlreadyDeleted", Message: "D", CreatedAt: now, IsDeleted: true},
	})
	svc := NewNotificationService(repo, func() time.Time { return now })

	t.Run("delete -> move to trash", func(t *testing.T) {
		updated, err := svc.Delete(context.Background(), 999, 1)
		if err != nil {
			t.Fatalf("expected nil err, got %v", err)
		}
		if !updated.IsDeleted {
			t.Fatalf("expected IsDeleted=true")
		}
	})

	t.Run("delete idempotent: delete again ok", func(t *testing.T) {
		_, _ = svc.Delete(context.Background(), 999, 1)
		updated, err := svc.Delete(context.Background(), 999, 1)
		if err != nil {
			t.Fatalf("expected nil err, got %v", err)
		}
		if !updated.IsDeleted {
			t.Fatalf("expected IsDeleted=true")
		}
	})

	t.Run("restore: only deleted can restore", func(t *testing.T) {
		updated, err := svc.Restore(context.Background(), 999, 2)
		if err != nil {
			t.Fatalf("expected nil err, got %v", err)
		}
		if updated.IsDeleted {
			t.Fatalf("expected IsDeleted=false after restore")
		}
	})

	t.Run("restore invalid: not deleted", func(t *testing.T) {
		_, _ = svc.Restore(context.Background(), 999, 2) // now already restored => not deleted
		_, err := svc.Restore(context.Background(), 999, 2)
		if !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})
}

func TestNotification_SetReminder(t *testing.T) {
	now := time.Date(2026, 1, 8, 10, 0, 0, 0, time.UTC)
	apptID := uint(101)

	repo := newMemRepo([]Notification{
		{ID: 1, RecipientUserID: 999, Topic: "Appt", Message: "OK", CreatedAt: now, AppointmentID: &apptID},
		{ID: 2, RecipientUserID: 999, Topic: "NoAppt", Message: "X", CreatedAt: now, AppointmentID: nil},
		{ID: 3, RecipientUserID: 999, Topic: "Deleted", Message: "D", CreatedAt: now, AppointmentID: &apptID, IsDeleted: true},
	})
	svc := NewNotificationService(repo, func() time.Time { return now })

	t.Run("success: appointment noti can set reminder in future", func(t *testing.T) {
		rAt := now.Add(2 * time.Hour)
		updated, err := svc.SetReminder(context.Background(), 999, 1, rAt)
		if err != nil {
			t.Fatalf("expected nil err, got %v", err)
		}
		if updated.ReminderAt == nil || !updated.ReminderAt.Equal(rAt) {
			t.Fatalf("expected reminderAt=%v, got %+v", rAt, updated.ReminderAt)
		}
	})

	t.Run("invalid: reminder must be in future", func(t *testing.T) {
		rAt := now.Add(-1 * time.Minute)
		_, err := svc.SetReminder(context.Background(), 999, 1, rAt)
		if !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("invalid: noti not linked appointment cannot set reminder", func(t *testing.T) {
		rAt := now.Add(1 * time.Hour)
		_, err := svc.SetReminder(context.Background(), 999, 2, rAt)
		if !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("invalid: cannot set reminder on deleted noti", func(t *testing.T) {
		rAt := now.Add(1 * time.Hour)
		_, err := svc.SetReminder(context.Background(), 999, 3, rAt)
		if !errors.Is(err, ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})
}
