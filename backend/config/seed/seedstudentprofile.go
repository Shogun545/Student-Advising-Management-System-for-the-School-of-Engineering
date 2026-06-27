package seed

import (
	"backend/internal/app/entity"
	"gorm.io/gorm"
	"log"
)

// func SeedStudentProfile(db *gorm.DB) error {

//     // ▸ รายชื่อนักศึกษา 10 คนที่เพิ่มมาใหม่
//     studentSutIDs := []string{
//         "B6608019", "B6608020", "B6608021", "B6608022", "B6608023", "B6608024",
//         "B6608025", "B6608026", "B6608027", "B6608028", "B6608029",
//     }

//     // ▸ หา advisor ก่อน  (T6608019)
//     var advisorUser entity.User
//     if err := db.Where("sut_id = ?", "T6608019").First(&advisorUser).Error; err != nil {
//         return err
//     }

//     var advisorProfile entity.AdvisorProfile
//     if err := db.Where("user_id = ?", advisorUser.ID).First(&advisorProfile).Error; err != nil {
//         return err
//     }

//     // ▸ loop นักศึกษาทุกคนเพื่อสร้าง profile + assign advisor_profile_id
//     for _, sutID := range studentSutIDs {

//         // หา user นักศึกษา
//         var user entity.User
//         if err := db.Where("sut_id = ?", sutID).First(&user).Error; err != nil {
//             log.Printf("⚠ หา user ไม่เจอ: %s (skip)", sutID)
//             continue
//         }

//         // Create StudentProfile
//         sp := entity.StudentProfile{
//             UserID:           user.ID,
//             YearOfStudy:      1,
//             AdvisorProfileID: &advisorProfile.ID, // ← ผูกอาจารย์ที่ปรึกษา
//         }

//         if err := db.FirstOrCreate(&sp, entity.StudentProfile{
//             UserID: user.ID,
//         }).Error; err != nil {
//             return err
//         }

//         // สร้าง Academic Record ให้ด้วย (optional)
//         record := entity.StudentAcademicRecord{
//             StudentProfileID: sp.ID,
//             AcademicYear:     "2568",
//             Semester:         1,
//             TermGPA:          0,
//             CumulativeGPA:    0,
//             AcademicStatus:   "ปกติ",
//         }

//         db.FirstOrCreate(&record, entity.StudentAcademicRecord{
//             StudentProfileID: sp.ID,
//             AcademicYear:     "2568",
//             Semester:         1,
//         })
//     }

//     log.Println("Seeded 10 students with advisor T6608019")
//     return nil
// }

func SeedStudentProfile(db *gorm.DB) error {

	// 1. รายชื่อนักศึกษาทั้งหมด
	studentSutIDs := []string{
		"B6608019", "B6608020", "B6608021", "B6608022", "B6608023", "B6608024",
		"B6608025", "B6608026", "B6608027", "B6608028", "B6608029",
	}

	// 2. หา Advisor คนที่ 1 (T6608019) และ Profile ของเขา
	var advisorUser1 entity.User
	db.Where("sut_id = ?", "T6608019").First(&advisorUser1)
	var advisorProfile1 entity.AdvisorProfile
	db.Where("user_id = ?", advisorUser1.ID).First(&advisorProfile1)

	// 3. หา Advisor คนที่ 2 (T9999999) และ Profile ของเขา
	var advisorUser2 entity.User
	db.Where("sut_id = ?", "T9999999").First(&advisorUser2)
	var advisorProfile2 entity.AdvisorProfile
	db.Where("user_id = ?", advisorUser2.ID).First(&advisorProfile2)

	// 4. Loop นักศึกษาเพื่อสร้าง Profile และแบ่งกลุ่มอาจารย์ที่ปรึกษา
	for _, sutID := range studentSutIDs {

		var user entity.User
		if err := db.Where("sut_id = ?", sutID).First(&user).Error; err != nil {
			log.Printf("⚠ หา user ไม่เจอ: %s (skip)", sutID)
			continue
		}

		// --- จุดที่แก้ไข: กำหนดเงื่อนไขการแบ่งกลุ่ม ---
		// ตัวอย่าง: ให้ B6608028 และ B6608029 ไปอยู่กับอาจารย์สมชาย (คนที่ 2)
		// ส่วนคนที่เหลือให้อยู่กับอาจารย์คนแรก (T6608019)
		selectedAdvisorProfileID := advisorProfile1.ID
		if sutID == "B6608028" || sutID == "B6608029" {
			selectedAdvisorProfileID = advisorProfile2.ID
		}

		sp := entity.StudentProfile{
			UserID:           user.ID,
			YearOfStudy:      1,
			AdvisorProfileID: &selectedAdvisorProfileID, // ← ผูกกับ ID ของอาจารย์ที่เลือก
		}

		// ใช้ Assign เพื่ออัปเดตข้อมูลหากมี Profile เดิมอยู่แล้ว (กรณีรัน Seed ซ้ำเพื่อเปลี่ยนกลุ่ม)
		if err := db.Where("user_id = ?", user.ID).
			Assign(entity.StudentProfile{AdvisorProfileID: &selectedAdvisorProfileID}).
			FirstOrCreate(&sp).Error; err != nil {
			return err
		}

		// สร้าง Academic Record (เหมือนเดิม)
		record := entity.StudentAcademicRecord{
			StudentProfileID: sp.ID,
			AcademicYear:     "2568",
			Semester:         1,
			TermGPA:          0,
			CumulativeGPA:    0,
			AcademicStatus:   "ปกติ",
		}

		db.FirstOrCreate(&record, entity.StudentAcademicRecord{
			StudentProfileID: sp.ID,
			AcademicYear:     "2568",
			Semester:         1,
		})
	}

	log.Println("Seeded students and divided between Advisor T6608019 and T9999999 ✅")
	return nil
}
