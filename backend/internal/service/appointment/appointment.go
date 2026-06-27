package appointment

import (
	"backend/internal/app/dto"
	"backend/internal/app/entity"
	"backend/internal/app/repository"
	academiccalendar "backend/internal/service/academiccalendar"
	notificationSvc "backend/internal/service/notification"
	"errors"
	"fmt"
	"strings"
	"time"

	"gorm.io/gorm"
)

type Service interface {
	ListAdvisors() ([]dto.AdvisorResponse, error)
	ListCategories() ([]dto.CategoryResponse, error)
	ListTopicsByCategory(categoryID uint) ([]dto.TopicResponse, error)
	GetAvailableSlots(advisorID uint, dateStr string) (dto.AdvisorSlotsResponse, error)
	CreateAppointment(studentID uint, req dto.CreateAppointmentRequest) (dto.AppointmentSummaryResponse, error)
	GetStudentInfo(studentID uint) (dto.StudentResponse, error)
	ListMyAppointments(studentID uint) ([]dto.MyAppointmentResponse, error)
	CancelAppointment(studentID uint, appID uint) error
	ListIncomingAppointments(advisorID uint) ([]dto.AdvisorIncomingAppointmentResponse, error)
	AddStandardSlot(req dto.CreateTimeSlotRequest) error
	RemoveStandardSlot(id uint) error
	ListMajors() ([]dto.MajorResponse, error)
	ApproveAppointment(advisorID, appID uint) error
	GetAppointmentById(userID uint, appointmentID uint) (any, error)
	RequestRescheduleByAdvisor(advisorID, appID uint) error
	RescheduleByStudent(studentID, appID uint, req dto.RescheduleAppointmentRequest) error
	CompleteAppointment(advisorID, appID uint) error
	ListAllStandardSlots() ([]dto.StandardSlotResponse, error)
	slotIsBlockedByHoliday(dateStr, slotStartStr, slotEndStr string) (bool, string, error)
	AutoGenerateSlots(req dto.AutoGenerateSlotsRequest) error
	
}

type appointmentService struct {
	repo        repository.AppointmentRepository
	db          *gorm.DB
	notiSvc     *notificationSvc.Service
	academicSvc *academiccalendar.AcademicCalendarService
}

// ในไฟล์ internal/app/service/appointment/service.go (หรือที่ใกล้เคียง)

func NewAppointmentService(
	repo repository.AppointmentRepository,
	db *gorm.DB,
	notiSvc *notificationSvc.Service,
	academicSvc *academiccalendar.AcademicCalendarService,
) Service {
	return &appointmentService{
		repo:        repo,
		db:          db,
		notiSvc:     notiSvc,
		academicSvc: academicSvc,
	}
}

// slotIsBlockedByHoliday checks if a specific slot on date (dateStr) with
// start/end times overlaps any holiday event returned by academic service.
func (s *appointmentService) slotIsBlockedByHoliday(dateStr, slotStartStr, slotEndStr string) (bool, string, error) {
	if s.academicSvc == nil || len(dateStr) < 4 {
		return false, "", nil
	}
	year := dateStr[0:4]
	holidays, err := s.academicSvc.GetHolidaysByYear(year)
	if err != nil {
		return false, "", err
	}

	loc, lerr := time.LoadLocation("Asia/Bangkok")
	if lerr != nil {
		loc = time.Local
	}

	layout := "2006-01-02 15:04"
	slotStart, err1 := time.ParseInLocation(layout, dateStr+" "+slotStartStr, loc)
	if err1 != nil {
		return false, "", nil
	}
	slotEnd, err2 := time.ParseInLocation(layout, dateStr+" "+slotEndStr, loc)
	if err2 != nil {
		// fallback: assume 30 minutes slot
		slotEnd = slotStart.Add(30 * time.Minute)
	}

	for _, h := range holidays {
		// combine holiday date + time (fall back to whole-day if time missing)
		hsTimeStr := h.StartDate
		if h.StartTime != "" {
			hsTimeStr = hsTimeStr + " " + h.StartTime
		} else {
			hsTimeStr = hsTimeStr + " 00:00"
		}
		heTimeStr := h.EndDate
		if h.EndTime != "" {
			heTimeStr = heTimeStr + " " + h.EndTime
		} else {
			heTimeStr = heTimeStr + " 23:59"
		}

		hs, e1 := time.ParseInLocation(layout, hsTimeStr, loc)
		he, e2 := time.ParseInLocation(layout, heTimeStr, loc)
		if e1 != nil || e2 != nil {
			// if parsing failed, skip this holiday
			continue
		}

		// Block slot only when the slot is fully inside the holiday interval
		// i.e. slotStart >= hs AND slotEnd <= he (inclusive)
		if (slotStart.Equal(hs) || slotStart.After(hs)) && (slotEnd.Equal(he) || slotEnd.Before(he)) {
			// determine label based on holiday type/name
			label := "วันหยุด"
			if len(h.Types) > 0 {
				t := strings.ToLower(strings.Join(h.Types, " "))
				if strings.Contains(t, "exam") || strings.Contains(t, "สอบ") {
					label = "สอบ"
				} else if strings.Contains(t, "activity") || strings.Contains(t, "event") {
					label = "กิจกรรม"
				} else if strings.Contains(t, "holiday") || strings.Contains(t, "public") {
					label = "วันหยุด"
				} else {
					// fallback to first type as-is
					label = h.Types[0]
				}
			} else if h.LocalName != "" {
				label = h.LocalName
			} else if h.Name != "" {
				label = h.Name
			}
			return true, label, nil
		}
	}

	return false, "", nil
}

