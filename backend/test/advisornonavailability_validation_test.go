package test

import (
	"backend/internal/app/entity"
	"testing"
	"time"

	. "github.com/onsi/gomega"
)

// Helper function: แปลง string เป็น pointer (เพราะใน struct เป็น *string)
func strPtr(s string) *string {
	return &s
}

func TestAdvisorNonAvailabilityValidation(t *testing.T) {
	RegisterTestingT(t)

	// Mock เวลา
	now := time.Now()
	validStart := now
	validEnd := now.Add(2 * time.Hour)

	// --- 1. กรณีข้อมูลถูกต้อง (Happy Path) ---
	t.Run("Case 1: Success - Valid Data (Lecture)", func(t *testing.T) {
		advisorNav := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term ให้สอดคล้องกับ Entity
			Day:               "Monday",
			Location:          "B1655",
			TypeAvailabillity: "lecture",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime:  validStart,
				EndTime:    validEnd,
				SubjectsID: strPtr("ENG23 101"), // มีรหัสวิชา
				Subjects:   strPtr("Calculus"),  // มีชื่อวิชา
			},
		}

		err := advisorNav.Validate()
		Expect(err).To(BeNil())
	})

	t.Run("Case 1.1: Success - Valid Data (Other)", func(t *testing.T) {
		advisorNav := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term
			Day:               "Tuesday",
			Location:          "Bangkok",
			TypeAvailabillity: "other",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime:   validStart,
				EndTime:     validEnd,
				Title:       strPtr("Meeting"),     // มีหัวข้อ
				Description: strPtr("Department"), // มีรายละเอียด
			},
		}

		err := advisorNav.Validate()
		Expect(err).To(BeNil())
	})

	// --- 2. เช็คสถานที่ (Location) ห้ามว่าง ---
	t.Run("Case 2: Location is required", func(t *testing.T) {
		advisorNav := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term
			Day:               "Monday",
			Location:          "", // ❌ ว่าง
			TypeAvailabillity: "other",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime: validStart,
				EndTime:   validEnd,
				Title:     strPtr("Test"),
			},
		}

		err := advisorNav.Validate()
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("กรุณาระบุห้อง/สถานที่"))
	})

	// --- 3. เช็ควัน (Day) ห้ามว่าง ---
	t.Run("Case 3: Day is required", func(t *testing.T) {
		advisorNav := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term
			Day:               "", // ❌ ว่าง
			Location:          "Room 101",
			TypeAvailabillity: "other",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime: validStart,
				EndTime:   validEnd,
				Title:     strPtr("Test"),
			},
		}

		err := advisorNav.Validate()
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("กรุณาระบุวัน"))
	})

	// --- 4. เช็คเวลา (Logic: เวลาจบ ต้องอยู่หลัง เวลาเริ่ม) ---
	t.Run("Case 4: EndTime is before StartTime", func(t *testing.T) {
		advisorNav := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term
			Day:               "Monday",
			Location:          "Room 101",
			TypeAvailabillity: "other",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime: validStart,
				EndTime:   validStart.Add(-1 * time.Hour), // ❌ จบก่อนเริ่ม
				Title:     strPtr("Test"),
			},
		}

		err := advisorNav.Validate()
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น"))
	})

	// --- 5. กรณีเป็น "การสอน" (lecture) ข้อมูลวิชาต้องครบ ---
	t.Run("Case 5: Type Lecture requires Subject info", func(t *testing.T) {
		// 5.1 ขาดรหัสวิชา
		advisorNav1 := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term
			Day:               "Monday",
			Location:          "B1655",
			TypeAvailabillity: "lecture",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime:  validStart,
				EndTime:    validEnd,
				SubjectsID: nil, // ❌ ขาด
				Subjects:   strPtr("Math"),
			},
		}
		err1 := advisorNav1.Validate()
		Expect(err1).ToNot(BeNil())
		Expect(err1.Error()).To(ContainSubstring("กรุณาระบุรหัสวิชา"))

		// 5.2 ขาดชื่อวิชา
		advisorNav2 := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term
			Day:               "Monday",
			Location:          "B1655",
			TypeAvailabillity: "lecture",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime:  validStart,
				EndTime:    validEnd,
				SubjectsID: strPtr("ENG101"),
				Subjects:   nil, // ❌ ขาด
			},
		}
		err2 := advisorNav2.Validate()
		Expect(err2).ToNot(BeNil())
		Expect(err2.Error()).To(ContainSubstring("กรุณาระบุชื่อวิชา"))
	})

	// --- 6. กรณีเป็น "ธุระ" (other) ข้อมูลธุระต้องครบ ---
	t.Run("Case 6: Type Other requires Title", func(t *testing.T) {
		// 6.1 ขาดหัวข้อ
		advisorNav := entity.AdvisorNonAvailability{
			Term:              1, // ✅ เพิ่ม Term
			Day:               "Monday",
			Location:          "Bangkok",
			TypeAvailabillity: "other",
			TimeNonAvailability: entity.TimeNonAvailability{
				StartTime: validStart,
				EndTime:   validEnd,
				Title:     nil, // ❌ ขาด
			},
		}

		err := advisorNav.Validate()
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("กรุณาระบุหัวข้อธุระ"))
	})
}