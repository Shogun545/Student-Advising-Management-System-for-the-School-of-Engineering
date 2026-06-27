package repository

import (
	"backend/internal/app/entity"
	"gorm.io/gorm"
)

type SemesterRepository interface {
	FindAll() ([]entity.Semester, error)
	Create(semester *entity.Semester) error
	Update(id uint, semester *entity.Semester) error
	Delete(id uint) error
	SetCurrent(id uint) error // ตั้งค่าให้เป็นเทอมปัจจุบัน
}

type semesterRepository struct {
	DB *gorm.DB
}

func NewSemesterRepository(db *gorm.DB) SemesterRepository {
	return &semesterRepository{DB: db}
}

func (r *semesterRepository) FindAll() ([]entity.Semester, error) {
	var semesters []entity.Semester
	// เรียงตามปีและเทอมล่าสุดขึ้นก่อน
	err := r.DB.Order("academic_year desc, term desc").Find(&semesters).Error
	return semesters, err
}

func (r *semesterRepository) Create(semester *entity.Semester) error {
	return r.DB.Create(semester).Error
}

func (r *semesterRepository) Update(id uint, semester *entity.Semester) error {
    return r.DB.Model(&entity.Semester{}).Where("id = ?", id).Updates(semester).Error
}

func (r *semesterRepository) Delete(id uint) error {
	return r.DB.Delete(&entity.Semester{}, id).Error
}

func (r *semesterRepository) SetCurrent(id uint) error {
	return r.DB.Transaction(func(tx *gorm.DB) error {
		// 1. ปรับทุกอันให้เป็น false
		if err := tx.Model(&entity.Semester{}).Where("1=1").Update("is_current", false).Error; err != nil {
			return err
		}
		// 2. ปรับ id ที่เลือกให้เป็น true
		if err := tx.Model(&entity.Semester{}).Where("id = ?", id).Update("is_current", true).Error; err != nil {
			return err
		}
		return nil
	})
}