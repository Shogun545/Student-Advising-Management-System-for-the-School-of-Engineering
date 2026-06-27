export type Role = "admin" | "advisor" | "student";

export type MenuItem = {
  key: string;
  label: string;
  href: string;
  icon?: "dashboard" | "users" | "settings" | "appointments" | "profile" | "students" | "calendar" | "document" | "report" | "faq" | "advisornonavailability" | "book";
};

export const MENU_BY_ROLE: Record<Role, MenuItem[]> = {
  admin: [
    
    { key: "admin-semesters", label: "จัดการภาคการศึกษา", href: "/admin/semesters", icon: "book" },
    { key:  "admin-academiccalendar", label: "ปฏิทินวิชาการ", href: "/admin/calendar", icon: "calendar" },
    { key: "admin-users", label: "จัดการผู้ใช้งาน", href: "/admin/manageuser", icon: "users" },
    { key: "admin-profile", label: "โปรไฟล์ของฉัน", href: "/admin/profile", icon: "profile" },
    { key: "admin-register", label: "เพิ่มผู้ใช้งานใหม่", href: "/admin/register", icon: "settings" },
    { key: "admin-report", label: "รายการปัญหา", href: "/admin/report", icon: "report" },
    { key: "admin-faq", label: "คำถามที่พบบ่อย", href: "/admin/faq", icon: "faq" },
    { key: "admin-manage-slots", label: "จัดการช่วงเวลามาตรฐาน", href: "/admin/manage-slots", icon: "advisornonavailability" },

  ],
  advisor: [
    //{ key: "advisor-dashboard", label: "Dashboard", href: "/advisor/dashboard", icon: "dashboard" },
    { key: "advisor-nonavailability", label: "ตารางภาระงาน", href: "/advisor/advisornonavailability", icon: "advisornonavailability" },
    { key: "advisor-appointments", label: "คำขอนัดหมาย", href: "/advisor/appointments", icon: "appointments" },
    { key: "advisor-advisorlog", label: "บันทึกการปรึกษา", href: "/advisor/advisorlog", icon: "document" },
    { key: "advisor-progress", label: "ตรวจรายงานความคืบหน้า", href: "/advisor/progressreports", icon: "document" },
    { key: "advisor-students", label: "นักศึกษาในที่ปรึกษา", href: "/advisor/mystudents", icon: "users" },
    { key: "advisor-profile", label: "โปรไฟล์ของฉัน", href: "/advisor/profile", icon: "profile" },
    { key: "advisor-report", label: "รายงานปัญหา", href: "/advisor/report", icon: "report" },
    { key: "advisor-faq", label: "คำถามที่พบบ่อย", href: "/advisor/faq", icon: "faq" },
  ],
  student: [
    //{key: "student-dashboard",label: "My Dashboard",href: "/student/dashboard", icon: "dashboard"},
    { key: "student-appointments", label: "นัดหมายของฉัน", href: "/student/appointments", icon: "appointments" },
    { key: "student-booking", label: "นัดหมายอาจารย์ที่ปรึกษา", href: "/student/booking", icon: "appointments" },
    { key: "student-profile", label: "โปรไฟล์ของฉัน", href: "/student/profile", icon: "profile" },
    { key: "student-advisorlog", label: "บันทึกการปรึกษา", href: "/student/advisorlog", icon: "document" },
    { key: "student-report", label: "รายงานปัญหา", href: "/student/report", icon: "report" },
    { key: "student-faq", label: "คำถามที่พบบ่อย", href: "/student/faq", icon: "faq" },
    { key: "student-advisordirectory", label: "ทำเนียบอาจารย์ที่ปรึกษา", href: "/student/advisordirectory", icon: "users" },
  ],
};
