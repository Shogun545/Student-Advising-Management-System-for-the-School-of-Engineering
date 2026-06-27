package entity

import "gorm.io/gorm"

type Major struct {
	gorm.Model
	Major string `gorm:"not null;unique" json:"major" binding:"required"`
}