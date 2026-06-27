package progressreport

import (
	"errors"

	"backend/internal/app/dto"
	"backend/internal/app/entity"
	cloudinaryutil "backend/internal/service/report-image"

	"github.com/asaskevich/govalidator"
	"gorm.io/gorm"
)

// 1. Interface: กำหนดว่า Service นี้ทำอะไรได้บ้าง
type ProgressReportService interface {
	SubmitReport(report *entity.ProgressReport) (*entity.ProgressReport, error)
	ReviewReport(reportID uint, status string, feedbackBody string) error
	GetReportByLogID(logID uint) (*entity.ProgressReport, error)
	// ✅ เพิ่ม Update method
	Update(id uint, input dto.UpdateProgressReportInput) (*entity.ProgressReport, error)
}

type progressReportService struct {
	db *gorm.DB
}

func NewProgressReportService(db *gorm.DB) ProgressReportService {
	return &progressReportService{db: db}
}

// ---------------------------------------------------------
// 2. Implementation: ส่วนการทำงานจริง
// ---------------------------------------------------------

// ฟังก์ชันที่ 1: นักศึกษาส่งรายงาน (Submit Report)
func (s *progressReportService) SubmitReport(report *entity.ProgressReport) (*entity.ProgressReport, error) {
	// Step 1: Validate ข้อมูลพื้นฐาน (ตาม Tag ใน Entity)
	if _, err := govalidator.ValidateStruct(report); err != nil {
		return nil, err
	}

	// Step 2: ใช้ Transaction เพื่อความปลอดภัยของข้อมูล
	err := s.db.Transaction(func(tx *gorm.DB) error {
		// 2.1 ตรวจสอบว่า AdvisorLog นี้มีอยู่จริง และต้องการรายงานหรือไม่
		var advisorLog entity.AdvisorLog
		if err := tx.First(&advisorLog, report.AdvisorLogsID).Error; err != nil {
			return errors.New("advisor log not found")
		}
		if !advisorLog.RequiresReport {
			return errors.New("this consultation does not require a report")
		}

		// ✅ 2.2 เช็คว่ามีรายงานเดิมไหม (ถ้ามี -> อาจเป็น resubmit)
		var existing entity.ProgressReport
		findErr := tx.Where("advisor_logs_id = ?", report.AdvisorLogsID).First(&existing).Error

		if findErr == nil {
			// มี report เดิมแล้ว → อนุญาตส่งซ้ำเฉพาะตอนโดนตีกลับ
			if existing.Status != "Need Revision" {
				return errors.New("report already submitted for this log")
			}

			// ✅ Resubmit: update report เดิม แล้วกลับไปรอตรวจ
			existing.Body = report.Body
			existing.FileName = report.FileName
			existing.FilePath = report.FilePath
			existing.Status = "Waiting for Review"

			if err := tx.Save(&existing).Error; err != nil {
				return err
			}

			// ✅ อัปเดต AdvisorLog ให้กลับไป Submitted
			if err := tx.Model(&advisorLog).Update("Status", "Submitted").Error; err != nil {
				return err
			}

			// คืนค่ากลับให้ caller ได้ report ตัวที่อัปเดตแล้ว
			*report = existing
			return nil
		}

		// ถ้า error ไม่ใช่ "ไม่พบ record" ให้ส่ง error ออกไปเลย
		if !errors.Is(findErr, gorm.ErrRecordNotFound) {
			return findErr
		}

		// ✅ 2.3 ไม่เคยมี report มาก่อน → create ใหม่
		report.Status = "Waiting for Review"

		// 2.4 บันทึก Report ลง DB
		if err := tx.Create(report).Error; err != nil {
			return err
		}

		// 2.5 อัปเดตสถานะที่ AdvisorLog ว่า "Submitted" (ส่งแล้ว รอตรวจ)
		if err := tx.Model(&advisorLog).Update("Status", "Submitted").Error; err != nil {
			return err
		}

		return nil
	})

	if err != nil {
		return nil, err
	}

	return report, nil
}

