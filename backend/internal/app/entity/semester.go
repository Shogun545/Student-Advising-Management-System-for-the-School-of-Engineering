package entity

import (
	"time"
	"gorm.io/gorm"
)

type Semester struct {
	gorm.Model
	AcademicYear string    `json:"academic_year"` // เช่น "2567"
	Term         string    `json:"term"`          // "1", "2", "3"
	StartDate    time.Time `json:"start_date"`
	EndDate      time.Time `json:"end_date"`
	IsCurrent    bool      `json:"is_current"`    // เอาไว้บอกว่าเป็นเทอมปัจจุบันหรือไม่
}