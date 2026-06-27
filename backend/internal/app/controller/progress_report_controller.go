package controller

import (
	"net/http"
	"strconv"
	"time"

	"backend/internal/app/dto"
	"backend/internal/app/entity"
	"backend/internal/service/progressreport"
	cloudinaryutil "backend/internal/service/report-image"

	"github.com/gin-gonic/gin"
)

// 1. เพิ่ม Update ใน Interface
type ProgressReportController interface {
	Create(c *gin.Context)
	Review(c *gin.Context)
	GetByLogID(c *gin.Context)
	Update(c *gin.Context) // ✅ เพิ่มตรงนี้
}

type progressReportController struct {
	service progressreport.ProgressReportService
}

func NewProgressReportController(service progressreport.ProgressReportService) ProgressReportController {
	return &progressReportController{service: service}
}

// POST /api/reports
func (ctrl *progressReportController) Create(c *gin.Context) {
	// 1. เรียกใช้ DTO
	var req dto.CreateProgressReportRequest

	if err := c.ShouldBind(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง: " + err.Error()})
		return
	}

	// 2. จัดการไฟล์ (File Handling) - ใช้ Cloudinary
	var fileName, fileURL, publicID string
	if req.File != nil {
		var err error
		fileURL, publicID, err = cloudinaryutil.UploadToCloudinary(req.File)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "ไม่สามารถอัพโหลดไฟล์ได้: " + err.Error()})
			return
		}
		if fileURL == "" {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Cloudinary returned empty URL"})
			return
		}
		fileName = req.File.Filename
	}

	dummyActionItemID := req.AdvisorLogsID
	// 3. Map DTO -> Entity
	report := entity.ProgressReport{
		AdvisorLogsID: req.AdvisorLogsID,
		Body:          req.Body,
		FileName:      fileName,
		FilePath:      fileURL, // เก็บ Cloudinary URL
		Status:        "PendingReport",
		ActionItemID:  &dummyActionItemID,
	}

	createdReport, err := ctrl.service.SubmitReport(&report)
	if err != nil {
		if publicID != "" {
			_ = cloudinaryutil.DeleteFromCloudinary(publicID) // Cleanup
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 4. ส่ง Response กลับด้วย DTO
	c.JSON(http.StatusCreated, gin.H{
		"message": "ส่งรายงานเรียบร้อยแล้ว",
		"data":    toReportResponse(createdReport, c.Request.Host),
	})
}

// PATCH /api/reports/:id/review
func (ctrl *progressReportController) Review(c *gin.Context) {
	idStr := c.Param("id")
	reportID, _ := strconv.ParseUint(idStr, 10, 64)

	// 1. เรียกใช้ DTO
	var req dto.ReviewProgressReportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง: " + err.Error()})
		return
	}

	err := ctrl.service.ReviewReport(uint(reportID), req.Status, req.Feedback)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "บันทึกผลการตรวจสอบเรียบร้อยแล้ว",
	})
}

// GET /api/advisor-logs/:log_id/report
func (ctrl *progressReportController) GetByLogID(c *gin.Context) {
	logIDStr := c.Param("log_id")
	logID, _ := strconv.ParseUint(logIDStr, 10, 64)

	report, err := ctrl.service.GetReportByLogID(uint(logID))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "ไม่พบข้อมูลรายงาน"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": toReportResponse(report, c.Request.Host),
	})
}

// ✅ PUT /api/progress_reports/:id
func (ctrl *progressReportController) Update(c *gin.Context) {
	// 1. รับ ID
	idParam := c.Param("id")
	id, err := strconv.ParseUint(idParam, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID ไม่ถูกต้อง"})
		return
	}

	// 2. Bind FormData เข้า DTO
	// ตรวจสอบว่าในไฟล์ dto มี struct UpdateProgressReportInput หรือยัง
	var input dto.UpdateProgressReportInput

	// ShouldBind จะจัดการ map ค่าจาก form-data (body, file) เข้า struct ให้เอง
	if err := c.ShouldBind(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง: " + err.Error()})
		return
	}

	// 3. เรียก Service (Service จะจัดการ Logic การเซฟไฟล์เอง ตามที่เราแก้ไปก่อนหน้า)
	result, err := ctrl.service.Update(uint(id), input)
	if err != nil {
		// เช็ค Error เพื่อ return status code ที่เหมาะสม
		errMsg := err.Error()
		if errMsg == "ไม่พบรายงานนี้ในระบบ" {
			c.JSON(http.StatusNotFound, gin.H{"error": errMsg})
		} else if errMsg == "ไม่สามารถแก้ไขรายงานที่ผ่านการอนุมัติแล้วได้" {
			c.JSON(http.StatusForbidden, gin.H{"error": errMsg})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": errMsg})
		}
		return
	}

	// 4. Return Success (ใช้ toReportResponse เพื่อให้ format ตรงกับ API อื่น)
	c.JSON(http.StatusOK, gin.H{
		"message": "แก้ไขรายงานเรียบร้อยแล้ว",
		"data":    toReportResponse(result, c.Request.Host),
	})
}

// ==========================================
// Helper Function: Mapper
// ==========================================

// แปลง Entity -> DTO Response
func toReportResponse(ent *entity.ProgressReport, host string) dto.ProgressReportResponse {
	feedbacks := make([]dto.ReportFeedbackResponse, 0, len(ent.Feedbacks))
	for _, f := range ent.Feedbacks {
		feedbacks = append(feedbacks, dto.ReportFeedbackResponse{
			ID:        f.ID,
			Body:      f.Body,
			CreatedAt: f.CreatedAt.Format(time.RFC3339),
		})
	}

	return dto.ProgressReportResponse{
		ID:            ent.ID,
		AdvisorLogsID: ent.AdvisorLogsID,
		Body:          ent.Body,
		Status:        ent.Status,

		FileName:  ent.FileName,
		FilePath:  ent.FilePath,
		CreatedAt: ent.CreatedAt.Format(time.RFC3339),

		Feedbacks: feedbacks,
	}
}
