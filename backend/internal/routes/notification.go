package routes

import (
	"net/http"
	"strconv"

	"backend/config"
	"backend/internal/app/controller"
	"backend/internal/app/repository"
	"backend/internal/middlewares"
	notification "backend/internal/service/notification"
	"backend/internal/ws"

	"github.com/gin-gonic/gin"
)

func SetupNotificationRoutes(r *gin.Engine, hub *ws.NotificationHub) {
	db := config.DB()

	repo := repository.NewNotificationRepository(db)
	svc := notification.NewNotificationService(repo, hub)

	wsController := controller.NewNotificationWSController(hub)
	devController := controller.NewNotificationDevController(svc)

	// WS
	r.GET("/ws/notifications", wsController.ServeWS)

	// dev
	r.POST("/dev/notify/me", middlewares.AuthMiddleware(), devController.NotifyMe)

	api := r.Group("/api")
	api.Use(middlewares.AuthMiddleware())
	{
		// ✅ helper: user_id from context
		getUID := func(c *gin.Context) (uint, bool) {
			uidAny, ok := c.Get("user_id")
			if !ok {
				return 0, false
			}
			switch v := uidAny.(type) {
			case uint:
				return v, true
			case int:
				return uint(v), true
			case float64:
				return uint(v), true
			default:
				return 0, false
			}
		}

		// ✅ GET /api/notifications?limit=50&include_deleted=1
		api.GET("/notifications", func(c *gin.Context) {
			uid, ok := getUID(c)
			if !ok || uid == 0 {
				c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
				return
			}

			limit := 20
			if q := c.Query("limit"); q != "" {
				if n, err := strconv.Atoi(q); err == nil && n > 0 && n <= 200 {
					limit = n
				}
			}

			includeDeleted := false
			if c.Query("include_deleted") == "1" || c.Query("include_deleted") == "true" {
				includeDeleted = true
			}

			items, err := repo.ListByRecipient(uid, limit, includeDeleted)
			if err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "list notifications failed"})
				return
			}
			c.JSON(http.StatusOK, items)
		})

		// ✅ PATCH /api/notifications/:id  (รองรับ frontend ตัวใหม่)
		type patchNotiReq struct {
			IsRead   *bool   `json:"is_read"`
			ReadAt   *string `json:"read_at"`   // รับไว้เฉยๆ (repo จะ set read_at เองตอน is_read=true)
			IsDelete *bool   `json:"is_delete"` // สำคัญ: ตรงกับ frontend
		}

		api.PATCH("/notifications/:id", func(c *gin.Context) {
			uid, ok := getUID(c)
			if !ok || uid == 0 {
				c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
				return
			}

			id64, err := strconv.ParseUint(c.Param("id"), 10, 64)
			if err != nil || id64 == 0 {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
				return
			}
			id := uint(id64)

			var req patchNotiReq
			if err := c.ShouldBindJSON(&req); err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid json"})
				return
			}

			// ต้องส่งอย่างน้อย 1 field
			if req.IsRead == nil && req.IsDelete == nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "nothing to update"})
				return
			}

			if req.IsRead != nil {
				if err := repo.SetRead(uid, id, *req.IsRead); err != nil {
					c.JSON(http.StatusInternalServerError, gin.H{"error": "update read failed"})
					return
				}
			}

			if req.IsDelete != nil {
				if err := repo.SetDeleted(uid, id, *req.IsDelete); err != nil {
					c.JSON(http.StatusInternalServerError, gin.H{"error": "update delete failed"})
					return
				}
			}

			c.JSON(http.StatusOK, gin.H{"ok": true})
		})

		// (optional เดิม) ✅ PATCH /api/notifications/:id/read
		api.PATCH("/notifications/:id/read", func(c *gin.Context) {
			uid, ok := getUID(c)
			if !ok || uid == 0 {
				c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
				return
			}

			id64, err := strconv.ParseUint(c.Param("id"), 10, 64)
			if err != nil || id64 == 0 {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
				return
			}

			if err := repo.MarkRead(uid, uint(id64)); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "mark read failed"})
				return
			}
			c.JSON(http.StatusOK, gin.H{"ok": true})
		})
	}
}
