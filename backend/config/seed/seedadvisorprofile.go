package seed

import (
    "backend/internal/app/entity"
    "gorm.io/gorm"
    "log"
)

// func SeedAdvisorProfile(db *gorm.DB) error {

//     // 1) เลือก advisor จาก sut_id (ต้องตรงกับ user ที่ login ได้)
//     var user entity.User
//     if err := db.Where("sut_id = ?", "T6608019").First(&user).Error; err != nil {
//         return err
//     }

//     // 2) เตรียมข้อมูล AdvisorProfile
//     profile := entity.AdvisorProfile{
//         UserID:        user.ID,
//         Specialties:   "ที่ปรึกษาด้านวิศวกรรมคอมพิวเตอร์", // ความเชี่ยวชาญ
//         IsActive:      true,                                   //เปิดให้ปรึกษา
//         OfficeRoom:    "B-201",                                //ห้องทำงาน
//     }
    

//     // 3) บันทึกแบบกัน duplicate
//     if err := db.FirstOrCreate(&profile, entity.AdvisorProfile{
//         UserID: user.ID,
//     }).Error; err != nil {
//         return err
//     }

//     return nil
// }

func SeedAdvisorProfile(db *gorm.DB) error {
    // 1) กำหนดรายชื่ออาจารย์และข้อมูลห้องทำงานที่ต้องการ Seed
    advisorsData := []struct {
        SutID      string
        Specialty  string
        OfficeRoom string
    }{
        {
            SutID:      "T6608019", 
            Specialty:  "ที่ปรึกษาด้านวิศวกรรมคอมพิวเตอร์", 
            OfficeRoom: "B-201",
        },
        {
            SutID:      "T9999999", 
            Specialty:  "ปัญญาประดิษฐ์ (AI) และหุ่นยนต์", 
            OfficeRoom: "C-305",
        },
        {
            SutID:      "T8888888", 
            Specialty:  "วิศวกรรมไฟฟ้าแรงสูง", 
            OfficeRoom: "E-102",
        },
        {
            SutID:      "T7777777", 
            Specialty:  "วิศวกรรมอุตสาหการและการจัดการ", 
            OfficeRoom: "F-404",
        },
    }

    // 2) Loop เพื่อสร้าง Profile ให้ครบทุกคน
    for _, data := range advisorsData {
        var user entity.User
        // หา User จาก SutID ก่อนเพื่อเอา ID มาผูก
        if err := db.Where("sut_id = ?", data.SutID).First(&user).Error; err != nil {
            log.Printf("⚠ ไม่พบอาจารย์รหัส %s: %v", data.SutID, err)
            continue
        }

        profile := entity.AdvisorProfile{
            UserID:      user.ID,
            Specialties: data.Specialty,
            IsActive:    true,
            OfficeRoom:  data.OfficeRoom,
        }

        // 3) บันทึกแบบกัน duplicate โดยเช็คจาก UserID
        // ใช้ Assign เพื่ออัปเดตข้อมูลห้องทำงานหากมีการแก้ไขในโค้ด Seed
        if err := db.Where("user_id = ?", user.ID).
            Assign(entity.AdvisorProfile{
                Specialties: data.Specialty,
                OfficeRoom:  data.OfficeRoom,
            }).
            FirstOrCreate(&profile).Error; err != nil {
            return err
        }
    }

    log.Println("Seed Advisor Profiles (T6608019 & T9999999) เรียบร้อยแล้ว ✅")
    return nil
}