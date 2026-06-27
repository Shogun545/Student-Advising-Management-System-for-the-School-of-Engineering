package controller

import (
	"backend/internal/app/dto"
	"backend/internal/app/entity" // ✅ Import Entity เพื่อเรียกใช้ Validate()
	"backend/internal/service/academiccalendar"
	"fmt"
	"net/http"
	"time" // ✅ Import time เพื่อแปลงวันที่
	"log"
	"github.com/gin-gonic/gin"
	notification "backend/internal/service/notification"
	"backend/internal/app/repository"


)

type AcademicCalendarController struct {
	Service *service.AcademicCalendarService
	NotiSvc *notification.Service
	UserRepo *repository.UserRepository

}

func NewAcademicCalendarController(
	s *service.AcademicCalendarService,
	n *notification.Service,
	u *repository.UserRepository,
) *AcademicCalendarController {
	return &AcademicCalendarController{
		Service:  s,
		NotiSvc:  n,
		UserRepo: u, // ✅ ต้องเพิ่มบรรทัดนี้ เพื่อเอาค่า u ที่รับเข้ามาใส่ใน Struct
	}
}


func (ctrl *AcademicCalendarController) GetHolidaysByYear(c *gin.Context) {
	yearStr := c.Query("year")
	if yearStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Year is required"})
		return
	}

	response, err := ctrl.Service.GetHolidaysByYear(yearStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, response)
}

func (ctrl *AcademicCalendarController) CreateEvent(c *gin.Context) {
	var req dto.EventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลที่ส่งมาไม่ถูกต้อง"})
		return
	}
	
	// -----------------------------------------------------
	// ✅ สร้าง Entity จำลองเพื่อเรียกใช้ฟังก์ชัน Validate()
	// -----------------------------------------------------
	startStr := fmt.Sprintf("%s %s", req.StartDate, req.StartTime)
	endStr := fmt.Sprintf("%s %s", req.EndDate, req.EndTime)
	
	startTime, errStart := time.Parse("2006-01-02 15:04", startStr)
	endTime, errEnd := time.Parse("2006-01-02 15:04", endStr)

	if errStart != nil || errEnd != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "รูปแบบวันเวลาไม่ถูกต้อง"})
		return
	}

	tempEvent := entity.AcademicCalendar{
		EventName:     req.Title,
		EventType:     req.Type,
		StartDateTime: startTime,
		EndDateTime:   endTime,
	}

	// เรียกฟังก์ชัน Validate ที่อยู่ใน Entity
	if err := tempEvent.Validate(); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// -----------------------------------------------------

	userID, exists := c.Get("user_id") 
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: User ID not found in context"})
		return
	}

	switch v := userID.(type) {
	case uint:
		req.AdminID = v
	case float64:
		req.AdminID = uint(v)
	case int:
		req.AdminID = uint(v)
	}

	event, err := ctrl.Service.CreateEvent(req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// ✅ เพิ่มตรงนี้ (1) log ว่า create event ผ่านจริง
log.Printf("DEBUG event created id=%d admin_id=%d title=%s", event.ID, req.AdminID, event.EventName)

// ✅ broadcast ไปนักศึกษาทุกคน
ids, err := ctrl.UserRepo.ListStudentUserIDsFromProfiles()

// ✅ เพิ่มตรงนี้ (2) log ว่าได้ student กี่คน
log.Printf("DEBUG ListStudentUserIDs err=%v count=%d ids=%v", err, len(ids), ids)

// ✅ broadcast ไปนักศึกษาทุกคน (และ log ถ้าสร้าง noti ไม่สำเร็จ)
if err != nil {
	log.Printf("❌ ListStudentUserIDs failed: %v", err)
} else {
	for _, uid := range ids {
		noti := &entity.Notification{
			RecipientUserID:    uid,
			SenderUserID:       req.AdminID,
			EventType:          entity.EventUniEvent,
			Topic:              "มีกิจกรรมใหม่ในปฏิทินมหาวิทยาลัย",
			Message:            event.EventName,
			AcademicCalendarID: &event.ID,
		}

		if err := ctrl.NotiSvc.NotifyToUser(noti); err != nil {
			log.Printf("❌ create noti failed (uid=%d, event_id=%d): %v", uid, event.ID, err)
		}
	}
}
// ✅ broadcast ไป advisor ทุกคน
advisorIDs, errA := ctrl.UserRepo.ListAdvisorUserIDsFromProfiles()
log.Printf("DEBUG ListAdvisorUserIDs err=%v count=%d ids=%v", errA, len(advisorIDs), advisorIDs)

if errA != nil {
    log.Printf("❌ ListAdvisorUserIDs failed: %v", errA)
} else {
    for _, uid := range advisorIDs {
        noti := &entity.Notification{
            RecipientUserID:    uid,
            SenderUserID:       req.AdminID,
            EventType:          entity.EventUniEvent,
            Topic:              "มีกิจกรรมใหม่ในปฏิทินมหาวิทยาลัย",
            Message:            event.EventName,
            AcademicCalendarID: &event.ID,
        }
        if err := ctrl.NotiSvc.NotifyToUser(noti); err != nil {
            log.Printf("❌ create noti failed (advisor uid=%d, event_id=%d): %v", uid, event.ID, err)
        }
    }
}
// ✅ response ต้องอยู่นอก if/for
c.JSON(http.StatusOK, gin.H{"message": "Event created", "data": event})
}

func (ctrl *AcademicCalendarController) UpdateEvent(c *gin.Context) {
	id := c.Param("id")
	var req dto.EventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// -----------------------------------------------------
	// ✅ Validate Logic
	// -----------------------------------------------------
	startStr := fmt.Sprintf("%s %s", req.StartDate, req.StartTime)
	endStr := fmt.Sprintf("%s %s", req.EndDate, req.EndTime)
	
	startTime, errStart := time.Parse("2006-01-02 15:04", startStr)
	endTime, errEnd := time.Parse("2006-01-02 15:04", endStr)

	if errStart != nil || errEnd != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "รูปแบบวันเวลาไม่ถูกต้อง"})
		return
	}

	tempEvent := entity.AcademicCalendar{
		EventName:     req.Title,
		EventType:     req.Type,
		StartDateTime: startTime,
		EndDateTime:   endTime,
	}

	if err := tempEvent.Validate(); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// -----------------------------------------------------

	if err := ctrl.Service.UpdateEvent(id, req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Event updated"})
}

func (ctrl *AcademicCalendarController) DeleteEvent(c *gin.Context) {
	id := c.Param("id")
	if err := ctrl.Service.DeleteEvent(id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Event and associated time deleted"})
}