// ตรวจสอบชื่อ ListAdvisors และ Receiver (s *appointmentService)
func (s *appointmentService) ListAdvisors() ([]dto.AdvisorResponse, error) {
	users, err := s.repo.GetAdvisors()
	if err != nil {
		return nil, err
	}

	var res []dto.AdvisorResponse
	for _, u := range users {
		prefixName := ""
		if u.Prefix != nil {
			prefixName = u.Prefix.Prefix
		}
		majorName := ""
		if u.Major != nil {
			majorName = u.Major.Major
		}
		var office, specialty string
		if u.AdvisorProfile != nil {
			office = u.AdvisorProfile.OfficeRoom
			specialty = u.AdvisorProfile.Specialties
		}

		res = append(res, dto.AdvisorResponse{
			ID:           u.ID,
			Prefix:       prefixName,
			FirstName:    u.FirstName,
			LastName:     u.LastName,
			Major:        majorName,
			ProfileImage: u.ProfileImage,
			OfficeRoom:   office,
			Specialties:  specialty,
			IsActive: 	  u.Active,
		})
	}
	return res, nil
}

// ListCategories
func (s *appointmentService) ListCategories() ([]dto.CategoryResponse, error) {
	categories, err := s.repo.GetAllCategories()
	if err != nil {
		return nil, err
	}
	var res []dto.CategoryResponse
	for _, c := range categories {
		res = append(res, dto.CategoryResponse{ID: c.ID, Category: c.Category})
	}
	return res, nil
}

// ListTopicsByCategory
func (s *appointmentService) ListTopicsByCategory(categoryID uint) ([]dto.TopicResponse, error) {
	topics, err := s.repo.GetTopicsByCategoryID(categoryID)
	if err != nil {
		return nil, err
	}
	var res []dto.TopicResponse
	for _, t := range topics {
		res = append(res, dto.TopicResponse{
			ID: t.ID, Topic: t.Topic, Description: t.Description, CategoryID: t.CategoryID,
		})
	}
	return res, nil
}

