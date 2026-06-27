export interface ManagedUserEntry {
    sutId: string;
    prefix: string; 
    firstName: string; 
    lastName: string; 
    fullName: string;
    email: string;
    role: string;
    majorName: string;      // สาขาวิชา
    active: boolean;
    createdAt?: string; 
    profile_image?: string;
    // Field เสริมที่อาจถูกเพิ่มใน Frontend เพื่อใช้เป็น Key หรือสำหรับการแสดงผล
    id?: string; 
}


// AdminManagedUsersResponse (อิงตาม Go Backend DTO)
export interface AdminManagedUsersResponse {
    totalUsers: number;
    users: ManagedUserEntry[];
}

// UserFilters (ใช้สำหรับส่ง Query Params ใน Request List)
export interface UserFilters {
    role?: string;
    status?: string;
    major?: string;
    search?: string; // สำหรับค้นหา (SutID, Name, Email)
}


// AdminUserDetailResponse ใช้สำหรับแสดงรายละเอียดผู้ใช้ใน Modal
export interface AdminUserDetailResponse {
    sutId: string;
    prefix: string;      // <--- เพิ่มฟิลด์นี้
    firstName: string;   // <--- เพิ่มฟิลด์นี้
    lastName: string;    // <--- เพิ่มฟิลด์นี้
    fullName: string;
    email: string;
    phone: string;
    role: string;
    departmentName: string;
    majorName: string;
    active: boolean;
    profile_image?: string;
    
    // ข้อมูลเฉพาะอาจารย์ (optional)
    officeRoom?: string;   
    specialties?: string;  

    // ข้อมูลเฉพาะนักศึกษา (optional)
    yearOfStudy?: number; 
    gpaLatest?: number;   
}


export interface MajorEntry {
    ID: number;   
    major: string;
}

export interface UpdateUserStatusRequest {
    status: string; // เช่น "Active", "Inactive", "Suspended"
}

export interface UserCreatedDateResponse {
  sut_id: string
  created_at: string 
}

// ข้อมูลที่ส่งไปยัง Backend เพื่อสร้าง User ใหม่
export interface CreateUserRequest {
  sut_id: string;
  prefix_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password?: string;
  birthday: string;
  major_id: number;
  role_id: number;
  department_id?: number | null;
  year_of_study?: number;       // เฉพาะนักศึกษา
  advisor_profile_id?: number;  // เฉพาะนักศึกษา
  office_room?: string;         // เฉพาะอาจารย์
  specialties?: string;         // เฉพาะอาจารย์
  manager_id: number;           // ID ของแอดมินที่สร้าง
}

// ข้อมูลสาขาวิชาจากฐานข้อมูล
export interface MajorEntry {
  ID: number;
  major: string;
}

// ข้อมูลคำนำหน้าจากฐานข้อมูล
export interface PrefixEntry {
  id: number;
  prefix: string;
}

export interface DeleteUserResponse {
  message: string;
}

export interface DepartmentEntry {
    id: number;
    name: string;
}