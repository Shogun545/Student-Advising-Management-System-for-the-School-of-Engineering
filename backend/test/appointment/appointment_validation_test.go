package entity_test

import (
	"backend/internal/app/entity"
	"testing"
	"time"

	. "github.com/onsi/gomega"
)

func TestAppointmentValidation(t *testing.T) {
	g := NewGomegaWithT(t)

	now := time.Now()
	// Positive Case 
    t.Run("Positive Case: Valid Appointment Data", func(t *testing.T) {
        appointment := &entity.Appointment{
            Description:     "ปรึกษาเรื่องโครงงานวิศวกรรม",
            AdvisorUserID:   1, 
            StudentUserID:   1,
            TopicID:         1,
            CategoryID:      1, 
            AppointmentDate: now, 
            StartTime:       now,
            EndTime:         now.Add(30 * time.Minute),
        }

        err := entity.ValidateAppointment(appointment)
        g.Expect(err).To(BeNil())
    })
	// Negative Case: ไม่เลือกอาจารย์ 
    t.Run("Negative Case: Missing Advisor", func(t *testing.T) {
        appointment := &entity.Appointment{
            Description:     "Test Description",
            AdvisorUserID:   0, 
            StudentUserID:   1,
            TopicID:         1,
            CategoryID:      1,
            AppointmentDate: now,
            StartTime:       now,
            EndTime:         now.Add(30 * time.Minute),
        }

        err := entity.ValidateAppointment(appointment)
        g.Expect(err).ToNot(BeNil())
        g.Expect(err.Error()).To(Equal("Advisor is required"))
    })
	// Negative Case: ไม่ระบุนหัวข้อ
    t.Run("Negative Case: CategoryID is Empty", func(t *testing.T) {
        appointment := &entity.Appointment{
            Description:     "Test Description", 
            AdvisorUserID:   1,
            StudentUserID:   1,
            TopicID:         1,
            CategoryID:      0,
            AppointmentDate: now,
            StartTime:       now,
            EndTime:         now.Add(30 * time.Minute),
        }

        err := entity.ValidateAppointment(appointment)
        g.Expect(err).ToNot(BeNil())
        g.Expect(err.Error()).To(Equal("Category is required"))
    })
	// Negative Case: ไม่เลือกเวลาเริ่มต้น
    t.Run("Negative Case: Start Time is Missing", func(t *testing.T) {
        appointment := &entity.Appointment{
            Description:     "Consulting",
            AdvisorUserID:   1,
            StudentUserID:   1,
            TopicID:         1,
            CategoryID:      1,
            AppointmentDate: now,
            StartTime:       time.Time{}, 
            EndTime:         now.Add(30 * time.Minute),
        }

        err := entity.ValidateAppointment(appointment)
        g.Expect(err).ToNot(BeNil())
        g.Expect(err.Error()).To(Equal("Start time is required"))
    })
}
