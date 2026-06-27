package entity

import "gorm.io/gorm"

type Role struct {
	gorm.Model
	Role string `gorm:"not null;unique" json:"role" binding:"required"`
}