// GetAvailableSlots (ที่แก้ไขให้ส่งชื่ออาจารย์)
func (s *appointmentService) GetAvailableSlots(advisorID uint, dateStr string) (dto.AdvisorSlotsResponse, error) {
	advisor, err := s.repo.GetAdvisorByID(advisorID)
	if err != nil {
		return dto.AdvisorSlotsResponse{}, err
	}

	// --- จุดที่เปลี่ยน: SELECT กรอบเวลาจาก DB แทนการ Hardcode ---
	allSlots, err := s.repo.GetAllStandardSlots()
	if err != nil {
		return dto.AdvisorSlotsResponse{}, err
	}

	// ถ้าวันนี้มีวันหยุดที่เป็น "ทั้งวัน" (full-day) ให้คืน slots ทั้งหมดเป็น unavailable
	if s.academicSvc != nil {
		// fetch holidays for year
		if len(dateStr) >= 4 {
			year := dateStr[0:4]
			holidays, herr := s.academicSvc.GetHolidaysByYear(year)
			if herr == nil {
				// check whether any holiday covers the date fully
				for _, h := range holidays {
					sd, er1 := time.Parse("2006-01-02", h.StartDate)
					ed, er2 := time.Parse("2006-01-02", h.EndDate)
					if er1 != nil || er2 != nil {
						continue
					}
					d, _ := time.Parse("2006-01-02", dateStr)
					if d.Before(sd) || d.After(ed) {
						continue
					}

					// determine if holiday is full-day by checking StartTime/EndTime
					st := strings.TrimSpace(h.StartTime)
					et := strings.TrimSpace(h.EndTime)
					if st == "" && et == "" {
						// whole-day holiday
						label := "วันหยุด"
						if len(h.Types) > 0 {
							t := strings.ToLower(strings.Join(h.Types, " "))
							if strings.Contains(t, "exam") || strings.Contains(t, "สอบ") {
								label = "สอบ"
							} else if strings.Contains(t, "activity") || strings.Contains(t, "event") {
								label = "กิจกรรม"
							} else if strings.Contains(t, "holiday") || strings.Contains(t, "public") {
								label = "วันหยุด"
							} else {
								label = h.Types[0]
							}
						} else if h.LocalName != "" {
							label = h.LocalName
						} else if h.Name != "" {
							label = h.Name
						}

						var slotsResult []dto.TimeSlotResponse
						for _, slot := range allSlots {
							slotsResult = append(slotsResult, dto.TimeSlotResponse{
								StartTime: slot.StartTime,
								EndTime:   slot.EndTime,
								Available: false,
								Count:     0,
								Reason:    label,
							})
						}

						prefix := ""
						if advisor.Prefix != nil {
							prefix = advisor.Prefix.Prefix
						}

						return dto.AdvisorSlotsResponse{
							AdvisorID: advisor.ID,
							Prefix:    prefix,
							FirstName: advisor.FirstName,
							LastName:  advisor.LastName,
							Date:      dateStr,
							Slots:     slotsResult,
						}, nil
					}
					// also treat explicit 00:00-23:59 as full-day
					if (st == "00:00" || st == "0:00") && (et == "23:59" || et == "24:00") {
						label := "วันหยุด"
						if len(h.Types) > 0 {
							t := strings.ToLower(strings.Join(h.Types, " "))
							if strings.Contains(t, "exam") || strings.Contains(t, "สอบ") {
								label = "สอบ"
							} else if strings.Contains(t, "activity") || strings.Contains(t, "event") {
								label = "กิจกรรม"
							} else if strings.Contains(t, "holiday") || strings.Contains(t, "public") {
								label = "วันหยุด"
							} else {
								label = h.Types[0]
							}
						} else if h.LocalName != "" {
							label = h.LocalName
						} else if h.Name != "" {
							label = h.Name
						}

						var slotsResult []dto.TimeSlotResponse
						for _, slot := range allSlots {
							slotsResult = append(slotsResult, dto.TimeSlotResponse{
								StartTime: slot.StartTime,
								EndTime:   slot.EndTime,
								Available: false,
								Count:     0,
								Reason:    label,
							})
						}

						prefix := ""
						if advisor.Prefix != nil {
							prefix = advisor.Prefix.Prefix
						}

						return dto.AdvisorSlotsResponse{
							AdvisorID: advisor.ID,
							Prefix:    prefix,
							FirstName: advisor.FirstName,
							LastName:  advisor.LastName,
							Date:      dateStr,
							Slots:     slotsResult,
						}, nil
					}
				}
			}
		}
	}

	teaching, appointments, err := s.repo.GetBusySlots(advisorID, dateStr)
	if err != nil {
		return dto.AdvisorSlotsResponse{}, err
	}

	var slotsResult []dto.TimeSlotResponse

	// วนลูปตามข้อมูลที่ Select มาจาก DB
	for _, slot := range allSlots {
		
		busyReason := ""
		appCount := 0

		// เช็คตารางสอนโดยใช้ StartMinute/EndMinute ที่ละเอียดระดับ 30 นาที
		for _, t := range teaching {
		    if s.isOverlap(slot.StartMinute, slot.EndMinute, t.StartTime, t.EndTime) {
		        // 2. เช็ค Type ตรงนี้ครับ 
		        // (*** สำคัญ: คุณต้องเช็คว่า field ใน db ชื่อ .Type หรือ .WorkloadType ให้เปลี่ยนตามจริง ***)
		        if t.Title != nil && *t.Title != "" {
				    busyReason = "ติดธุระ"  // เพราะมี Title แปลว่าเป็น Other
				} else {
				    busyReason = "ติดสอน"     // เพราะไม่มี Title แปลว่าเป็น Lecture
				}
		    }
		}

		for _, a := range appointments {
			if s.isOverlap(slot.StartMinute, slot.EndMinute, a.StartTime, a.EndTime) {
				appCount++
			}
		}

		// check holiday overlap for this slot (partial-day holidays)
		holidayBlocked, holidayLabel, holErr := s.slotIsBlockedByHoliday(dateStr, slot.StartTime, slot.EndTime)

		available := busyReason == "" && appCount == 0 && !holidayBlocked
		reason := "ว่าง"

		if busyReason != "" {
		    reason = busyReason // 3. เอาข้อความที่ได้ ("ติดสอน" หรือ "ภาระงานอื่น") มาใส่เลย
		} else if appCount > 0 {
		    reason = fmt.Sprintf("มีคนจองแล้ว %d คิว", appCount)
		} else if holErr == nil && holidayBlocked {
		    reason = holidayLabel
		}

		slotsResult = append(slotsResult, dto.TimeSlotResponse{
			StartTime: slot.StartTime,
			EndTime:   slot.EndTime,
			Available: available,
			Count:     appCount,
			Reason:    reason,
		})
	}

	// ... ส่วนสรุป Prefix และ return ข้อมูลเหมือนเดิม ...
	prefix := ""
	if advisor.Prefix != nil {
		prefix = advisor.Prefix.Prefix
	}

	return dto.AdvisorSlotsResponse{
		AdvisorID: advisor.ID,
		Prefix:    prefix,
		FirstName: advisor.FirstName,
		LastName:  advisor.LastName,
		Date:      dateStr,
		Slots:     slotsResult,
	}, nil
}

func (s *appointmentService) isOverlap(sMin, eMin int, busyStart, busyEnd time.Time) bool {
    loc, err := time.LoadLocation("Asia/Bangkok")
    if err != nil {
        // Fallback ถ้า Server ไม่มีไฟล์ tzdata
        loc = time.FixedZone("Asia/Bangkok", 7*60*60)
    }

    // แปลงเวลาจาก DB (UTC) ให้เป็นไทยก่อนคำนวณ
    bStartLocal := busyStart.In(loc)
    bEndLocal := busyEnd.In(loc)

    bStartMin := bStartLocal.Hour()*60 + bStartLocal.Minute()
    bEndMin := bEndLocal.Hour()*60 + bEndLocal.Minute()

    return sMin < bEndMin && eMin > bStartMin
}

