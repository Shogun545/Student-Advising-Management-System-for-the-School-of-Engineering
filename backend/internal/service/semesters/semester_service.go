package service

import (
	"backend/internal/app/entity"
	"backend/internal/app/repository"
)

type SemesterService struct {
	Repo repository.SemesterRepository
}

func NewSemesterService(repo repository.SemesterRepository) *SemesterService {
	return &SemesterService{Repo: repo}
}

func (s *SemesterService) GetAll() ([]entity.Semester, error) {
	return s.Repo.FindAll()
}

func (s *SemesterService) Create(sem *entity.Semester) error {
	return s.Repo.Create(sem)
}

func (s *SemesterService) Update(id uint, sem *entity.Semester) error {
	return s.Repo.Update(id, sem)
}

func (s *SemesterService) Delete(id uint) error {
	return s.Repo.Delete(id)
}

func (s *SemesterService) SetCurrent(id uint) error {
	return s.Repo.SetCurrent(id)
}