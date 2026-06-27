package ws

import (
	"encoding/json"
	"sync"

	"github.com/gorilla/websocket"
)

type NotificationHub struct {
	mu    sync.RWMutex
	conns map[uint]map[*websocket.Conn]struct{}
}

func NewNotificationHub() *NotificationHub {
	return &NotificationHub{conns: make(map[uint]map[*websocket.Conn]struct{})}
}

func (h *NotificationHub) Register(userID uint, conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.conns[userID] == nil {
		h.conns[userID] = make(map[*websocket.Conn]struct{})
	}
	h.conns[userID][conn] = struct{}{}
}

func (h *NotificationHub) Unregister(userID uint, conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.conns[userID] == nil {
		return
	}
	delete(h.conns[userID], conn)
	if len(h.conns[userID]) == 0 {
		delete(h.conns, userID)
	}
}

func (h *NotificationHub) SendToUser(userID uint, payload any) {
	h.mu.RLock()
	conns := h.conns[userID]
	h.mu.RUnlock()
	if len(conns) == 0 {
		return
	}

	b, err := json.Marshal(payload)
	if err != nil {
		return
	}
	for c := range conns {
		_ = c.WriteMessage(websocket.TextMessage, b)
	}
}
