package master

import (
    "backend/internal/app/dto"
    "backend/internal/app/repository"
    "backend/internal/app/entity"
    "fmt"
)

// 1. เปลี่ยนชื่อ Struct เป็น MasterService
type MasterService struct {
    repo repository.MasterRepository // แนะนำว่าในอนาคตอาจเปลี่ยนชื่อ Interface ใน repo เป็น MasterRepository ด้วย
}

// 2. เปลี่ยนชื่อ Constructor
func NewMasterService(repo repository.MasterRepository) *MasterService {
    return &MasterService{repo: repo}
}

func (s *MasterService) GetAllPrefixes() ([]dto.PrefixResponse, error) {
    prefixes, err := s.repo.FindAll()
    if err != nil {
        return nil, err
    }

    res := make([]dto.PrefixResponse, 0, len(prefixes))
    for _, p := range prefixes {
        res = append(res, dto.PrefixResponse{
            ID:     p.ID,
            Prefix: p.Prefix,
        })
    }
    return res, nil
}

func (s *MasterService) GetAllMajors() ([]entity.Major, error) {
    return s.repo.GetMajors() 
}

// 3. เพิ่มฟังก์ชันสำหรับ Department
func (s *MasterService) GetAllDepartments() ([]entity.Department, error) {
    departments, err := s.repo.GetAllDepartments() // ต้องมีฟังก์ชันนี้ใน Repository
    if err != nil {
        return nil, fmt.Errorf("failed to get departments: %v", err)
    }
    return departments, nil
}