func (s *appointmentService) GetStudentInfo(studentID uint) (dto.StudentResponse, error) {
	user, err := s.repo.GetUserByID(studentID)
	if err != nil {
		return dto.StudentResponse{}, err // เปลี่ยนจาก StudentProfileResponse
	}

	majorName := ""
	if user.Major != nil {
		majorName = user.Major.Major
	}
	prefixName := ""
	if user.Prefix != nil {
		prefixName = user.Prefix.Prefix
	}

	return dto.StudentResponse{
		ID:        user.ID,
		SutID:     user.SutId,
		Prefix:    prefixName,
		FirstName: user.FirstName,
		LastName:  user.LastName,
		Major:     majorName,
	}, nil
}

func (s *appointmentService) CreateAppointment(studentID uint, req dto.CreateAppointmentRequest) (dto.AppointmentSummaryResponse, error) {
	// 1. ตรวจสอบ Format วันที่และเวลา
	date, err := time.Parse("2006-01-02", req.Date)
	if err != nil {
		return dto.AppointmentSummaryResponse{}, fmt.Errorf("รูปแบบวันที่ไม่ถูกต้อง")
	}
	start, err := time.Parse("15:04", req.StartTime)
	if err != nil {
		return dto.AppointmentSummaryResponse{}, fmt.Errorf("รูปแบบเวลาเริ่มไม่ถูกต้อง")
	}
	end, err := time.Parse("15:04", req.EndTime)
	if err != nil {
		return dto.AppointmentSummaryResponse{}, fmt.Errorf("รูปแบบเวลาสิ้นสุดไม่ถูกต้อง")
	}

	// 2. ตรวจสอบ Slot ว่าง (Double Check)
	// ป้องกันการจองในช่วงเวลาที่เป็นวันหยุด (server-side)
	if blocked, label, err := s.slotIsBlockedByHoliday(req.Date, req.StartTime, req.EndTime); err == nil && blocked {
		return dto.AppointmentSummaryResponse{}, fmt.Errorf("ขออภัย ช่วงเวลานี้เป็น %s ไม่สามารถจองได้", label)
	}
	availableSlots, err := s.GetAvailableSlots(req.AdvisorID, req.Date)
	if err != nil {
		return dto.AppointmentSummaryResponse{}, fmt.Errorf("ไม่สามารถตรวจสอบช่วงเวลาว่างได้")
	}

	isSlotAvailable := false
	for _, slot := range availableSlots.Slots {
		if slot.StartTime == req.StartTime && slot.Available {
			isSlotAvailable = true//จองได้
			break 
		}
	}

	if !isSlotAvailable {
		return dto.AppointmentSummaryResponse{}, fmt.Errorf("ขออภัย ช่วงเวลานี้ไม่สามารถจองได้")
	}

	// 3. เตรียม Entity Appointment
	newApp := entity.Appointment{
		AdvisorUserID:       req.AdvisorID,
		StudentUserID:       studentID,
		TopicID:             req.TopicID,
		CategoryID:          req.CategoryID,
		AppointmentStatusID: 1, // Pending
		Description:         req.Description,
		AppointmentDate:     date,
		StartTime:           time.Date(date.Year(), date.Month(), date.Day(), start.Hour(), start.Minute(), 0, 0, time.Local),
		EndTime:             time.Date(date.Year(), date.Month(), date.Day(), end.Hour(), end.Minute(), 0, 0, time.Local),
		Attachments:         []entity.AppointmentAttachment{},
	}

	// 4. เตรียมข้อมูลไฟล์แนบ (จาก URL Cloudinary)
	var attachments []entity.AppointmentAttachment
	for _, url := range req.AttachmentURLs {
		asset := entity.FileAssets{
			FStoragePath: url,
			MimeType:     "application/octet-stream", // หรือระบุตามประเภทไฟล์
			OriginalName: "attachment_file",
		}
		attachments = append(attachments, entity.AppointmentAttachment{
			FileAssets: &asset,
		})
	}

	// 5. บันทึกลงฐานข้อมูล (ผ่าน Repository ที่ใช้ Transaction)
	// หมายเหตุ: อย่าลืมไปเพิ่ม Method CreateWithAttachments ใน Repository ด้วยนะครับ
	if err := s.repo.CreateWithAttachments(&newApp, attachments); err != nil {
		return dto.AppointmentSummaryResponse{}, err
	}

	// 6. ดึงข้อมูลกลับมาแสดงผล
	var advisor entity.User
	var topic entity.AppointmentTopic
	s.db.Preload("Prefix").First(&advisor, req.AdvisorID)
	s.db.First(&topic, req.TopicID)

	return dto.AppointmentSummaryResponse{
		AppointmentID: newApp.ID,
		AdvisorName:   fmt.Sprintf("%s%s %s", advisor.Prefix.Prefix, advisor.FirstName, advisor.LastName),
		Date:          req.Date,
		TimeSlot:      fmt.Sprintf("%s - %s", req.StartTime, req.EndTime),
		Topic:         topic.Topic,
		Status:        "Pending (รอการยืนยัน)",
	}, nil
}

