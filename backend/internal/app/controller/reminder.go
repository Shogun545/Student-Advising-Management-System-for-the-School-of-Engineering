package controller

import (
	"net/http"
	"strconv"
	"time"

	reminderSvc "backend/internal/service/reminder"
	"github.com/gin-gonic/gin"
)

type ReminderController struct {
	Service *reminderSvc.Service
}

func NewReminderController(s *reminderSvc.Service) *ReminderController {
	return &ReminderController{Service: s}
}

type createReminderReq struct {
	AppointmentID uint   `json:"appointment_id"`
	AppointmentAt string `json:"appointment_at"` // RFC3339
	Days          int    `json:"days"`
	Hours         int    `json:"hours"`
	Minutes       int    `json:"minutes"`
	Title         string `json:"title"`
	Message       string `json:"message"`
}

// ✅ เพิ่ม appointment_at (optional)
type createReminderAtReq struct {
	AppointmentID uint   `json:"appointment_id"`
	ScheduledAt   string `json:"scheduled_at"` // RFC3339

	// optional: วันนัดจริง (ถ้ามี)
	AppointmentAt string `json:"appointment_at"` // RFC3339

	Title   string `json:"title"`
	Message string `json:"message"`
}

func getUserIDFromCtx(c *gin.Context) (uint, bool) {
	v, ok := c.Get("user_id")
	if !ok {
		return 0, false
	}
	switch t := v.(type) {
	case uint:
		return t, true
	case int:
		return uint(t), true
	case float64:
		return uint(t), true
	default:
		return 0, false
	}
}

// POST /api/reminders (แบบเดิม: offset)
func (ctl *ReminderController) Create(c *gin.Context) {
	userID, ok := getUserIDFromCtx(c)
	if !ok || userID == 0 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var req createReminderReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid body"})
		return
	}

	apptAt, err := time.Parse(time.RFC3339, req.AppointmentAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "appointment_at must be RFC3339 เช่น 2026-01-05T10:00:00+07:00"})
		return
	}

	rem, err := ctl.Service.CreateReminder(reminderSvc.CreateReminderInput{
		AppointmentID:   req.AppointmentID,
		RecipientUserID: userID,
		AppointmentAt:   apptAt,
		Days:            req.Days,
		Hours:           req.Hours,
		Minutes:         req.Minutes,
		Title:           req.Title,
		Message:         req.Message,
	})
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"ok":           true,
		"reminder_id":  rem.ID,
		"scheduled_at": rem.ScheduledAt,
		"status":       rem.Status,
	})
}

// POST /api/reminders/at (ทางเลือก A: ตั้งเวลาเตือนเอง)
func (ctl *ReminderController) CreateAt(c *gin.Context) {
	userID, ok := getUserIDFromCtx(c)
	if !ok || userID == 0 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var req createReminderAtReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid body"})
		return
	}

	scheduledAt, err := time.Parse(time.RFC3339, req.ScheduledAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "scheduled_at must be RFC3339 เช่น 2026-01-10T15:30:00+07:00"})
		return
	}

	var apptAt time.Time
	if req.AppointmentAt != "" {
		apptAt, err = time.Parse(time.RFC3339, req.AppointmentAt)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "appointment_at must be RFC3339"})
			return
		}
	}

	rem, err := ctl.Service.CreateReminderAt(reminderSvc.CreateReminderAtInput{
		AppointmentID:   req.AppointmentID,
		RecipientUserID: userID,
		ScheduledAt:     scheduledAt,
		AppointmentAt:   apptAt, // ✅ ส่งเข้า service
		Title:           req.Title,
		Message:         req.Message,
	})
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"ok":           true,
		"reminder_id":  rem.ID,
		"scheduled_at": rem.ScheduledAt,
		"status":       rem.Status,
	})
}

// GET /api/reminders
func (ctl *ReminderController) ListMine(c *gin.Context) {
	userID, ok := getUserIDFromCtx(c)
	if !ok || userID == 0 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	limit := 200
	if q := c.Query("limit"); q != "" {
		if n, err := strconv.Atoi(q); err == nil && n > 0 && n <= 500 {
			limit = n
		}
	}

	upcoming := true
	if q := c.Query("upcoming"); q != "" {
		if q == "0" || q == "false" {
			upcoming = false
		}
	}

	items, err := ctl.Service.ListMyReminders(userID, time.Now(), upcoming, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "list reminders failed"})
		return
	}

	c.JSON(http.StatusOK, items)
}
