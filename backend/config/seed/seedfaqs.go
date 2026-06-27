package seed

import (
	"log"

	"backend/internal/app/entity"
	"gorm.io/gorm"
)

func SeedFAQ(db *gorm.DB) {
	faqs := []entity.FAQ{
		{
			Question: "ลงทะเบียนเรียนแล้วชนตารางต้องทำยังไง",
			Answer:   "ให้นักศึกษาติดต่ออาจารย์ประจำวิชา หรือยื่นคำร้องผ่านระบบทะเบียน",
			Status:   entity.FAQPublished,
			CreateBy: 2,
			TopicID:  1,
			ViewCount: 120,
			IsPinned: true,
		},
		{
			Question: "ยังคิดหัวข้อโปรเจกต์ไม่ออกควรเริ่มจากอะไร",
			Answer:   "เริ่มจากความสนใจส่วนตัวและปรึกษาอาจารย์ที่เชี่ยวชาญ",
			Status:   entity.FAQPublished,
			CreateBy: 2,
			TopicID:  2,
			ViewCount: 85,
			IsPinned: false,
		},
		{
			Question: "ควรเตรียมตัวอย่างไรก่อนออกฝึกงาน",
			Answer:   "แนะนำให้เตรียมเรซูเม่ ศึกษาบริษัท และฝึกทักษะที่เกี่ยวข้อง",
			Status:   entity.FAQPublished,
			CreateBy: 2,
			TopicID:  8,
			ViewCount: 64,
			IsPinned: false,
		},
		{
			Question: "รู้สึกเครียดจากการเรียนควรทำอย่างไร",
			Answer:   "แนะนำให้เข้าพบอาจารย์ที่ปรึกษาหรือศูนย์ให้คำปรึกษานักศึกษา",
			Status:   entity.FAQPublished,
			CreateBy: 2,
			TopicID:  10,
			ViewCount: 92,
			IsPinned: false,
		},
	}

	for _, faq := range faqs {
		if err := db.FirstOrCreate(
			&faq,
			&entity.FAQ{Question: faq.Question},
		).Error; err != nil {

			log.Fatalf("failed to seed faq %s: %v", faq.Question, err)
		}
	}
}
