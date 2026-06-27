package entity

import (
	"gorm.io/gorm"
)

type ReportImage struct {
	gorm.Model

	FileURL string `json:"file_url" gorm:"type:varchar(255);not null" valid:"required~file url is required"`

	FileType string `json:"file_type" gorm:"type:varchar(50);not null" valid:"required~file type is required, in(image/jpeg|image/png|image/gif|image/webp)~only image files are allowed"`

	ReportID uint `json:"report_id" valid:"required~report id is required"`

	Report *Report `gorm:"constraint:OnUpdate:CASCADE,OnDelete:CASCADE;"`

	PublicID  string `json:"public_id" gorm:"type:varchar(255);not null"`
}
