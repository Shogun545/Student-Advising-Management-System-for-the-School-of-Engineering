package advisorlog

import (
	"context"
	"errors"
	"mime/multipart"
	"strings"
	"time"

	"github.com/asaskevich/govalidator"
	"gorm.io/gorm"

	"backend/internal/app/dto"
	"backend/internal/app/entity"
	cloudinaryutil "backend/internal/service/report-image"
)

type Service interface {
	// ✅ เพิ่ม requesterID เพื่อเช็คว่าเป็นเจ้าของนัดหมายจริงไหม
	Create(ctx context.Context, req dto.AdvisorLogCreateReq, requesterID uint, requesterRole string) (*dto.AdvisorLogCreateResp, error)
	GetByID(ctx context.Context, id uint, requesterID uint, requesterRole string) (*dto.AdvisorLogGetResp, error)
	ListByStudent(ctx context.Context, studentUserID uint, requesterRole string) ([]dto.AdvisorLogListItemResp, error)
	ListAll(ctx context.Context, advisorID uint) ([]dto.AdvisorLogListItemResp, error)
	UpdateStatus(ctx context.Context, id uint, status string) error
	// ✅ เพิ่ม requesterID/Role เพื่อเช็คสิทธิ์ก่อนแก้
	Update(ctx context.Context, id uint, req dto.AdvisorLogUpdateReq, requesterID uint, requesterRole string) (*dto.AdvisorLogUpdateResp, error)
	GetFileForLog(ctx context.Context, logID uint, index int, sutID string) (string, string, error)
}

var (
	ErrAdvisorLogNotFound         = errors.New("advisor log not found")
	ErrInvalidStatus              = errors.New("invalid status")
	ErrSaveFileFailed             = errors.New("save file failed")
	ErrAppointmentNotCompletedYet = errors.New("cannot create log: appointment is not completed yet")
	ErrForbidden                  = errors.New("forbidden")
	ErrFileNotFound               = errors.New("file not found")
)

type service struct {
	db *gorm.DB
}

// New สร้าง advisorlog service (ไม่ต้องใช้ uploadDir แล้ว เพราะใช้ Cloudinary)
func New(db *gorm.DB, _ string) Service {
	return &service{db: db}
}

// ------------------------------
// helpers
// ------------------------------

// cleanupCloudinaryFiles ลบไฟล์จาก Cloudinary โดยใช้ PublicID
func cleanupCloudinaryFiles(publicIDs []string) {
	for _, id := range publicIDs {
		if id == "" {
			continue
		}
		_ = cloudinaryutil.DeleteFromCloudinary(id)
	}
}