// ฟังก์ชันที่ 2: อาจารย์ตรวจงาน (Review Report)
func (s *progressReportService) ReviewReport(reportID uint, status string, feedbackBody string) error {
	return s.db.Transaction(func(tx *gorm.DB) error {
		// 1. ตรวจสอบว่า Report มีอยู่จริง
		var report entity.ProgressReport
		if err := tx.First(&report, reportID).Error; err != nil {
			return errors.New("progress report not found")
		}

		// 2. สร้าง Feedback (ถ้าอาจารย์มีการพิมพ์ข้อความมา)
		if feedbackBody != "" {
			feedback := entity.ReportFeedback{
				ProgressReportsID: reportID,
				Body:              feedbackBody,
			}
			// Validate Feedback
			if _, err := govalidator.ValidateStruct(&feedback); err != nil {
				return err
			}

			if err := tx.Create(&feedback).Error; err != nil {
				return err
			}
		}

		// 3. อัปเดตสถานะของ ProgressReport
		if err := tx.Model(&report).Update("Status", status).Error; err != nil {
			return err
		}

		// 4. Logic การเชื่อมโยงสถานะกลับไปที่ AdvisorLog
		var newLogStatus string

		if status == "Completed" {
			newLogStatus = "Completed" // ปิดจ็อบ Log นี้
		} else if status == "Need Revision" {
			newLogStatus = "Pending Revision" // ตีกลับให้นักศึกษาแก้
		} else {
			newLogStatus = "In Progress" // กรณีอื่นๆ
		}

		// อัปเดตสถานะแม่ (AdvisorLog)
		if err := tx.Model(&entity.AdvisorLog{}).
			Where("id = ?", report.AdvisorLogsID).
			Update("Status", newLogStatus).Error; err != nil {
			return err
		}

		return nil
	})
}

// ฟังก์ชันที่ 3: ดึงข้อมูลรายงาน (Get Report)
func (s *progressReportService) GetReportByLogID(logID uint) (*entity.ProgressReport, error) {
	var report entity.ProgressReport

	// Preload Feedbacks เพื่อให้เห็นประวัติการคอมเมนต์ด้วย
	err := s.db.Preload("Feedbacks").
		Where("advisor_logs_id = ?", logID).
		First(&report).Error

	if err != nil {
		return nil, err
	}

	return &report, nil
}

// ✅ ฟังก์ชันที่ 4: แก้ไขรายงาน (Update Report)
// ใช้สำหรับการแก้ไขข้อมูลหลังส่ง (ก่อนอาจารย์ตรวจเสร็จ)
func (s *progressReportService) Update(id uint, input dto.UpdateProgressReportInput) (*entity.ProgressReport, error) {
	var report entity.ProgressReport

	// 1. ค้นหา Report ตาม ID
	if err := s.db.First(&report, id).Error; err != nil {
		return nil, errors.New("ไม่พบรายงานนี้ในระบบ")
	}

	// 2. 🔒 Validation: เช็คสถานะ "ห้ามแก้ถ้าตรวจผ่านแล้ว"
	if report.Status == "Completed" || report.Status == "Approved" {
		return nil, errors.New("ไม่สามารถแก้ไขรายงานที่ผ่านการอนุมัติแล้วได้")
	}

	// 3. อัปเดต Body
	report.Body = input.Body

	// 4. 📎 จัดการไฟล์ (ถ้ามีการส่งไฟล์ใหม่มา) - ใช้ Cloudinary
	if input.File != nil {
		// Upload ไป Cloudinary
		fileURL, _, err := cloudinaryutil.UploadToCloudinary(input.File)
		if err != nil {
			return nil, errors.New("อัปโหลดไฟล์ไม่สำเร็จ: " + err.Error())
		}
		if fileURL == "" {
			return nil, errors.New("Cloudinary returned empty URL")
		}

		// อัปเดตข้อมูลไฟล์ใน Struct
		report.FileName = input.File.Filename
		report.FilePath = fileURL // เก็บ Cloudinary URL
	}

	// 5. บันทึกลง DB
	if err := s.db.Save(&report).Error; err != nil {
		return nil, errors.New("บันทึกข้อมูลไม่สำเร็จ")
	}

	return &report, nil
}
