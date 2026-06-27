package repository

import (
	"time"

	"backend/internal/app/entity"
	"gorm.io/gorm"
)

type NotificationRepository struct {
	db *gorm.DB
}

func NewNotificationRepository(db *gorm.DB) *NotificationRepository {
	return &NotificationRepository{db: db}
}

func (r *NotificationRepository) Create(n *entity.Notification) error {
	return r.db.Create(n).Error
}

// ✅ เพิ่ม: create history
func (r *NotificationRepository) CreateHistory(h *entity.NotificationsHistory) error {
	return r.db.Create(h).Error
}

// ✅ ปรับให้เลือกได้ว่าจะเอา deleted มาด้วยไหม (trash tab ต้องใช้)
func (r *NotificationRepository) ListByRecipient(userID uint, limit int, includeDeleted bool) ([]entity.Notification, error) {
	if limit <= 0 {
		limit = 20
	}

	var items []entity.Notification
	q := r.db.		
	Preload("AcademicCalendar").
	Where("recipient_user_id = ?", userID)

	if !includeDeleted {
		q = q.Where("is_delete = false")
	}

	err := q.Order("created_at DESC").Limit(limit).Find(&items).Error
	return items, err
}

func (r *NotificationRepository) MarkRead(userID, id uint) error {
	now := time.Now()
	return r.db.Model(&entity.Notification{}).
		Where("id = ? AND recipient_user_id = ?", id, userID).
		Updates(map[string]any{
			"is_read": true,
			"read_at": &now,
		}).Error
}

// ✅ เพิ่ม: ตั้งค่าอ่าน/ยังไม่อ่าน (รองรับ read_at)
func (r *NotificationRepository) SetRead(userID, id uint, isRead bool) error {
	var readAt any = nil
	if isRead {
		now := time.Now()
		readAt = &now
	}

	return r.db.Model(&entity.Notification{}).
		Where("id = ? AND recipient_user_id = ?", id, userID).
		Updates(map[string]any{
			"is_read": isRead,
			"read_at": readAt,
		}).Error
}

// ✅ เพิ่ม: ลบ/กู้คืน (is_delete)
func (r *NotificationRepository) SetDeleted(userID, id uint, isDelete bool) error {
	return r.db.Model(&entity.Notification{}).
		Where("id = ? AND recipient_user_id = ?", id, userID).
		Update("is_delete", isDelete).Error
}
// ✅ Soft delete notifications ที่ผูกกับ academic_calendar_id
func (r *NotificationRepository) SoftDeleteByAcademicCalendarID(acID uint) error {
	return r.db.Model(&entity.Notification{}).
		Where("academic_calendar_id = ?", acID).
		Updates(map[string]any{
			"is_delete": true,
			"delete_at": time.Now(),
		}).Error
}