func splitCsv(s string) []string {
	if s == "" {
		return nil
	}
	parts := strings.Split(s, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}

func toBase(l entity.AdvisorLog) dto.AdvisorLogRespBase {

	base := dto.AdvisorLogRespBase{
		ID:             l.ID,
		AppointmentID:  l.AppointmentID,
		Title:          l.Title,
		Body:           l.Body,
		Status:         l.Status,
		RequiresReport: l.RequiresReport,
		FileName:       l.FileName,
		FilePath:       l.FilePath,
		CreatedAt:      l.CreatedAt.Format(time.RFC3339),
		UpdatedAt:      l.UpdatedAt.Format(time.RFC3339),
	}

	if l.Appointment != nil {
		// 1. Map ชื่อนักศึกษา
		studentName := "ไม่ระบุชื่อ"
		sutId := ""
		if l.Appointment.StudentUser.ID != 0 {
			studentName = l.Appointment.StudentUser.FirstName + " " + l.Appointment.StudentUser.LastName
			sutId = l.Appointment.StudentUser.SutId
		}

		// 2. Map หัวข้อ
		topicName := ""
		if l.Appointment.Topic.ID != 0 {
			topicName = l.Appointment.Topic.Topic
		}

		// 🔥 3. Map ชื่ออาจารย์ (เพิ่มตรงนี้)
		advisorName := "ไม่ระบุอาจารย์"
		if l.Appointment.AdvisorUser.ID != 0 {
			advisorName = l.Appointment.AdvisorUser.FirstName + " " + l.Appointment.AdvisorUser.LastName
		}

		base.Appointment = &dto.AdvisorLogAppointmentResp{
			ID:          l.Appointment.ID,
			Topic:       topicName,
			StudentName: studentName,
			SutId:       sutId,
			AdvisorName: advisorName,
			StartAt:     l.Appointment.StartTime.Format(time.RFC3339),
		}
	}

	return base
}

// saveFilesToCloudinary อัปโหลดไฟล์ไป Cloudinary และ return URLs + PublicIDs
func saveFilesToCloudinary(files []*multipart.FileHeader, origNames *[]string, urls *[]string, publicIDs *[]string) error {
	for _, fh := range files {
		url, publicID, err := cloudinaryutil.UploadToCloudinary(fh)
		if err != nil {
			return ErrSaveFileFailed
		}
		if url == "" {
			return ErrSaveFileFailed
		}

		*origNames = append(*origNames, fh.Filename)
		*urls = append(*urls, url)
		*publicIDs = append(*publicIDs, publicID)
	}
	return nil
}

// ------------------------------
// CREATE (🔒 Secure: อนุญาตทั้ง นศ. และ อาจารย์เจ้าของนัด)
// ------------------------------
// ⚠️ แก้ Signature: รับ requesterRole เพิ่มเข้ามา
func (s *service) Create(ctx context.Context, req dto.AdvisorLogCreateReq, requesterID uint, requesterRole string) (*dto.AdvisorLogCreateResp, error) {
	// 1. ดึงข้อมูล Appointment มาเช็ค
	var appt entity.Appointment
	if err := s.db.WithContext(ctx).
		Preload("AppointmentStatus").
		First(&appt, req.AppointmentID).Error; err != nil {
		return nil, err
	}

	// 🛡️ Security Check (Logic ใหม่):
	// อนุญาตถ้า:
	// 1. เป็น Student ที่เป็นเจ้าของนัดหมาย (StudentUserID == requesterID)
	// 2. หรือ เป็น Advisor ที่เป็นคู่กรณีในนัดหมาย (AdvisorUserID == requesterID)

	isStudentOwner := appt.StudentUserID == requesterID
	isAdvisorOwner := appt.AdvisorUserID == requesterID

	// ถ้าไม่ใช่ทั้งคู่ -> ห้ามทำรายการ
	if !isStudentOwner && !isAdvisorOwner {
		return nil, ErrForbidden
	}

	// (Optional) ถ้าต้องการบังคับว่าต้อง Completed แล้วเท่านั้นถึงจดบันทึกได้
	if !appt.AppointmentStatus.IsTerminal {
		return nil, ErrAppointmentNotCompletedYet
	}

	// 2. สร้าง Log Object
	log := entity.AdvisorLog{
		AppointmentID:  req.AppointmentID,
		Title:          req.Title,
		Body:           req.Body,
		RequiresReport: req.RequiresReport,
	}

	// status logic
	if strings.ToLower(req.Status) == "draft" {
		log.Status = "Draft"
	} else {
		if log.RequiresReport {
			log.Status = "PendingReport"
		} else {
			log.Status = "Completed"
		}
	}

	if _, err := govalidator.ValidateStruct(log); err != nil {
		return nil, err
	}

	// upload files to Cloudinary
	var savedOrig, savedURLs, savedPublicIDs []string
	if err := saveFilesToCloudinary(req.Files, &savedOrig, &savedURLs, &savedPublicIDs); err != nil {
		cleanupCloudinaryFiles(savedPublicIDs)
		return nil, err
	}

	if len(savedURLs) > 0 {
		log.FileName = strings.Join(savedOrig, ",")
		log.FilePath = strings.Join(savedURLs, ",") // เก็บ Cloudinary URLs
	}

	if err := s.db.WithContext(ctx).Create(&log).Error; err != nil {
		cleanupCloudinaryFiles(savedPublicIDs)
		return nil, err
	}

	return &dto.AdvisorLogCreateResp{
		AdvisorLogRespBase: toBase(log),
	}, nil
}

// ------------------------------
// LIST BY STUDENT ID (🔒 Secure & Filter Completed)
// ------------------------------
func (s *service) ListByStudent(ctx context.Context, studentUserID uint, requesterRole string) ([]dto.AdvisorLogListItemResp, error) {
	var logs []entity.AdvisorLog

	query := s.db.WithContext(ctx).
		Preload("Appointment").
		Preload("Appointment.StudentUser").
		Preload("Appointment.Topic").
		Preload("Appointment.AdvisorUser").
		Joins("JOIN appointments ON appointments.id = advisor_logs.appointment_id").
		Where("appointments.student_user_id = ?", studentUserID).
		// ✅ ถูกต้อง: ใช้ appointment_status_id ตาม Entity ที่คุณส่งมา
		Where("appointments.appointment_status_id = ?", 5)

	if strings.ToLower(requesterRole) == "student" {
		query = query.Where("advisor_logs.status != ?", "Draft")
	}

	err := query.Order("advisor_logs.id desc").Find(&logs).Error
	if err != nil {
		return nil, err
	}

	out := make([]dto.AdvisorLogListItemResp, 0, len(logs))
	for _, l := range logs {
		out = append(out, dto.AdvisorLogListItemResp{
			AdvisorLogRespBase: toBase(l),
		})
	}
	return out, nil
}

// ------------------------------
// GET BY ID (🔒 Secure)
// ------------------------------
func (s *service) GetByID(ctx context.Context, id uint, requesterID uint, requesterRole string) (*dto.AdvisorLogGetResp, error) {
	var log entity.AdvisorLog

	if err := s.db.WithContext(ctx).
		Preload("Appointment").
		First(&log, id).Error; err != nil {

		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrAdvisorLogNotFound
		}
		return nil, err
	}

	// 🛡️ Logic ความปลอดภัย
	if strings.ToLower(requesterRole) == "student" {
		if log.Status == "Draft" {
			return nil, ErrAdvisorLogNotFound
		}
		if log.Appointment == nil || log.Appointment.StudentUserID != requesterID {
			return nil, ErrForbidden
		}
	}

	return &dto.AdvisorLogGetResp{
		AdvisorLogRespBase: toBase(log),
	}, nil
}

