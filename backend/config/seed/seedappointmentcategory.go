package seed

import (
    "backend/internal/app/entity"
    "gorm.io/gorm"
    "log"
)

func SeedAppointmentCategories(db *gorm.DB) {
    categories := []entity.AppointmentCategory{
        {Category: "วิชาการและการเรียน (Academic)"},
        {Category: "ฝึกงานและสหกิจศึกษา (Internship/Co-op)"},
        {Category: "การพัฒนาตนเองและอาชีพ (Career Development)"},
        {Category: "สุขภาพจิตและคำปรึกษาทั่วไป (General Counseling)"},
        {Category: "ธุรการและเอกสาร (Administrative)"},
        {Category: "ทุนการศึกษาและงบประมาณ (Scholarships & Financial Aid)"},
    }

    for i := range categories {
        if err := db.Where("category = ?", categories[i].Category).
            FirstOrCreate(&categories[i]).Error; err != nil {
            log.Printf("Error seeding category %s: %v", categories[i].Category, err)
        }
    }
    log.Println("Seed Appointment Categories Completed! ✅")
}