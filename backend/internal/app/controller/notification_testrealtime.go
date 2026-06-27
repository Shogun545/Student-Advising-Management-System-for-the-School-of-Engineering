package controller

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"backend/internal/app/entity"
	notification "backend/internal/service/notification"
)

type NotificationDevController struct {
	Service *notification.Service
}

func NewNotificationDevController(s *notification.Service) *NotificationDevController {
	return &NotificationDevController{Service: s}
}

type devNotifyReq struct {
	Title   string `json:"title"`
	Message string `json:"message"`
}

func getUserIDFromContext(c *gin.Context) (uint, bool) {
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

// POST /dev/notify/me (ควรใส่ AuthMiddleware ครอบ route)
func (ctl *NotificationDevController) NotifyMe(c *gin.Context) {
	userID, ok := getUserIDFromContext(c)
	if !ok || userID == 0 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var req devNotifyReq
	_ = c.ShouldBindJSON(&req)
	if req.Title == "" {
		req.Title = "ทดสอบ"
	}
	if req.Message == "" {
		req.Message = "แจ้งเตือน realtime สำเร็จ"
	}

	n := &entity.Notification{
		RecipientUserID: userID,
		SenderUserID:    userID,
		EventType:       entity.EventUniEvent,
		Topic:           req.Title,
		Message:         req.Message,
	}

	if err := ctl.Service.NotifyToUser(n); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "notify failed"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"ok": true, "notification_id": n.ID})
}