func (s *appointmentService) ListMyAppointments(studentID uint) ([]dto.MyAppointmentResponse, error) {
	apps, err := s.repo.GetAppointmentsByStudentID(studentID)
	if err != nil {
		return nil, err
	}

	var res []dto.MyAppointmentResponse
	for _, a := range apps {
		advisorName := fmt.Sprintf("%s %s %s",
			a.AdvisorUser.Prefix.Prefix, a.AdvisorUser.FirstName, a.AdvisorUser.LastName)

		// 🚩 ดึง URL ไฟล์แนบออกมาจากโครงสร้าง Entity
		var fileURLs []string
		for _, att := range a.Attachments {
			if att.FileAssets != nil {
				fileURLs = append(fileURLs, att.FileAssets.FStoragePath)
			}
		}

		res = append(res, dto.MyAppointmentResponse{
			ID:                  a.ID,
			AdvisorName:         advisorName,
			Topic:               a.Topic.Topic,
			Category:            a.Category.Category,
			Date:                a.AppointmentDate.Format("2006-01-02"),
			TimeSlot:            fmt.Sprintf("%s - %s", a.StartTime.Format("15:04"), a.EndTime.Format("15:04")),
			Status:              a.AppointmentStatus.StatusName,
			AppointmentStatusID: a.AppointmentStatusID,
			Description:         a.Description,
			AttachmentURLs:      fileURLs,
			AdvisorImage:        a.AdvisorUser.ProfileImage,
		})
	}
	return res, nil
}

func (s *appointmentService) CancelAppointment(studentID uint, appID uint) error {
	// ดึงข้อมูลนัดหมายมาเช็คก่อน
	app, err := s.repo.GetAppointmentByID(appID)
	if err != nil {
		return fmt.Errorf("ไม่พบข้อมูลการนัดหมาย")
	}

	// เช็คว่าเป็นเจ้าของนัดหมายจริงไหม
	if app.StudentUserID != studentID {
		return fmt.Errorf("คุณไม่มีสิทธิ์ยกเลิกการนัดหมายนี้")
	}

	// เช็คสถานะ ต้องเป็น 'รอพิจารณา' ถึงจะยกเลิกได้
	if app.AppointmentStatusID != entity.StatusPendingID {
		return fmt.Errorf("ไม่สามารถยกเลิกได้ เนื่องจากนัดหมายนี้ถูกดำเนินการโดยอาจารย์แล้ว")
	}

	// อัปเดตสถานะเป็น 'ยกเลิกโดยนักศึกษา'
	return s.repo.UpdateStatus(appID, entity.StatusCanceledID)
}

func (s *appointmentService) ListIncomingAppointments(advisorID uint) ([]dto.AdvisorIncomingAppointmentResponse, error) {
	apps, err := s.repo.GetAdvisorPendingAppointments(advisorID)
	if err != nil {
		return nil, err
	}

	var res []dto.AdvisorIncomingAppointmentResponse
	for _, a := range apps {
		studentName := fmt.Sprintf("%s%s %s", a.StudentUser.Prefix.Prefix, a.StudentUser.FirstName, a.StudentUser.LastName)

		// 🚩 เพิ่มส่วนนี้เพื่อแกะ URL ของไฟล์แนบออกมา
		var fileURLs []string
		for _, att := range a.Attachments {
			if att.FileAssets != nil {
				fileURLs = append(fileURLs, att.FileAssets.FStoragePath)
			}
		}

		res = append(res, dto.AdvisorIncomingAppointmentResponse{
			AppointmentID:       a.ID,
			SutID:               a.StudentUser.SutId,
			StudentName:         studentName,
			StudentImage:        a.StudentUser.ProfileImage,
			Major:               a.StudentUser.Major.Major,
			Topic:               a.Topic.Topic,
			Category:            a.Category.Category,
			Date:                a.AppointmentDate.Format("2006-01-02"),
			TimeSlot:            fmt.Sprintf("%s - %s", a.StartTime.Format("15:04"), a.EndTime.Format("15:04")),
			Description:         a.Description,
			Status:              a.AppointmentStatus.StatusName,
			AppointmentStatusID: a.AppointmentStatusID,
			AttachmentURLs:      fileURLs,
		})
	}
	return res, nil
}

func (s *appointmentService) AddStandardSlot(req dto.CreateTimeSlotRequest) error {
	// แปลง "09:30" เป็นนาทีสะสมเพื่อให้ระบบจองเช็คว่าง/ไม่ว่างได้
	startTime, _ := time.Parse("15:04", req.StartTime)
	endTime, _ := time.Parse("15:04", req.EndTime)

	startMin := startTime.Hour()*60 + startTime.Minute()
	endMin := endTime.Hour()*60 + endTime.Minute()

	newSlot := entity.TimeSlot{
		StartTime:   req.StartTime,
		EndTime:     req.EndTime,
		StartMinute: startMin,
		EndMinute:   endMin,
	}
	return s.repo.CreateStandardSlot(&newSlot)
}

func (s *appointmentService) RemoveStandardSlot(id uint) error {
	return s.repo.DeleteStandardSlot(id)
}

func (s *appointmentService) ListMajors() ([]dto.MajorResponse, error) {
	// ไปดึงข้อมูลจาก Repository (ใช้ตัวเดียวกับที่ Admin ใช้ได้เลย)
	majors, err := s.repo.GetAllMajors()
	if err != nil {
		return nil, err
	}

	var res []dto.MajorResponse
	for _, m := range majors {
		res = append(res, dto.MajorResponse{
			ID:    m.ID,
			Major: m.Major, // หรือ m.MajorName ตามโครงสร้าง Entity ของคุณ
		})
	}
	return res, nil
}

