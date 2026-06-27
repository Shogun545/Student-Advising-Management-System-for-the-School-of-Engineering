package entity

import "gorm.io/gorm"

type Department struct {
	gorm.Model
	Department string `gorm:"not null;unique" json:"department" binding:"required"`
}
