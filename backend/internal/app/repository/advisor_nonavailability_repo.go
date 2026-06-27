package repository

import (
	"backend/internal/app/entity"

	"gorm.io/gorm"
)

type AdvisorAvailabilityRepository interface {
	Create(advisorNav *entity.AdvisorNonAvailability, timeSlot *entity.TimeNonAvailability) error
	FindAllByAdvisorID(advisorID uint) ([]entity.AdvisorNonAvailability, error)
	Update(id uint, updates map[string]interface{}, timeUpdates map[string]interface{}) error
	Delete(id uint) error
	// ✅ [แก้ไข] รับปีการศึกษาเพิ่ม
	CopyLectures(advisorID uint, fromTerm int, fromYear string, toTerm int, toYear string) error
}

type advisorAvailabilityRepository struct {
	db *gorm.DB
}

func NewAdvisorAvailabilityRepository(db *gorm.DB) AdvisorAvailabilityRepository {
	return &advisorAvailabilityRepository{db: db}
}

func (r *advisorAvailabilityRepository) Create(advisorNav *entity.AdvisorNonAvailability, timeSlot *entity.TimeNonAvailability) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(timeSlot).Error; err != nil {
			return err
		}
		advisorNav.TimeID = timeSlot.ID
		if err := tx.Create(advisorNav).Error; err != nil {
			return err
		}
		return nil
	})
}

func (r *advisorAvailabilityRepository) FindAllByAdvisorID(advisorID uint) ([]entity.AdvisorNonAvailability, error) {
	var availabilities []entity.AdvisorNonAvailability
	err := r.db.Preload("TimeNonAvailability").Where("advisor_id = ?", advisorID).Find(&availabilities).Error
	return availabilities, err
}

func (r *advisorAvailabilityRepository) Update(id uint, updates map[string]interface{}, timeUpdates map[string]interface{}) error {
	var advisorNav entity.AdvisorNonAvailability
	if err := r.db.First(&advisorNav, id).Error; err != nil {
		return err
	}
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&advisorNav).Updates(updates).Error; err != nil {
			return err
		}
		if err := tx.Model(&entity.TimeNonAvailability{}).Where("id = ?", advisorNav.TimeID).Updates(timeUpdates).Error; err != nil {
			return err
		}
		return nil
	})
}

func (r *advisorAvailabilityRepository) Delete(id uint) error {
	var advisorNav entity.AdvisorNonAvailability
	if err := r.db.First(&advisorNav, id).Error; err != nil {
		return err
	}
	tx := r.db.Begin()
	if err := tx.Delete(&advisorNav).Error; err != nil {
		tx.Rollback()
		return err
	}
	if err := tx.Delete(&entity.TimeNonAvailability{}, advisorNav.TimeID).Error; err != nil {
		tx.Rollback()
		return err
	}
	return tx.Commit().Error
}

// ✅ [แก้ไข] Implementation ของ CopyLectures
func (r *advisorAvailabilityRepository) CopyLectures(advisorID uint, fromTerm int, fromYear string, toTerm int, toYear string) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		// 1. ค้นหาข้อมูล Lecture โดยระบุทั้ง Term และ AcademicYear
		var oldItems []entity.AdvisorNonAvailability
		if err := tx.Preload("TimeNonAvailability").
			Where("advisor_id = ? AND term = ? AND academic_year = ? AND type_availabillity = ?", advisorID, fromTerm, fromYear, "lecture").
			Find(&oldItems).Error; err != nil {
			return err
		}

		if len(oldItems) == 0 {
			return nil
		}

		// 2. Loop สร้างข้อมูลใหม่
		for _, oldItem := range oldItems {
			newTime := entity.TimeNonAvailability{
				StartTime:   oldItem.TimeNonAvailability.StartTime,
				EndTime:     oldItem.TimeNonAvailability.EndTime,
				Title:       oldItem.TimeNonAvailability.Title,
				Description: oldItem.TimeNonAvailability.Description,
				SubjectsID:  oldItem.TimeNonAvailability.SubjectsID,
				Subjects:    oldItem.TimeNonAvailability.Subjects,
			}

			if err := tx.Create(&newTime).Error; err != nil {
				return err
			}

			newItem := entity.AdvisorNonAvailability{
				AdvisorID:         advisorID,
				Term:              toTerm, // ✅ เทอมใหม่
				AcademicYear:      toYear, // ✅ ปีการศึกษาใหม่
				Day:               oldItem.Day,
				Location:          oldItem.Location,
				TypeAvailabillity: "lecture",
				IsRecurring:       true,
				TimeID:            newTime.ID,
			}

			if err := tx.Create(&newItem).Error; err != nil {
				return err
			}
		}
		return nil
	})
}