func (s *appointmentService) ApproveAppointment(advisorID, appID uint) error {
	app, err := s.repo.GetAppointmentByID(appID)
	if err != nil {
		return fmt.Errorf("ไม่พบข้อมูลการนัดหมาย")
	}

	if app.AdvisorUserID != advisorID {
		return fmt.Errorf("คุณไม่มีสิทธิ์อนุมัติคำขอนัดหมายนี้")
	}

	if app.AppointmentStatusID != entity.StatusPendingID {
		return fmt.Errorf("ไม่สามารถอนุมัติได้ เนื่องจากคำขอนี้ไม่ได้อยู่ในสถานะรอพิจารณา")
	}

	//  1) ทำ transaction ให้จบก่อน
	if err := s.db.Transaction(func(tx *gorm.DB) error {
		// 1) update appointments
		if err := tx.Model(&entity.Appointment{}).
			Where("id = ?", appID).
			Update("appointment_status_id", entity.StatusApprovedID).Error; err != nil {
			return err
		}

		// 2) append appointment_states
		if err := s.appendState(tx, appID, entity.StatusApprovedID); err != nil {
			return err
		}

		return nil
	}); err != nil {
		return err
	}

	//  2) ส่ง notification ให้นักศึกษาหลัง commit สำเร็จ
	if s.notiSvc == nil {
		return fmt.Errorf("notification service not ready")
	}

	n := &entity.Notification{
		AppointmentID:   &appID,
		RecipientUserID: app.StudentUserID, // 👈 นักศึกษาเจ้าของนัดหมาย
		SenderUserID:    advisorID,         // 👈 อาจารย์ผู้อนุมัติ
		EventType:       entity.EventFollowup, // หรือเปลี่ยนเป็น event ที่เหมาะกับโปรเจกต์
		Topic:           "อาจารย์อนุมัติคำขอนัดหมายแล้ว",
		Message:         "คำขอนัดหมายของคุณได้รับการอนุมัติแล้ว กรุณาตรวจสอบรายละเอียดในระบบ",
		IsRead:          false,
		IsDelete:        false,
	}

	return s.notiSvc.NotifyToUser(n)
}



type appointmentDetailResponse struct {
	ID          uint      `json:"id"`
	Description string    `json:"description"`
	AdvisorUserID uint    `json:"advisor_user_id"`
	OfficeRoom   string    `json:"office_room"`
	CreatedAt   time.Time `json:"created_at"`

	StudentUser struct {
		FirstName string `json:"first_name"`
		LastName  string `json:"last_name"`
		SutID     string `json:"sut_id"`
		Major     string `json:"major"`
	} `json:"student_user"`

	AppointmentStatus struct {
		StatusCode string `json:"status_code"`
		Status     string `json:"status"`
	} `json:"appointment_status"`

	AppointmentDate     time.Time `json:"appointment_date"`
	StartTime           time.Time `json:"start_time"`
	EndTime             time.Time `json:"end_time"`
	AppointmentStatusID uint      `json:"appointment_status_id"`
}

func (s *appointmentService) GetAppointmentById(userID uint, appointmentID uint) (any, error) {
	if appointmentID == 0 {
		return nil, errors.New("appointment id ไม่ถูกต้อง")
	}

	var app entity.Appointment
	err := s.db.
    Preload("StudentUser").
    Preload("StudentUser.Major").
    Preload("AdvisorUser").
    Preload("AdvisorUser.AdvisorProfile").
    Preload("AppointmentStatus").
    First(&app, appointmentID).Error


	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("ไม่พบนัดหมาย")
		}
		return nil, err
	}

	if app.StudentUserID != userID && app.AdvisorUserID != userID {
		return nil, errors.New("ไม่มีสิทธิ์เข้าถึงนัดหมายนี้")
	}

	var res appointmentDetailResponse
	res.ID = app.ID
	res.AdvisorUserID = app.AdvisorUserID
	res.Description = app.Description
	res.CreatedAt = app.CreatedAt

	res.StudentUser.FirstName = app.StudentUser.FirstName
	res.StudentUser.LastName = app.StudentUser.LastName
	res.StudentUser.SutID = app.StudentUser.SutId

	major := ""
	if app.StudentUser.Major != nil {
		major = app.StudentUser.Major.Major
	}
	res.StudentUser.Major = major

	res.AppointmentStatus.Status = app.AppointmentStatus.StatusName
	res.AppointmentStatus.StatusCode = app.AppointmentStatus.StatusName

	res.AppointmentDate = app.AppointmentDate
	res.StartTime = app.StartTime
	res.EndTime = app.EndTime
	res.AppointmentStatusID = app.AppointmentStatusID
	//  map ห้องที่นัดหมาย (OfficeRoom)
room := ""

if app.AdvisorUser.ID != 0 && app.AdvisorUser.AdvisorProfile != nil {
    room = app.AdvisorUser.AdvisorProfile.OfficeRoom
}
res.OfficeRoom = room

	return res, nil
}
//  Advisor: กดปุ่มเดียว -> ตั้งสถานะ RESCHEDULE + ส่ง noti ให้นศ.


