package seed

import (
	"backend/internal/app/entity"
	"gorm.io/gorm"
	"fmt"
)


func SeedTimeSlots(db *gorm.DB) {
	// สร้าง Slot ทุกๆ 30 นาที ตั้งแต่ 09:00 - 16:00
	for h := 9; h < 16; h++ {
		// ช่วง :00 ถึง :30
		s1 := entity.TimeSlot{
			StartTime: fmt.Sprintf("%02d:00", h), EndTime: fmt.Sprintf("%02d:30", h),
			StartMinute: h * 60, EndMinute: h*60 + 30,
		}
		db.Where(entity.TimeSlot{StartTime: s1.StartTime}).FirstOrCreate(&s1)

		// ช่วง :30 ถึง :00 ของชั่วโมงถัดไป
		s2 := entity.TimeSlot{
			StartTime: fmt.Sprintf("%02d:30", h), EndTime: fmt.Sprintf("%02d:00", h+1),
			StartMinute: h*60 + 30, EndMinute: (h + 1) * 60,
		}
		db.Where(entity.TimeSlot{StartTime: s2.StartTime}).FirstOrCreate(&s2)
	}
}