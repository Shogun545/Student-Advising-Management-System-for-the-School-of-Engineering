package controller

import (
	"backend/config"
	"backend/internal/app/entity"
	"net/http"
	"backend/internal/app/dto"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func GetPublishedFAQs(c *gin.Context) {
	db := config.DB()

	var faqs []entity.FAQ
	if err := db.
		Preload("Teacher").
		Preload("Topic").
		Where("status = ?", entity.FAQPublished).
		Order("is_pinned DESC, view_count DESC").
		Find(&faqs).Error; err != nil {

		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	res := []dto.FAQResponse{}
	for _, f := range faqs {
		res = append(res, dto.FAQResponse{
			ID:          f.ID,
			Question:    f.Question,
			Answer:      f.Answer,
			TeacherName: f.Teacher.FirstName + " " + f.Teacher.LastName,
			TopicID:   	 f.TopicID,
			TopicName:   f.Topic.Topic,
			Status:      string(f.Status),
			ViewCount:   f.ViewCount,
			IsPinned:    f.IsPinned,
			UpdatedAt:   f.UpdatedAt,
		})
	}

	c.JSON(http.StatusOK, res)
}

func GetFAQ(c *gin.Context) {
	id := c.Param("id")

	var faq entity.FAQ
	db := config.DB()

	if err := db.
		Preload("Teacher").
		Preload("Topic").
		Where("id = ? AND status = ?", id, entity.FAQPublished).
		First(&faq).Error; err != nil {

		c.JSON(http.StatusNotFound, gin.H{"error": "FAQ not found"})
		return
	}

	c.JSON(http.StatusOK, faq)
}


func GetMyFAQs(c *gin.Context) {
	db := config.DB()
	//this to
	val, _ := c.Get("user_id")
	var teacherID uint
	switch v := val.(type) {
    case float64:
        teacherID = uint(v)
    case uint:
        teacherID = v
    case int:
        teacherID = uint(v)
    default:
        teacherID = 0
    }
	//this 

	var faqs []entity.FAQ
	if err := db.
		Preload("Topic").
		Where("create_by = ?", teacherID).
		Order("created_at DESC").
		Find(&faqs).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})

		return
	}

	res := []dto.FAQResponse{}
	for _, f := range faqs {
		res = append(res, dto.FAQResponse{
			ID:        f.ID,
			Question:  f.Question,
			Answer:    f.Answer,
			Status:    string(f.Status),
			ViewCount: f.ViewCount,
			IsPinned:  f.IsPinned,
			TopicID:   f.TopicID,
			TopicName: f.Topic.Topic,
			UpdatedAt: f.UpdatedAt,
		})
	}

	c.JSON(http.StatusOK, res)
}

func CreateFAQ(c *gin.Context) {
	var req dto.CreateFAQRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

		//this to
	val, _ := c.Get("user_id")
	var teacherID uint
	switch v := val.(type) {
    case float64:
        teacherID = uint(v)
    case uint:
        teacherID = v
    case int:
        teacherID = uint(v)
    default:
        teacherID = 0
    }
	//this 

	isPinned := false
	if req.IsPinned != nil {
		isPinned = *req.IsPinned
	}
	
	faq := entity.FAQ{
		Question: req.Question,
		Answer:   req.Answer,
		TopicID:  req.TopicID,
		CreateBy: teacherID,
		Status:   entity.FAQStatus(req.Status),
		IsPinned: isPinned,
	}

	db := config.DB()
	if err := db.Create(&faq).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "FAQ created", "id": faq.ID})
}

func UpdateFAQ(c *gin.Context) {
	id := c.Param("id")
		//this to
	val, _ := c.Get("user_id")
	var teacherID uint
	switch v := val.(type) {
    case float64:
        teacherID = uint(v)
    case uint:
        teacherID = v
    case int:
        teacherID = uint(v)
    default:
        teacherID = 0
    }
	//this 

	var req dto.UpdateFAQRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.DB()

	var faq entity.FAQ
	if err := db.Where("id = ? AND create_by = ?", id, teacherID).First(&faq).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "no permission"})
		return
	}

	db.Model(&faq).Updates(req)
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func DeleteFAQ(c *gin.Context) {
	id := c.Param("id")

	// 🔐 get user_id from context
	val, _ := c.Get("user_id")
	var teacherID uint
	switch v := val.(type) {
	case float64:
		teacherID = uint(v)
	case uint:
		teacherID = v
	case int:
		teacherID = uint(v)
	default:
		teacherID = 0
	}

	db := config.DB()

	result := db.
		Where("id = ? AND create_by = ?", id, teacherID).
		Delete(&entity.FAQ{})

	// ❌ ไม่เจอ record
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "faq not found or no permission",
		})
		return
	}

	// ❌ error DB
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "delete failed",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "FAQ deleted permanently",
	})
}


// IncrementFAQView ใช้สำหรับเพิ่มยอดวิวเมื่อมีคนกดดู FAQ
func IncrementFAQView(c *gin.Context) {
    id := c.Param("id")
    db := config.DB()

    // ใช้คำสั่ง Update แบบนิพจน์เพื่อป้องกัน Race Condition
    if err := db.Model(&entity.FAQ{}).
        Where("id = ?", id).
        Update("view_count", gorm.Expr("view_count + ?", 1)).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "could not update view count"})
        return
    }

    c.JSON(http.StatusOK, gin.H{"message": "view count incremented"})
}