package service

import (
	"backend/internal/app/dto"
	"backend/internal/app/entity"
	"backend/internal/app/repository"

	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
)

type AcademicCalendarService struct {
	Repo repository.AcademicCalendarRepository
	NotiRepo *repository.NotificationRepository
}

func NewAcademicCalendarService(
	repo repository.AcademicCalendarRepository,
	notiRepo *repository.NotificationRepository,
) *AcademicCalendarService {
	return &AcademicCalendarService{
		Repo: repo,
		NotiRepo: notiRepo,
	}
}


// ---------------------------------------------------------
// Helper: จัดการ Timezone (Asia/Bangkok)
// ---------------------------------------------------------
func getLocation() *time.Location {
	loc, err := time.LoadLocation("Asia/Bangkok")
	if err != nil {
		return time.Local
	}
	return loc
}

func combineDateAndTime(dateStr, timeStr string) (time.Time, error) {
	loc := getLocation()
	layout := "2006-01-02 15:04"
	if dateStr == "" {
		return time.Time{}, errors.New("date is required")
	}
	if timeStr == "" {
		timeStr = "00:00"
	}
	fullStr := dateStr + " " + timeStr
	return time.ParseInLocation(layout, fullStr, loc)
}

// ---------------------------------------------------------
// Google ICS Fetching
// ---------------------------------------------------------
func (s *AcademicCalendarService) fetchGoogleHolidays(targetYearStr string) ([]dto.HolidayResponse, error) {
	const googleIcalURL = "https://calendar.google.com/calendar/ical/th.th%23holiday%40group.v.calendar.google.com/public/basic.ics"

	resp, err := http.Get(googleIcalURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	icsContent := string(bodyBytes)

	targetYear, err := strconv.Atoi(targetYearStr)
	if err != nil {
		return nil, errors.New("invalid year format")
	}

	var googleHolidays []dto.HolidayResponse
	events := strings.Split(icsContent, "BEGIN:VEVENT")
	reDate := regexp.MustCompile(`DTSTART;VALUE=DATE:(\d{8})`)
	reSummary := regexp.MustCompile(`SUMMARY:(.*)`)

	for _, eventStr := range events {
		dateMatch := reDate.FindStringSubmatch(eventStr)
		summaryMatch := reSummary.FindStringSubmatch(eventStr)

		if len(dateMatch) > 1 && len(summaryMatch) > 1 {
			rawDate := dateMatch[1]
			summary := strings.TrimSpace(summaryMatch[1])

			if len(rawDate) >= 4 {
				yearVal, _ := strconv.Atoi(rawDate[0:4])
				
				if yearVal == targetYear {
					formattedDate := fmt.Sprintf("%s-%s-%s", rawDate[0:4], rawDate[4:6], rawDate[6:8])
					idInt, _ := strconv.Atoi(rawDate)

					googleHolidays = append(googleHolidays, dto.HolidayResponse{
						ID:          uint(idInt),
						StartDate:   formattedDate,
						EndDate:     formattedDate,
						StartTime:   "00:00",
						EndTime:     "23:59",
						LocalName:   summary,
						Name:        summary,
						CountryCode: "TH",
						Types:       []string{"holiday"},
						Source:      "google",
					})
				}
			}
		}
	}
	return googleHolidays, nil
}

// ---------------------------------------------------------
// Main Logic
// ---------------------------------------------------------

func (s *AcademicCalendarService) GetHolidaysByYear(yearStr string) ([]dto.HolidayResponse, error) {
	startDate, err := time.Parse("2006-01-02", yearStr+"-01-01")
	if err != nil {
		return nil, errors.New("invalid year format")
	}
	endDate := startDate.AddDate(1, 0, 0)

	dbEvents, err := s.Repo.FindEventsByDateRange(startDate, endDate)
	if err != nil {
		fmt.Println("Error fetching DB events:", err)
		dbEvents = []entity.AcademicCalendar{}
	}

	loc := getLocation() 
	var response []dto.HolidayResponse

	for _, cal := range dbEvents {
		startInThai := cal.StartDateTime.In(loc)
		endInThai := cal.EndDateTime.In(loc)

		response = append(response, dto.HolidayResponse{
			ID:          cal.ID,
			StartDate:   startInThai.Format("2006-01-02"),
			EndDate:     endInThai.Format("2006-01-02"),
			StartTime:   startInThai.Format("15:04"),
			EndTime:     endInThai.Format("15:04"),
			LocalName:   cal.EventName,
			Name:        cal.EventName,
			CountryCode: "TH",
			Types:       []string{cal.EventType},
			Source:      "database",
		})
	}

	googleHolidays, err := s.fetchGoogleHolidays(yearStr)
	if err == nil {
		response = append(response, googleHolidays...)
	}

	return response, nil
}

func (s *AcademicCalendarService) CreateEvent(req dto.EventRequest) (*entity.AcademicCalendar, error) {
	startDateTime, err := combineDateAndTime(req.StartDate, req.StartTime)
	if err != nil {
		return nil, errors.New("invalid start date/time format")
	}
	endDateTime, err := combineDateAndTime(req.EndDate, req.EndTime)
	if err != nil {
		return nil, errors.New("invalid end date/time format")
	}

	if endDateTime.Before(startDateTime) {
		return nil, errors.New("วันสิ้นสุดต้องมาหลังวันเริ่มต้น")
	}

	// ✅ FIX: กำหนดค่า IsHoliday
	isHoliday := false
	if req.Type == "holiday" || req.Type == "Public Holiday" {
		isHoliday = true
	}

	event := entity.AcademicCalendar{
		EventName:     req.Title,
		EventType:     req.Type,
		StartDateTime: startDateTime,
		EndDateTime:   endDateTime,
		AdminID:       req.AdminID,
		IsHoliday:     isHoliday, // บันทึกค่าจริง
	}

	if err := s.Repo.CreateEvent(&event); err != nil {
		return nil, err
	}
	return &event, nil
}

func (s *AcademicCalendarService) UpdateEvent(id string, req dto.EventRequest) error {
	event, err := s.Repo.GetEventByID(id)
	if err != nil {
		return errors.New("event not found")
	}

	startDateTime, err := combineDateAndTime(req.StartDate, req.StartTime)
	if err != nil { return errors.New("invalid start date/time") }
	
	endDateTime, err := combineDateAndTime(req.EndDate, req.EndTime)
	if err != nil { return errors.New("invalid end date/time") }

	if endDateTime.Before(startDateTime) {
		return errors.New("วันสิ้นสุดต้องมาหลังวันเริ่มต้น")
	}

	// ✅ FIX: กำหนดค่า IsHoliday สำหรับ Update ด้วย
	isHoliday := false
	if req.Type == "holiday" || req.Type == "Public Holiday" {
		isHoliday = true
	}

	event.EventName = req.Title
	event.EventType = req.Type
	event.StartDateTime = startDateTime
	event.EndDateTime = endDateTime
	event.IsHoliday = isHoliday 

	return s.Repo.UpdateEvent(event)
}

func (s *AcademicCalendarService) DeleteEvent(id string) error {
	event, err := s.Repo.GetEventByID(id)
	if err != nil {
		return errors.New("event not found")
	}

	// ✅ soft delete notification ของ event นี้
	if err := s.NotiRepo.SoftDeleteByAcademicCalendarID(event.ID); err != nil {
		return err
	}

	// ❌ ไม่ลบ notification จริง
	// ✅ ลบ event ตามเดิม
	return s.Repo.DeleteEvent(event)
}
