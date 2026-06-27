package controller

import (
	"net/http"

	"backend/config"
	"backend/internal/app/dto"
	"backend/internal/app/entity"

	"github.com/gin-gonic/gin"
)

import cloudinaryutil "backend/internal/service/report-image"

/*
GET: /reports
*/
func GetAllReport(c *gin.Context) {
	db := config.DB()

	var reports []entity.Report
	db.Preload("User").
		Preload("Status").
		Preload("Topic").
		Preload("Images").
		Order("id ASC").
		Find(&reports)

	var response []dto.ReportDTO

	for _, r := range reports {

		var images []dto.ReportImageDTO
		for _, img := range r.Images {
			images = append(images, dto.ReportImageDTO{
				ID:      img.ID,
				FileURL: img.FileURL,
			})
		}

		item := dto.ReportDTO{
			ID:          r.ID,
			Title:       r.Title,
			Description: r.Description,
			Images:      images,
		}

		if r.User != nil {
			item.User = &dto.ReportUserDTO{
				ID:        r.User.ID,
				FirstName: r.User.FirstName,
				LastName:  r.User.LastName,
				Email:     r.User.Email,
			}
		}

		if r.Status != nil {
			item.Status = &dto.ReportStatusDTO{
				ID:   r.Status.ID,
				Name: r.Status.ReportStatusName,
			}
		}

		if r.Topic != nil {
			item.Topic = &dto.ReportTopicDTO{
				ID:   r.Topic.ID,
				Name: r.Topic.ReportTopicName,
			}
		}

		response = append(response, item)
	}

	c.JSON(http.StatusOK, response)
}

/*
GET: /reports/:id
*/
func GetReport(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var report entity.Report
	if err := db.
		Preload("User").
		Preload("Status").
		Preload("Topic").
		Preload("Images").
		First(&report, id).Error; err != nil {

		c.JSON(http.StatusNotFound, gin.H{
			"error": "report not found",
		})
		return
	}

	c.JSON(http.StatusOK, report)
}

/*
POST: /reports
*/
func CreateReport(c *gin.Context) {
	var payload struct {
		Title         string `json:"title" binding:"required"`
		Description   string `json:"description" binding:"required"`
		ReportTopicID uint   `json:"report_topic_id" binding:"required"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 🔑 ดึง user_id จาก JWT (middleware set มาแล้ว)
	uid, ok := c.Get("user_id")
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "missing user id",
		})
		return
	}

	// 🔐 แปลง type แบบ safe
	var userID uint
	switch v := uid.(type) {
	case float64:
		userID = uint(v)
	case uint:
		userID = v
	case int:
		userID = uint(v)
	default:
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "invalid user id type",
		})
		return
	}

	report := entity.Report{
		Title:          payload.Title,
		Description:    payload.Description,
		ReportTopicID:  payload.ReportTopicID,
		ReportByID:     userID, // ✅ user.id (PK)
		ReportStatusID: 1,      // Pending
	}

	if err := config.DB().Create(&report).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "report created",
		"id":      report.ID,
	})
}

/*
PUT: /reports/:id
*/
func UpdateReport(c *gin.Context) {
	id := c.Param("id")
	db := config.DB()

	var payload struct {
		ReportStatusID uint `json:"report_status_id"`
	}

	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "invalid payload",
		})
		return
	}

	if payload.ReportStatusID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "invalid status id",
		})
		return
	}

	result := db.
		Model(&entity.Report{}).
		Where("id = ?", id).
		Update("report_status_id", payload.ReportStatusID)

	if result.Error != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": result.Error.Error(),
		})
		return
	}

	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "report not found",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "report status updated successfully",
	})
}

/*
DELETE: /reports/:id
*/
func DeleteReport(c *gin.Context) {
    id := c.Param("id")
    db := config.DB()

    // 1) ดึงรูปทั้งหมดของ report นั้น
    var images []entity.ReportImage
    db.Where("report_id = ?", id).Find(&images)

    // 2) ลบไฟล์บน Cloudinary
    for _, img := range images {
        if img.PublicID != "" {
            _ = cloudinaryutil.DeleteFromCloudinary(img.PublicID)
        }
    }

    // 3) ลบ record รูปใน DB
    db.Where("report_id = ?", id).Delete(&entity.ReportImage{})

    // 4) ลบ report
    if err := db.Delete(&entity.Report{}, id).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"message": "report deleted successfully"})
}
