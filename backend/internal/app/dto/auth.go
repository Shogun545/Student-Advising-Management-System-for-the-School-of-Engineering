package dto

// สำหรับรับอีเมลในหน้า Forgot Password
type ForgotPasswordRequest struct {
    Email string `json:"email" binding:"required,email"`
}

// สำหรับรับ Token และรหัสใหม่ในหน้า Reset Password
type ResetPasswordRequest struct {
    Token       string `json:"token" binding:"required"`
    NewPassword string `json:"newPassword" binding:"required,min=8"`
}


type CreateUserRequest struct {
    SutId        string `json:"sut_id"`
    FirstName    string `json:"first_name"`
    LastName     string `json:"last_name"`
    Email        string `json:"email"`
    Phone        string `json:"phone"`
    Password     string `json:"password"`
    PrefixID     uint   `json:"prefix_id"`
    RoleID       uint   `json:"role_id"`
    MajorID      uint   `json:"major_id"`
    DepartmentID *uint  `json:"department_id"`
    Birthday     string `json:"birthday"`
    // สำหรับ Student
    YearOfStudy int    `json:"year_of_study"`
    ManagerID    *uint  `json:"manager_id"`
    AdvisorProfileID *uint `json:"advisor_profile_id"`

    // สำหรับ Advisor
    OfficeRoom  string `json:"office_room"`
    Specialties string `json:"specialties"`
}

type DeleteUserRequest struct {
    SutID string `json:"sut_id" binding:"required"`
}