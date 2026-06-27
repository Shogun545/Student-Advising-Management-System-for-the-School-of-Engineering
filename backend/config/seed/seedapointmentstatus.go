package seed

import (
	"log"
    "gorm.io/gorm"
    "backend/internal/app/entity"
)

func SeedAppointmentStatus(db *gorm.DB) {
	statuses := []entity.AppointmentStatus{ //สร้างสไลด์เพื่อเก็บข้อมูล
		{
			Model:        gorm.Model{ID: 1},
			StatusCode:   "PENDING",
			StatusName:   "รอพิจารณา",
			IsTerminal:   false,
			DisplayOrder: 1,
		},
		{
			Model:        gorm.Model{ID: 2},
			StatusCode:   "APPROVED",
			StatusName:   "อนุมัติแล้ว",
			IsTerminal:   true,
			DisplayOrder: 2,
		},
		{
			Model:        gorm.Model{ID: 3},
			StatusCode:   "RESCHEDULE",
			StatusName:   "เสนอเวลาใหม่",
			IsTerminal:   false,
			DisplayOrder: 3,
		},
		{
			Model:        gorm.Model{ID: 4},
			StatusCode:   "CANCELED",
			StatusName:   "ยกเลิกแล้ว",   // หรือ "ยกเลิกโดยนักศึกษา"
			IsTerminal:   true,         // ถือเป็นสถานะสิ้นสุด
			DisplayOrder: 4,
		},
		{
			Model:        gorm.Model{ID: 5},
			StatusCode:   "COMPLETED",
			StatusName:   "เสร็จสิ้น",
			IsTerminal:   true,
			DisplayOrder: 5,
		},
	}

	for _, status := range statuses { //วนลูปเพื่อเพิ่มข้อมูลแต่ละสถานะ

		cond := entity.AppointmentStatus{Model: gorm.Model{ID: status.ID}}//ถ้ามี row ที่ ID นี้อยู่แล้วจะไม่สร้างใหม่

		if err := db.FirstOrCreate(&status, cond).Error; err != nil {
			log.Printf("Failed to seed AppointmentStatus %s: %v", status.StatusCode, err)
		} else {
			log.Printf("Seeded AppointmentStatus: %s", status.StatusCode)
		}
	}
}
