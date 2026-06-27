package repository

import (
    "backend/internal/app/entity"
    "gorm.io/gorm"
)

// 1. เปลี่ยนชื่อเป็น MasterRepository ให้ครอบคลุมทุก Master Data
type MasterRepository interface {
    FindAll() ([]entity.Prefix, error) // สำหรับดึง Prefix
    GetMajors() ([]entity.Major, error)
    GetAllDepartments() ([]entity.Department, error)
}

type masterRepository struct {
    db *gorm.DB
}

// 2. ปรับ Constructor ให้ return MasterRepository
func NewMasterRepository(db *gorm.DB) MasterRepository {
    return &masterRepository{db: db}
}

// --- Implementation ---

// สำหรับ Prefix
func (r *masterRepository) FindAll() ([]entity.Prefix, error) {
    var prefixes []entity.Prefix
    err := r.db.Find(&prefixes).Error
    return prefixes, err
}

// สำหรับ Major
func (r *masterRepository) GetMajors() ([]entity.Major, error) {
    var majors []entity.Major
    err := r.db.Find(&majors).Error
    return majors, err
}

// สำหรับ Department (ที่คุณต้องการเพิ่ม)
func (r *masterRepository) GetAllDepartments() ([]entity.Department, error) {
    var departments []entity.Department
    err := r.db.Find(&departments).Error
    return departments, err
}