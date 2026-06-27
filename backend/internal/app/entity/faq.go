	package entity

	import (
		"gorm.io/gorm"
	)

	type FAQStatus string

	const (
		FAQDraft     FAQStatus = "Draft"
		FAQPublished FAQStatus = "Published"
		FAQHidden    FAQStatus = "Hidden"
	)

	type FAQ struct {
		gorm.Model

		Question string `json:"question" valid:"required~question is required" gorm:"type:varchar(255);not null"`
		Answer   string `json:"answer" valid:"required~answer is required" gorm:"type:text;not null"`

		Status FAQStatus `json:"status" gorm:"type:varchar(20);not null;default:'Draft'"`

		CreateBy uint `json:"create_by" valid:"required~create_by is required"`
		Teacher  *User `gorm:"foreignKey:CreateBy"`

		TopicID uint             `json:"topic_id" valid:"required~topic_id is required"`
		Topic   *AppointmentTopic `gorm:"foreignKey:TopicID"`

		ViewCount uint `json:"view_count" gorm:"default:0"`
		IsPinned  bool `json:"is_pinned" gorm:"default:false"`
	}
