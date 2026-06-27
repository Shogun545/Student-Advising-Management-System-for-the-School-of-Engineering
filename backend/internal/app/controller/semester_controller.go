package controller

import (
	"backend/internal/app/entity"
	service "backend/internal/service/semesters"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

type SemesterController struct {
	Service *service.SemesterService
}

func NewSemesterController(s *service.SemesterService) *SemesterController {
	return &SemesterController{Service: s}
}

func (ctrl *SemesterController) GetAll(c *gin.Context) {
	result, err := ctrl.Service.GetAll()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, result)
}

func (ctrl *SemesterController) Create(c *gin.Context) {
	var req struct {
		AcademicYear string `json:"academic_year"`
		Term         string `json:"term"`
		StartDate    string `json:"start_date"`
		EndDate      string `json:"end_date"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	start, _ := time.Parse("2006-01-02", req.StartDate)
	end, _ := time.Parse("2006-01-02", req.EndDate)

	sem := entity.Semester{
		AcademicYear: req.AcademicYear,
		Term:         req.Term,
		StartDate:    start,
		EndDate:      end,
		IsCurrent:    false,
	}

	if err := ctrl.Service.Create(&sem); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Created"})
}

func (ctrl *SemesterController) Update(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	var req struct {
		AcademicYear string `json:"academic_year"`
		Term         string `json:"term"`
		StartDate    string `json:"start_date"`
		EndDate      string `json:"end_date"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	start, _ := time.Parse("2006-01-02", req.StartDate)
	end, _ := time.Parse("2006-01-02", req.EndDate)

	sem := entity.Semester{
		AcademicYear: req.AcademicYear,
		Term:         req.Term,
		StartDate:    start,
		EndDate:      end,
	}

	if err := ctrl.Service.Update(uint(id), &sem); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Updated"})
}

func (ctrl *SemesterController) Delete(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	if err := ctrl.Service.Delete(uint(id)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Deleted"})
}

func (ctrl *SemesterController) SetCurrent(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	if err := ctrl.Service.SetCurrent(uint(id)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Set as current term"})
}