package entity

import (
	"gorm.io/gorm"
)

type ReportTopic struct {
	gorm.Model

	ReportTopicName string `json:"reporttopic_name" gorm:"type:varchar(100);not null" valid:"required~report topic name is required"`
	Description     string `json:"description" gorm:"type:text"`
}

