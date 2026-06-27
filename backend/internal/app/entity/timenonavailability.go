package entity

import (
    "time"
    "gorm.io/gorm"
)

type TimeNonAvailability struct {
    gorm.Model

    // ⚠️ ต้องเติม * หน้า string ทุกตัวที่อยากให้เก็บ NULL ได้
    SubjectsID *string   `json:"subjects_id"` 
    Subjects   *string   `json:"subjects"`    

    Title      *string   `json:"title"`       
    Description *string  `json:"description"` 

    StartTime  time.Time `json:"start_time"`
    EndTime    time.Time `json:"end_time"`
}