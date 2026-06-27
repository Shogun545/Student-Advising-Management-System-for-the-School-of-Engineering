package entity

import "gorm.io/gorm"

type Prefix struct {
	gorm.Model
	Prefix string `gorm:"not null;unique" json:"prefix" binding:"required"`
}