func (s *appointmentService) RequestRescheduleByAdvisor(advisorID, appID uint) error {
	app, err := s.repo.GetAppointmentByID(appID)
	if err != nil {
		return fmt.Errorf("ไม่พบข้อมูลการนัดหมาย")
	}

	if app.AdvisorUserID != advisorID {
		return fmt.Errorf("คุณไม่มีสิทธิ์ทำรายการนี้")
	}

	// ✅ จะให้ทำได้เฉพาะ PENDING ก็โอเค
	if app.AppointmentStatusID != entity.StatusPendingID {
		return fmt.Errorf("ไม่สามารถขอเสนอเวลาใหม่ได้ เพราะนัดหมายไม่อยู่ในสถานะรอพิจารณา")
	}

	// ✅ update status + append appointment_states (ทำใน transaction)
	if err := s.db.Transaction(func(tx *gorm.DB) error {
		// 1) update appointments
		if err := tx.Model(&entity.Appointment{}).
			Where("id = ?", appID).
			Update("appointment_status_id", entity.StatusRescheduleID).Error; err != nil {
			return err
		}

		// 2) append appointment_states
		st := entity.AppointmentState{
			AppointmentID:   appID,
			CurrentStatusID: entity.StatusRescheduleID,
			StatusChangeAt:  time.Now(),
		}
		if err := tx.Create(&st).Error; err != nil {
			return err
		}

		return nil
	}); err != nil {
		return err
	}

	// ✅ ส่ง notification หลังจาก commit สำเร็จ
	n := &entity.Notification{
		AppointmentID:   &appID,
		RecipientUserID: app.StudentUserID,
		SenderUserID:    advisorID,
		EventType:       entity.EventFollowup,
		Topic:           "อาจารย์ขอให้นักศึกษาเสนอเวลาใหม่",
		Message:         "กรุณาเข้าไปเลือกวัน/เวลาใหม่ในระบบ เพื่อยืนยันการนัดหมายอีกครั้ง",
		IsRead:          false,
		IsDelete:        false,
	}

	if s.notiSvc == nil {
		return fmt.Errorf("notification service not ready")
	}
	return s.notiSvc.NotifyToUser(n)

}

//  Student: เสนอวัน/เวลาใหม่ -> กลับเป็น PENDING + ส่ง noti ให้อาจารย์

func (s *appointmentService) RescheduleByStudent(studentID, appID uint, req dto.RescheduleAppointmentRequest) error {
	app, err := s.repo.GetAppointmentByID(appID)
	if err != nil {
		return fmt.Errorf("ไม่พบข้อมูลการนัดหมาย")
	}

	if app.StudentUserID != studentID {
		return fmt.Errorf("คุณไม่มีสิทธิ์เสนอเวลาใหม่ให้การนัดหมายนี้")
	}

	if app.AppointmentStatusID != entity.StatusRescheduleID {
		return fmt.Errorf("นัดหมายนี้ไม่ได้อยู่ในสถานะให้เสนอเวลาใหม่")
	}

	newDate, err := time.Parse("2006-01-02", req.NewDate)
	if err != nil {
		return fmt.Errorf("รูปแบบวันที่ใหม่ไม่ถูกต้อง")
	}

	newStart, err := time.Parse("15:04", req.NewStartTime)
	if err != nil {
		return fmt.Errorf("รูปแบบเวลาเริ่มใหม่ไม่ถูกต้อง")
	}

	newEnd, err := time.Parse("15:04", req.NewEndTime)
	if err != nil {
		return fmt.Errorf("รูปแบบเวลาสิ้นสุดใหม่ไม่ถูกต้อง")
	}

	loc, _ := time.LoadLocation("Asia/Bangkok")
	startDT := time.Date(newDate.Year(), newDate.Month(), newDate.Day(), newStart.Hour(), newStart.Minute(), 0, 0, loc)
	endDT := time.Date(newDate.Year(), newDate.Month(), newDate.Day(), newEnd.Hour(), newEnd.Minute(), 0, 0, loc)

	if !endDT.After(startDT) {
		return fmt.Errorf("เวลาสิ้นสุดต้องมากกว่าเวลาเริ่ม")
	}

	allSlots, err := s.repo.GetAllStandardSlots()
	if err != nil {
		return fmt.Errorf("ไม่สามารถอ่านช่วงเวลามาตรฐานได้")
	}

	teaching, appointments, err := s.repo.GetBusySlots(app.AdvisorUserID, req.NewDate)
	if err != nil {
		return fmt.Errorf("ไม่สามารถตรวจสอบช่วงเวลาว่างได้")
	}

	filteredApps := make([]entity.Appointment, 0, len(appointments))
	for _, a := range appointments {
		if a.ID != appID {
			filteredApps = append(filteredApps, a)
		}
	}

	found := false
	for _, slot := range allSlots {
		if slot.StartTime != req.NewStartTime {
			continue
		}
		found = true

		if slot.EndTime != req.NewEndTime {
			return fmt.Errorf("ช่วงเวลาที่เสนอไม่ถูกต้อง (เวลาไม่ตรงกับกรอบมาตรฐาน)")
		}

		for _, t := range teaching {
			if s.isOverlap(slot.StartMinute, slot.EndMinute, t.StartTime, t.EndTime) {
				return fmt.Errorf("ช่วงเวลาที่เสนอไม่ว่าง (ติดสอน/ติดธุระ)")
			}
		}

		for _, a := range filteredApps {
			if s.isOverlap(slot.StartMinute, slot.EndMinute, a.StartTime, a.EndTime) {
				return fmt.Errorf("ช่วงเวลาที่เสนอไม่ว่าง (มีคนจองแล้ว)")
			}
		}
		break
	}

	if !found {
		return fmt.Errorf("ช่วงเวลาที่เสนอไม่อยู่ในช่วงเวลามาตรฐานของระบบ")
	}

	// ✅ กลับเป็น PENDING เพื่อให้อาจารย์พิจารณาใหม่
	if err := s.repo.UpdateScheduleAndStatus(appID, newDate, startDT, endDT, entity.StatusPendingID); err != nil {
		return err
	}

	// ✅ แจ้งเตือนอาจารย์
	n := &entity.Notification{
		AppointmentID:   &appID,
		RecipientUserID: app.AdvisorUserID,
		SenderUserID:    studentID,
		EventType:       entity.EventFollowup,
		Topic:           "นักศึกษาเสนอเวลาใหม่แล้ว",
		Message:         fmt.Sprintf("นักศึกษาได้เสนอเวลาใหม่: %s %s-%s", req.NewDate, req.NewStartTime, req.NewEndTime),
		IsRead:          false,
		IsDelete:        false,
	}

	if s.notiSvc == nil {
		return fmt.Errorf("notification service not ready")
	}
	return s.notiSvc.NotifyToUser(n)
}

