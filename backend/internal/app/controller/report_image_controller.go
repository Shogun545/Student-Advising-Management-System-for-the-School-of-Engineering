package controller

import (
	"backend/config"
	"backend/internal/app/entity"
	//"fmt"
	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"net/http"
	"strconv"
	//"time"
)

import cloudinaryutil "backend/internal/service/report-image"

func UploadReportImages(c *gin.Context) {
	idParam := c.Param("id")
	db := config.DB()

	reportID, err := strconv.ParseUint(idParam, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid report id"})
		return
	}

	form, err := c.MultipartForm()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid multipart form"})
		return
	}

	files := form.File["images"]
	if len(files) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no images uploaded"})
		return
	}

	var uploaded []entity.ReportImage

	for _, file := range files {

		// ✅ Upload ไป Cloudinary
		url, publicID, err := cloudinaryutil.UploadToCloudinary(file)

		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		
		if url == "" {
    		c.JSON(http.StatusBadRequest, gin.H{
        		"error": "cloudinary returned empty url",
    		})
    		return
		}

		image := entity.ReportImage{
			FileURL:  url, // ✅ เป็นลิงก์ cloudinary
			PublicID:  publicID,
			FileType: file.Header.Get("Content-Type"),
			ReportID: uint(reportID),
		}

		ok, err := govalidator.ValidateStruct(image)
		if !ok {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		if err := db.Create(&image).Error; err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		uploaded = append(uploaded, image)
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "images uploaded successfully",
		"images":  uploaded,
	})
}


func DownloadFile(c *gin.Context) {
	filename := c.Param("filename")
	filePath := "uploads/" + filename

	c.Header("Content-Disposition", "attachment; filename="+filename)
	c.Header("Content-Type", "application/octet-stream")
	c.File(filePath)
}
