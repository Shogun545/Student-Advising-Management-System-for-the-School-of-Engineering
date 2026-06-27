package controller

/*import (
	"net/http"

	notificationSvc "backend/internal/service/notification"

	"github.com/gin-gonic/gin"
)

type UniversityEventController struct {
	svc notificationSvc.NotificationService
}

func NewUniversityEventController(svc notificationSvc.NotificationService) *UniversityEventController {
	return &UniversityEventController{svc: svc}
}

func (ctr *UniversityEventController) Broadcast(c *gin.Context) {
	role := c.GetString("role")
	if role != "ADMIN" {
		c.JSON(http.StatusForbidden, gin.H{"error": "admin only"})
		return
	}

	uid := c.GetUint("user_id")

	var req struct {
		Title   string `json:"title"`
		Message string `json:"message"`
	}
	_ = c.ShouldBindJSON(&req)

	n, _ := ctr.svc.BroadcastUniversityEvent(req.Title, req.Message, uid)
	c.JSON(http.StatusOK, gin.H{"created": n})
}
*/