// helper: บันทึก state ทุกครั้งที่สถานะเปลี่ยน ส้มเพิ่ม
func (s *appointmentService) appendState(tx *gorm.DB, appID uint, statusID uint) error {
	st := entity.AppointmentState{
		AppointmentID:   appID,
		CurrentStatusID: statusID,
		StatusChangeAt:  time.Now(),
	}
	return tx.Create(&st).Error
}

func (s *appointmentService) CompleteAppointment(advisorID, appID uint) error {
	app, err := s.repo.GetAppointmentByID(appID)
	if err != nil {
		return fmt.Errorf("ไม่พบข้อมูลการนัดหมาย")
	}

	// เช็คสิทธิ์
	if app.AdvisorUserID != advisorID {
		return fmt.Errorf("คุณไม่มีสิทธิ์จบการนัดหมายนี้")
	}

	// แนะนำให้จบได้เฉพาะตอน "APPROVED" (รอเข้าพบ) เท่านั้น
	if app.AppointmentStatusID != entity.StatusApprovedID {
		return fmt.Errorf("ไม่สามารถจบการนัดหมายได้ เพราะนัดหมายยังไม่อยู่ในสถานะรอเข้าพบ")
	}

	// update status + append appointment_states (transaction)
	return s.db.Transaction(func(tx *gorm.DB) error {
		// 1) update appointments
		if err := tx.Model(&entity.Appointment{}).
			Where("id = ?", appID).
			Update("appointment_status_id", entity.StatusCompletedID).Error; err != nil {
			return err
		}

		// 2) append appointment_states
		if err := s.appendState(tx, appID, entity.StatusCompletedID); err != nil {
			return err
		}

		return nil
	})
}

func (s *appointmentService) ListAllStandardSlots() ([]dto.StandardSlotResponse, error) {
    slots, err := s.repo.GetAllStandardSlots()
    if err != nil {
        return nil, err
    }

    var res []dto.StandardSlotResponse
    for _, slot := range slots {
        res = append(res, dto.StandardSlotResponse{
            ID:          slot.ID,
            StartTime:   slot.StartTime,
            EndTime:     slot.EndTime,
            StartMinute: slot.StartMinute,
            EndMinute:   slot.EndMinute,
        })
    }
    return res, nil
}

func (s *appointmentService) AutoGenerateSlots(req dto.AutoGenerateSlotsRequest) error {
    return s.db.Transaction(func(tx *gorm.DB) error {
        // 1. ล้างข้อมูลเก่าทั้งหมดในตาราง time_slots
        if err := tx.Exec("DELETE FROM time_slots").Error; err != nil {
            return err
        }

        layout := "15:04"
        current, _ := time.Parse(layout, req.StartWork)
        endWork, _ := time.Parse(layout, req.EndWork)

        // 2. วนลูปสร้างช่วงเวลาใหม่ตาม IntervalMins ที่ระบุมา
        for current.Before(endWork) {
            next := current.Add(time.Duration(req.IntervalMins) * time.Minute)
            
            // ถ้าเวลาถัดไปเกินเวลาเลิกงานที่กำหนด ให้หยุด
            if next.After(endWork) {
                break
            }

            // คำนวณนาทีสะสมสำหรับใช้เช็คตารางสอน
            startMin := current.Hour()*60 + current.Minute()
            endMin := next.Hour()*60 + next.Minute()

            slot := entity.TimeSlot{
                StartTime:   current.Format(layout),
                EndTime:     next.Format(layout),
                StartMinute: startMin,
                EndMinute:   endMin,
            }

            if err := tx.Create(&slot).Error; err != nil {
                return err
            }

            // เลื่อนจุดเริ่มไปยังจุดจบของ Slot ปัจจุบัน
            current = next
        }
        return nil
    })
}