package controller

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/gorilla/websocket"

	"backend/internal/ws"
)

type NotificationWSController struct {
	Hub *ws.NotificationHub
}

func NewNotificationWSController(hub *ws.NotificationHub) *NotificationWSController {
	return &NotificationWSController{Hub: hub}
}

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true }, // dev
}

// NOTE:
// - ไม่มี jwtSecret() ในไฟล์นี้แล้ว เพื่อเลี่ยง redeclared
// - จะใช้ jwtSecret() ที่ประกาศอยู่ใน auth.go (package controller เดียวกัน)

func userIDFromToken(tokenString string) (uint, error) {
	claims := jwt.MapClaims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(t *jwt.Token) (any, error) {
		if t.Method != jwt.SigningMethodHS256 {
			return nil, fmt.Errorf("unexpected signing method")
		}
		// ใช้ jwtSecret() จาก auth.go
		return jwtSecret(), nil
	})
	if err != nil || !token.Valid {
		return 0, fmt.Errorf("invalid token")
	}

	uid, ok := claims["user_id"]
	if !ok {
		return 0, fmt.Errorf("missing user_id in token")
	}

	switch v := uid.(type) {
	case float64:
		return uint(v), nil
	case int:
		return uint(v), nil
	case uint:
		return v, nil
	default:
		return 0, fmt.Errorf("user_id has invalid type")
	}
}

// GET /ws/notifications?token=...
func (ctl *NotificationWSController) ServeWS(c *gin.Context) {
	token := c.Query("token")
	if token == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
		return
	}

	userID, err := userIDFromToken(token)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}
	defer conn.Close()

	ctl.Hub.Register(userID, conn)
	defer ctl.Hub.Unregister(userID, conn)

	for {
		if _, _, err := conn.ReadMessage(); err != nil {
			break
		}
	}
}
