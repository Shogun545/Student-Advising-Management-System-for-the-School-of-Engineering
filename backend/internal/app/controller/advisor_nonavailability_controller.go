package controller

import (
	"backend/internal/app/dto"
	"backend/internal/app/entity"
	service "backend/internal/service/advisornonavailability"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

type AdvisorAvailabilityController struct {
	Service *service.AdvisorAvailabilityService
}

func NewAdvisorAvailabilityController(s *service.AdvisorAvailabilityService) *AdvisorAvailabilityController {
	return &AdvisorAvailabilityController{Service: s}
}

var thaiDayMap = map[string]time.Weekday{
	"อาทิตย์": time.Sunday, "จันทร์": time.Monday, "อังคาร": time.Tuesday,
	"พุธ": time.Wednesday, "พฤหัสบดี": time.Thursday, "ศุกร์": time.Friday, "เสาร์": time.Saturday,
}

func (ctrl *AdvisorAvailabilityController) GetMySchedule(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: User ID not found in context"})
		return
	}

	var advisorID uint
	switch v := userID.(type) {
	case uint:
		advisorID = v
	case float64:
		advisorID = uint(v)
	case int:
		advisorID = uint(v)
	default:
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid User ID format"})
		return
	}

	response, err := ctrl.Service.GetMySchedule(advisorID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, response)
}

func (ctrl *AdvisorAvailabilityController) Create(c *gin.Context) {
	var req dto.CreateAvailabilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลที่ส่งมาไม่ถูกต้อง"})
		return
	}

	loc, err := time.LoadLocation("Asia/Bangkok")
	if err != nil {
		loc = time.FixedZone("ICT", 7*60*60)
	}

	rawStartTime, errStart := time.ParseInLocation("15:04", req.StartTime, loc)
	rawEndTime, errEnd := time.ParseInLocation("15:04", req.EndTime, loc)

	if errStart != nil || errEnd != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "รูปแบบเวลาไม่ถูกต้อง (HH:mm)"})
		return
	}

	var dateOnly time.Time
	var dayString string

	parsedDate, errDate := time.ParseInLocation("2006-01-02", req.Day, loc)

	if errDate == nil {
		dateOnly = time.Date(parsedDate.Year(), parsedDate.Month(), parsedDate.Day(), 0, 0, 0, 0, loc)
		thaiDays := []string{"อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"}
		dayString = thaiDays[dateOnly.Weekday()]
	} else {
		targetWeekday, ok := thaiDayMap[req.Day]
		if !ok {
			c.JSON(http.StatusBadRequest, gin.H{"error": "ระบุวันไม่ถูกต้อง (จันทร์-อาทิตย์ หรือ YYYY-MM-DD)"})
			return
		}

		now := time.Now().In(loc)
		daysUntil := int(targetWeekday) - int(now.Weekday())
		if daysUntil < 0 {
			daysUntil += 7
		}
		representativeDay := now.AddDate(0, 0, daysUntil)

		dateOnly = time.Date(
			representativeDay.Year(), representativeDay.Month(), representativeDay.Day(),
			0, 0, 0, 0, loc,
		)
		dayString = req.Day
	}

	fullStartTime := time.Date(
		dateOnly.Year(), dateOnly.Month(), dateOnly.Day(),
		rawStartTime.Hour(), rawStartTime.Minute(), 0, 0, loc,
	)

	fullEndTime := time.Date(
		dateOnly.Year(), dateOnly.Month(), dateOnly.Day(),
		rawEndTime.Hour(), rawEndTime.Minute(), 0, 0, loc,
	)

	if fullEndTime.Before(fullStartTime) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น"})
		return
	}

	isRecurring := true
	if req.Type == "other" {
		isRecurring = false
	}

	tempAdvisorNav := entity.AdvisorNonAvailability{
		TypeAvailabillity: req.Type,
		Day:               dayString,
		Date:              dateOnly,
		IsRecurring:       isRecurring,
		Location:          req.Room,
		Term:              req.Term,
		AcademicYear:      req.AcademicYear, // ✅ [เพิ่ม] บันทึกปีการศึกษา
	}

	timeSlot := entity.TimeNonAvailability{
		StartTime: fullStartTime,
		EndTime:   fullEndTime,
	}

	if req.Type == "lecture" {
		timeSlot.SubjectsID = strToPtr(req.CourseCode)
		timeSlot.Subjects = strToPtr(req.CourseName)
	} else {
		timeSlot.Title = strToPtr(req.CourseCode)
		timeSlot.Description = strToPtr(req.CourseName)
	}

	tempAdvisorNav.TimeNonAvailability = timeSlot

	if err := tempAdvisorNav.Validate(); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	switch v := userID.(type) {
	case uint:
		tempAdvisorNav.AdvisorID = v
	case float64:
		tempAdvisorNav.AdvisorID = uint(v)
	case int:
		tempAdvisorNav.AdvisorID = uint(v)
	}

	if err := ctrl.Service.Create(&tempAdvisorNav, &timeSlot); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Schedule created", "id": tempAdvisorNav.ID})
}