// ไฟล์: backend/internal/service/advisorlog/service.go

// ------------------------------
// LIST ALL (advisor) - 🔒 Filter by Advisor ID
// ------------------------------
func (s *service) ListAll(ctx context.Context, advisorID uint) ([]dto.AdvisorLogListItemResp, error) {
	var logs []entity.AdvisorLog

	err := s.db.WithContext(ctx).
		Preload("Appointment").
		Preload("Appointment.StudentUser").
		Preload("Appointment.Topic").
		// Join กับตาราง Appointment เพื่อเช็คเจ้าของ
		Joins("JOIN appointments ON appointments.id = advisor_logs.appointment_id").

		// 1. กรองสถานะนัดหมาย Completed (ตามเดิม)
		Where("appointments.appointment_status_id = ?", 5).

		// 🔥 2. เพิ่มบรรทัดนี้: กรองเฉพาะของอาจารย์คนนี้เท่านั้น!
		Where("appointments.advisor_user_id = ?", advisorID).
		Order("advisor_logs.id desc").
		Find(&logs).Error

	if err != nil {
		return nil, err
	}

	out := make([]dto.AdvisorLogListItemResp, 0, len(logs))
	for _, l := range logs {
		out = append(out, dto.AdvisorLogListItemResp{
			AdvisorLogRespBase: toBase(l),
		})
	}
	return out, nil
}

// ------------------------------
// UPDATE STATUS ONLY
// ------------------------------
func (s *service) UpdateStatus(ctx context.Context, id uint, status string) error {
	allowed := map[string]bool{
		"Draft":         true,
		"PendingReport": true,
		"Completed":     true,
	}
	if !allowed[status] {
		return ErrInvalidStatus
	}

	res := s.db.WithContext(ctx).
		Model(&entity.AdvisorLog{}).
		Where("id = ?", id).
		Update("status", status)

	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrAdvisorLogNotFound
	}
	return nil
}

