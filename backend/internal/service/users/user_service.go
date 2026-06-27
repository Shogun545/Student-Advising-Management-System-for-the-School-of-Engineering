package service

import (
    "backend/internal/app/dto"
    "backend/internal/app/entity"
    "backend/internal/app/repository"
    "golang.org/x/crypto/bcrypt"
    "strings" // เพิ่มสำหรับเช็คตัวอักษร
    "fmt"
    "errors"
)

type UserService struct {
    repo *repository.UserRepository
}

func NewUserService(r *repository.UserRepository) *UserService {
    return &UserService{repo: r}
}

func (s *UserService) RegisterUser(req dto.CreateUserRequest) error {
	// 1. ตรวจสอบ Role จากฐานข้อมูล
	role, err := s.repo.GetRoleByID(req.RoleID)
	if err != nil {
		return fmt.Errorf("role not found in database for ID: %d", req.RoleID)
	}

	// 2. Hash Password เพื่อความปลอดภัย
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), 10)
	if err != nil {
		return fmt.Errorf("failed to hash password: %v", err)
	}

	// 3. เตรียมโครงสร้าง Entity User
	user := entity.User{
		SutId:        req.SutId,
		FirstName:    req.FirstName,
		LastName:     req.LastName,
		Email:        req.Email,
		Phone:        req.Phone,
		PasswordHash: string(hash),
		PrefixID:     req.PrefixID,
		RoleID:       req.RoleID,
		MajorID:      req.MajorID,
		DepartmentID: req.DepartmentID,
		Birthday:     req.Birthday,
		Active:       true,
		ManagerID:    req.ManagerID,
	}

	// ผูก Role เข้ากับ User เพื่อใช้ในการ Validate
	user.Role = role

	// 4. แยกการจัดการตามประเภทของบทบาท (Role)
	if strings.EqualFold(role.Role, "Student") {
    user.StudentProfile = &entity.StudentProfile{
        YearOfStudy:      req.YearOfStudy,
        AdvisorProfileID: req.AdvisorProfileID,
    }

    // --- แก้ไขตรงนี้ให้ชื่อฟิลด์ตรงกับ Entity ---
    user.StudentProfile.StudentAcademicRecord = &entity.StudentAcademicRecord{
        AcademicYear:   "2567", // เปลี่ยนเป็น string ตามที่กำหนดใน Entity
        Semester:       1,
        TermGPA:        0.00,   // ใช้ TermGPA แทน GPAX
        CumulativeGPA:  0.00,   // ใช้ CumulativeGPA
        AcademicStatus: "ปกติ",  // เพิ่มฟิลด์ที่ Required (binding:"required")
    }

		// ตรวจสอบความถูกต้องของข้อมูลนักศึกษา
		if err := user.ValidateSutIdByRole(); err != nil {
			return err
		}
		if err := user.ValidateStudentProfile(); err != nil {
			return err
		}

	} else if strings.EqualFold(role.Role, "Advisor") {
		// สร้าง Profile ของอาจารย์ที่ปรึกษา
		user.AdvisorProfile = &entity.AdvisorProfile{
			OfficeRoom:  req.OfficeRoom,
			Specialties: req.Specialties,
			IsActive:    true,
		}
		
		if err := user.ValidateSutIdByRole(); err != nil {
			return err
		}
		
		// เชื่อมความสัมพันธ์กลับมาที่ User
		user.AdvisorProfile.User = &user
		if err := user.AdvisorProfile.Validate(); err != nil {
			return err
		}

	} else if strings.EqualFold(role.Role, "Admin") {
		// สำหรับ Admin ต้องมีสังกัดภาควิชา/หน่วยงาน
		if req.DepartmentID == nil || *req.DepartmentID == 0 {
			return fmt.Errorf("department is required for Admin role")
		}
		
		if err := user.ValidateSutIdByRole(); err != nil {
			return err
		}

	} else {
		return fmt.Errorf("unknown role type: %s", role.Role)
	}

	// 5. บันทึกข้อมูลทั้งหมดลง Database ผ่าน Repository
	// GORM จะสร้างข้อมูลลงในตาราง users, student_profiles, และ student_academic_records ให้เองอัตโนมัติ
	return s.repo.CreateUserWithProfile(&user)
}

// internal/app/service/user_service.go

func (s *UserService) DeleteUser(sutID string) error {
    // 1. ตรวจสอบก่อนว่ามีผู้ใช้งานรายนี้จริงหรือไม่
    user, err := s.repo.FindBySutID(sutID)
    if err != nil {
        return errors.New("ไม่พบผู้ใช้งานที่ต้องการลบ")
    }

    // 2. สั่งลบข้อมูลผ่าน Repository
    return s.repo.DeleteBySutID(user.SutId)
}

func (s *UserService) LoginUser(sutID string, password string) (*entity.User, error) {
    user, err := s.repo.FindBySutID(sutID)
    if err != nil {
        return nil, errors.New("รหัสนักศึกษา/พนักงาน หรือรหัสผ่านไม่ถูกต้อง")
    }

    //  2. ตรวจสอบสถานะการระงับบัญชี (จุดสำคัญที่คุณต้องการ!)
    if !user.Active {
        return nil, errors.New("บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ")
    }

    // 3. ตรวจสอบรหัสผ่าน
    err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password))
    if err != nil {
        return nil, errors.New("รหัสนักศึกษา/พนักงาน หรือรหัสผ่านไม่ถูกต้อง")
    }

    return user, nil
}