func (ctrl *AdvisorAvailabilityController) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	var req dto.CreateAvailabilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง"})
		return
	}

	loc, err := time.LoadLocation("Asia/Bangkok")
	if err != nil {
		loc = time.FixedZone("ICT", 7*60*60)
	}

	var dateOnly time.Time
	var dayString string

	parsedDate, errDate := time.ParseInLocation("2006-01-02", req.Day, loc)

	if errDate == nil {
		dateOnly = time.Date(parsedDate.Year(), parsedDate.Month(), parsedDate.Day(), 0, 0, 0, 0, loc)
		thaiDays := []string{"อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"}
		dayString = thaiDays[dateOnly.Weekday()]
	} else {
		targetWeekday, ok := thaiDayMap[req.Day]
		if !ok {
			dayString = req.Day
		} else {
			dayString = req.Day
		}
		now := time.Now().In(loc)
		daysUntil := int(targetWeekday) - int(now.Weekday())
		if daysUntil < 0 {
			daysUntil += 7
		}
		representativeDay := now.AddDate(0, 0, daysUntil)
		dateOnly = time.Date(representativeDay.Year(), representativeDay.Month(), representativeDay.Day(), 0, 0, 0, 0, loc)
	}

	rawStartTime, _ := time.ParseInLocation("15:04", req.StartTime, loc)
	rawEndTime, _ := time.ParseInLocation("15:04", req.EndTime, loc)

	fullStartTime := time.Date(dateOnly.Year(), dateOnly.Month(), dateOnly.Day(), rawStartTime.Hour(), rawStartTime.Minute(), 0, 0, loc)
	fullEndTime := time.Date(dateOnly.Year(), dateOnly.Month(), dateOnly.Day(), rawEndTime.Hour(), rawEndTime.Minute(), 0, 0, loc)

	if fullEndTime.Before(fullStartTime) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น"})
		return
	}

	updates := map[string]interface{}{
		"type_availabillity": req.Type,
		"day":                dayString,
		"location":           req.Room,
		"date":               dateOnly,
		"term":               req.Term,
		"academic_year":      req.AcademicYear, // ✅ [เพิ่ม] อัปเดตปีการศึกษา
	}

	timeUpdates := map[string]interface{}{
		"start_time": fullStartTime,
		"end_time":   fullEndTime,
	}

	if req.Type == "lecture" {
		timeUpdates["subjects_id"] = req.CourseCode
		timeUpdates["subjects"] = req.CourseName
		timeUpdates["title"] = nil
		timeUpdates["description"] = nil
	} else {
		timeUpdates["title"] = req.CourseCode
		timeUpdates["description"] = req.CourseName
		timeUpdates["subjects_id"] = nil
		timeUpdates["subjects"] = nil
	}

	if err := ctrl.Service.Update(uint(id), updates, timeUpdates); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Update successful"})
}

func (ctrl *AdvisorAvailabilityController) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "รูปแบบ ID ไม่ถูกต้อง"})
		return
	}

	if err := ctrl.Service.Delete(uint(id)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Deleted successfully"})
}

// ✅ [แก้ไข] ฟังก์ชัน CopySchedule ให้รับปีการศึกษา
func (ctrl *AdvisorAvailabilityController) CopySchedule(c *gin.Context) {
	var req struct {
		FromTerm         int    `json:"from_term"`
		FromAcademicYear string `json:"from_academic_year"` // ✅ เพิ่ม
		ToTerm           int    `json:"to_term"`
		ToAcademicYear   string `json:"to_academic_year"` // ✅ เพิ่ม
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง"})
		return
	}

	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var advisorID uint
	switch v := userID.(type) {
	case uint:
		advisorID = v
	case float64:
		advisorID = uint(v)
	case int:
		advisorID = uint(v)
	}

	if err := ctrl.Service.CopyLectures(advisorID, req.FromTerm, req.FromAcademicYear, req.ToTerm, req.ToAcademicYear); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถคัดลอกข้อมูลได้: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "คัดลอกตารางสอนเรียบร้อยแล้ว"})
}

func strToPtr(s string) *string {
	if s == "" {
		return nil
	}
	val := s
	return &val
}