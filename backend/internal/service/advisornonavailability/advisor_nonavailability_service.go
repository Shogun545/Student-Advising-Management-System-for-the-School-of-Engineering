package service

import (
	"backend/internal/app/dto"
	"backend/internal/app/entity"
	"backend/internal/app/repository"
)

type AdvisorAvailabilityService struct {
	Repo repository.AdvisorAvailabilityRepository
}

func NewAdvisorAvailabilityService(repo repository.AdvisorAvailabilityRepository) *AdvisorAvailabilityService {
	return &AdvisorAvailabilityService{Repo: repo}
}

func (s *AdvisorAvailabilityService) GetMySchedule(advisorID uint) ([]dto.AvailabilityResponse, error) {
	data, err := s.Repo.FindAllByAdvisorID(advisorID)
	if err != nil {
		return nil, err
	}

	var response []dto.AvailabilityResponse
	for _, item := range data {
		var courseCode, courseName string

		if item.TypeAvailabillity == "lecture" {
			if item.TimeNonAvailability.SubjectsID != nil {
				courseCode = *item.TimeNonAvailability.SubjectsID
			}
			if item.TimeNonAvailability.Subjects != nil {
				courseName = *item.TimeNonAvailability.Subjects
			}
		} else {
			if item.TimeNonAvailability.Title != nil {
				courseCode = *item.TimeNonAvailability.Title
			}
			if item.TimeNonAvailability.Description != nil {
				courseName = *item.TimeNonAvailability.Description
			}
		}

		response = append(response, dto.AvailabilityResponse{
			ID:           item.ID,
			Day:          item.Day,
			Date:         item.Date.Format("2006-01-02"),
			IsRecurring:  item.IsRecurring,
			StartTime:    item.TimeNonAvailability.StartTime.Format("15:04"),
			EndTime:      item.TimeNonAvailability.EndTime.Format("15:04"),
			CourseCode:   courseCode,
			CourseName:   courseName,
			Room:         item.Location,
			Type:         item.TypeAvailabillity,
			Term:         item.Term,
			AcademicYear: item.AcademicYear, // ✅ [เพิ่ม] ส่งปีการศึกษากลับไป
		})
	}
	return response, nil
}

func (s *AdvisorAvailabilityService) Create(advisorNav *entity.AdvisorNonAvailability, timeSlot *entity.TimeNonAvailability) error {
	return s.Repo.Create(advisorNav, timeSlot)
}

func (s *AdvisorAvailabilityService) Update(id uint, updates map[string]interface{}, timeUpdates map[string]interface{}) error {
	return s.Repo.Update(id, updates, timeUpdates)
}

func (s *AdvisorAvailabilityService) Delete(id uint) error {
	return s.Repo.Delete(id)
}

// ✅ [แก้ไข] รับปีการศึกษาเพิ่ม
func (s *AdvisorAvailabilityService) CopyLectures(advisorID uint, fromTerm int, fromYear string, toTerm int, toYear string) error {
	// ป้องกันการ Copy ใส่เทอมและปีเดิม
	if fromTerm == toTerm && fromYear == toYear {
		return nil
	}
	return s.Repo.CopyLectures(advisorID, fromTerm, fromYear, toTerm, toYear)
}