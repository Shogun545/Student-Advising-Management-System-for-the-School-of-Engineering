package seed

import (
	"backend/internal/app/entity"
	"gorm.io/gorm"
	"log"
)

func SeedAppointmentTopics(db *gorm.DB) {
	// 1. ดึงหมวดหมู่จาก Database มาเตรียมไว้ (ต้องตรงกับที่ Seed ไว้ใน Categories)
	var catAcademic, catIntern, catCareer, catHealth, catAdmin, catScholarship entity.AppointmentCategory

	db.Where("category = ?", "วิชาการและการเรียน (Academic)").First(&catAcademic)
	db.Where("category = ?", "ฝึกงานและสหกิจศึกษา (Internship/Co-op)").First(&catIntern)
	db.Where("category = ?", "การพัฒนาตนเองและอาชีพ (Career Development)").First(&catCareer)
	db.Where("category = ?", "สุขภาพจิตและคำปรึกษาทั่วไป (General Counseling)").First(&catHealth)
	db.Where("category = ?", "ธุรการและเอกสาร (Administrative)").First(&catAdmin)
	db.Where("category = ?", "ทุนการศึกษาและงบประมาณ (Scholarships & Financial Aid)").First(&catScholarship)

	// 2. รายการหัวข้อที่ต้องการ Seed พร้อมรายละเอียดแบบยาว
	topics := []entity.AppointmentTopic{
        // --- 1. หมวดวิชาการ (Academic) ---
        {
            Topic:       "ปรึกษาโครงงานวิจัย/โปรเจกต์จบ (Senior Project)",
            CategoryID:  catAcademic.ID,
            Description: "หารือเกี่ยวกับขอบเขตของโครงงาน การเลือกเทคโนโลยี และแนวทางการแก้ไขปัญหาเชิงเทคนิค",
            IsActive:    true,
        },
        {
            Topic:       "วางแผนการเรียนและลงทะเบียนวิชาเลือก",
            CategoryID:  catAcademic.ID,
            Description: "ขอคำแนะนำเกี่ยวกับการเลือกวิชาเลือกเสรี วิชาโท หรือลำดับการลงทะเบียนเพื่อให้จบตามหลักสูตร",
            IsActive:    true,
        },
        {
            Topic:       "เทคนิคการเรียนและการเตรียมตัวสอบ",
            CategoryID:  catAcademic.ID,
            Description: "ปรึกษาเรื่องการจัดตารางอ่านหนังสือ เทคนิคการจด Short note และการเตรียมตัวสอบวิชาที่ยากเป็นพิเศษ",
            IsActive:    true,
        },
        {
            Topic:       "การขอย้ายสาขาวิชาหรือโอนหน่วยกิต",
            CategoryID:  catAcademic.ID,
            Description: "ปรึกษาขั้นตอนการขอย้ายภาควิชา/คณะ และการเทียบโอนรายวิชาจากสถาบันเดิมหรือรายวิชาที่เคยเรียนมา",
            IsActive:    true,
        },

        // --- 2. หมวดฝึกงาน (Internship/Co-op) ---
        {
            Topic:       "เตรียมความพร้อมก่อนออกฝึกงานหรือสหกิจศึกษา",
            CategoryID:  catIntern.ID,
            Description: "แนะนำการจัดทำ Resume/Portfolio และการเตรียมตัวสัมภาษณ์งานกับสถานประกอบการ",
            IsActive:    true,
        },
        {
            Topic:       "การเลือกสถานที่ฝึกงานที่ตรงกับสายงาน",
            CategoryID:  catIntern.ID,
            Description: "ปรึกษาเรื่องการเลือกบริษัท วัฒนธรรมองค์กร และลักษณะงานที่ช่วยส่งเสริมประสบการณ์ในอนาคต",
            IsActive:    true,
        },
        {
            Topic:       "แจ้งปัญหาที่พบระหว่างฝึกงาน",
            CategoryID:  catIntern.ID,
            Description: "สำหรับนักศึกษาที่กำลังฝึกงานแล้วพบปัญหา เช่น ลักษณะงานไม่ตรงตามตกลง หรือมีปัญหากับพี่เลี้ยง",
            IsActive:    true,
        },

        // --- 3. หมวดพัฒนาอาชีพ (Career Development) ---
        {
            Topic:       "แนะแนวทางการประกอบอาชีพและทักษะที่ตลาดต้องการ",
            CategoryID:  catCareer.ID,
            Description: "พูดคุยเกี่ยวกับเทรนด์ตลาดแรงงาน ทักษะที่สำคัญ และการแนะนำแนวทางการศึกษาต่อ",
            IsActive:    true,
        },
        {
            Topic:       "Workshop จำลองการสัมภาษณ์งาน (Mock Interview)",
            CategoryID:  catCareer.ID,
            Description: "ฝึกซ้อมการตอบคำถามสัมภาษณ์งาน การแก้ปัญหาเฉพาะหน้า และบุคลิกภาพในการสื่อสาร",
            IsActive:    true,
        },
        {
            Topic:       "เส้นทางสู่การทำงานในต่างประเทศ",
            CategoryID:  catCareer.ID,
            Description: "ปรึกษาเรื่องการเตรียมตัวสอบภาษา (IELTS/TOEIC) และการหางานในบริษัทข้ามชาติ",
            IsActive:    true,
        },

        // --- 4. หมวดสุขภาพจิต (General Counseling) ---
        {
            Topic:       "ปรึกษาความเครียดและการปรับตัวในมหาวิทยาลัย",
            CategoryID:  catHealth.ID,
            Description: "พื้นที่ปลอดภัยสำหรับนักศึกษาที่ต้องการคนรับฟังเพื่อหาแนวทางการปรับสมดุลชีวิตและการเรียน",
            IsActive:    true,
        },
        {
            Topic:       "ปัญหาความสัมพันธ์และครอบครัว",
            CategoryID:  catHealth.ID,
            Description: "การรับฟังปัญหาที่ส่งผลกระทบต่อจิตใจ ทั้งเรื่องเพื่อน คนรัก หรือคนในครอบครัว",
            IsActive:    true,
        },
        {
            Topic:       "ภาวะหมดไฟในการเรียน (Burnout Syndrome)",
            CategoryID:  catHealth.ID,
            Description: "พูดคุยเพื่อหาแรงบันดาลใจใหม่ๆ และวิธีจัดการกับความรู้สึกเบื่อหน่ายหรือท้อแท้",
            IsActive:    true,
        },

        // --- 5. หมวดธุรการ (Administrative) ---
        {
            Topic:       "การขอเอกสารรับรองและการลาพักการเรียน",
            CategoryID:  catAdmin.ID,
            Description: "ให้คำปรึกษาเกี่ยวกับขั้นตอนการขอเอกสารสำคัญ หรือการดำเนินการด้านระเบียบต่างๆ",
            IsActive:    true,
        },
        {
            Topic:       "การผ่อนผันการเกณฑ์ทหาร",
            CategoryID:  catAdmin.ID,
            Description: "ขั้นตอนการดำเนินการยื่นเรื่องผ่อนผันการเกณฑ์ทหารสำหรับนักศึกษาชาย",
            IsActive:    true,
        },

        // --- 6. หมวดทุนการศึกษา (Scholarships & Financial Aid) ---
        {
            Topic:       "ปรึกษาแหล่งทุนการศึกษาภายในและภายนอก",
            CategoryID:  catScholarship.ID,
            Description: "แนะนำทุนเรียนดี ทุนขาดแคลนทุนทรัพย์ และทุนจากภาคเอกชนต่างๆ",
            IsActive:    true,
        },
        {
            Topic:       "การกู้ยืมเงินเพื่อการศึกษา (กยศ./กรอ.)",
            CategoryID:  catScholarship.ID,
            Description: "ขั้นตอนการสมัครกู้ยืม การทำสัญญารายปี และคุณสมบัติของผู้มีสิทธิ์กู้ยืม",
            IsActive:    true,
        },
        {
            Topic:       "ทุนแลกเปลี่ยนและศึกษาต่อต่างประเทศ",
            CategoryID:  catScholarship.ID,
            Description: "แนะนำทุนสนับสนุนการเดินทางไปแลกเปลี่ยนระยะสั้นในต่างประเทศ",
            IsActive:    true,
        },
    }

	// 3. ทำการบันทึกลง Database
	for i := range topics {
		// ใช้ FirstOrCreate โดยเช็คจากชื่อหัวข้อ (Topic) เพื่อไม่ให้ข้อมูลซ้ำ
		if err := db.Where("topic = ?", topics[i].Topic).
			FirstOrCreate(&topics[i]).Error; err != nil {
			log.Printf("Error seeding topic %s: %v", topics[i].Topic, err)
		}
	}

	
	
	log.Println("Seed Appointment Topics with detailed descriptions Completed! ✅")
}