// ------------------------------
// UPDATE FULL LOG (🔒 Secure: เช็คเจ้าของก่อนแก้)
// ------------------------------
func (s *service) Update(ctx context.Context, id uint, req dto.AdvisorLogUpdateReq, requesterID uint, requesterRole string) (*dto.AdvisorLogUpdateResp, error) {
	var log entity.AdvisorLog
	if err := s.db.WithContext(ctx).Preload("Appointment").First(&log, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrAdvisorLogNotFound
		}
		return nil, err
	}

	// 🛡️ Security Check:
	if strings.ToLower(requesterRole) == "student" {
		// 1. ต้องเป็นเจ้าของ Appointment
		if log.Appointment == nil || log.Appointment.StudentUserID != requesterID {
			return nil, ErrForbidden
		}
		// 2. (Optional) ถ้า Completed แล้ว ห้ามแก้? หรือถ้าเป็น Draft เท่านั้นถึงแก้ได้?
		// (ตรงนี้แล้วแต่ Business Logic ของคุณ ปกติถ้านักศึกษาแก้ได้ตลอดก็ไม่ต้องเช็ค Status)
	}

	// update text fields
	if req.Title != nil && *req.Title != "" {
		log.Title = *req.Title
	}
	if req.Body != nil && *req.Body != "" {
		log.Body = *req.Body
	}
	if req.RequiresReport != nil {
		log.RequiresReport = *req.RequiresReport
	}

	// Files Logic - ใช้ Cloudinary
	if len(req.Files) > 0 {
		var newNames, newURLs, newPublicIDs []string

		if err := saveFilesToCloudinary(req.Files, &newNames, &newURLs, &newPublicIDs); err != nil {
			cleanupCloudinaryFiles(newPublicIDs)
			return nil, ErrSaveFileFailed
		}

		// Note: ไม่ลบไฟล์เก่าจาก Cloudinary เพราะไม่ได้เก็บ PublicID ไว้
		// ถ้าต้องการลบไฟล์เก่า ต้องเพิ่ม field FilePublicID ใน entity

		log.FileName = strings.Join(newNames, ",")
		log.FilePath = strings.Join(newURLs, ",") // เก็บ Cloudinary URLs

		if err := s.db.WithContext(ctx).Save(&log).Error; err != nil {
			cleanupCloudinaryFiles(newPublicIDs)
			return nil, err
		}

	} else {
		if err := s.db.WithContext(ctx).Save(&log).Error; err != nil {
			return nil, err
		}
	}

	return &dto.AdvisorLogUpdateResp{
		AdvisorLogRespBase: toBase(log),
	}, nil
}

// ------------------------------
// GET FILE (Optimization: ถ้าทำได้ ควรใช้ user_id แบบ uint แต่ใช้แบบเดิมก็ไม่ผิด)
// ------------------------------
func (s *service) GetFileForLog(ctx context.Context, logID uint, index int, sutID string) (string, string, error) {
	// ... (Code เดิมส่วนนี้ใช้ได้ครับ ถ้า Controller ส่งมาแค่ sutID) ...
	// ... (logic การเช็คสิทธิ์ในนี้ถือว่าถูกต้องแล้ว) ...
	var log entity.AdvisorLog
	if err := s.db.WithContext(ctx).
		Preload("Appointment").
		First(&log, logID).Error; err != nil {

		if errors.Is(err, gorm.ErrRecordNotFound) {
			return "", "", ErrAdvisorLogNotFound
		}
		return "", "", err
	}

	sutID = strings.TrimSpace(sutID)
	if sutID == "" {
		return "", "", ErrForbidden
	}

	var me entity.User
	if err := s.db.WithContext(ctx).
		Preload("Role").
		Where("sut_id = ?", sutID).
		First(&me).Error; err != nil {
		return "", "", ErrForbidden
	}

	appt := log.Appointment
	if appt == nil {
		return "", "", ErrForbidden
	}
	if me.Role == nil {
		return "", "", ErrForbidden
	}

	role := strings.ToLower(strings.TrimSpace(me.Role.Role))
	switch role {
	case "admin":
		// allow
	case "advisor":
		if me.ID != appt.AdvisorUserID {
			return "", "", ErrForbidden
		}
	case "student":
		if me.ID != appt.StudentUserID {
			return "", "", ErrForbidden
		}
	default:
		return "", "", ErrForbidden
	}

	paths := splitCsv(log.FilePath)
	names := splitCsv(log.FileName)

	if index < 0 || index >= len(paths) {
		return "", "", ErrFileNotFound
	}

	fileURL := strings.TrimSpace(paths[index])
	if fileURL == "" {
		return "", "", ErrFileNotFound
	}

	fileName := fileURL
	if index < len(names) && strings.TrimSpace(names[index]) != "" {
		fileName = strings.TrimSpace(names[index])
	}

	// FilePath is now a Cloudinary URL, just return it directly
	return fileName, fileURL, nil
}
