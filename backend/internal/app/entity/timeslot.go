package entity

import "gorm.io/gorm"

type TimeSlot struct {
	gorm.Model
	StartTime string `gorm:"type:varchar(5)"` // "09:00", "09:30"
	EndTime   string `gorm:"type:varchar(5)"` // "09:30", "10:00"
	// เก็บเป็นนาทีนับจาก 00:00 เพื่อให้คำนวณง่าย
	StartMinute int `gorm:"not null"` // 540, 570
	EndMinute   int `gorm:"not null"`   // 570, 600
}