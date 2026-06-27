package test

import (
	"testing"
	"time"

	"backend/internal/app/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)

func TestProgressReportValidation(t *testing.T) {
	RegisterTestingT(t)

	// Mock ค่าสำหรับ Pointer field
	actionID := uint(1)

	// ✅ Positive 1 case
	t.Run("UT-01: valid progress report", func(t *testing.T) {
		report := entity.ProgressReport{
			Body:          "รายงานความคืบหน้างานส่วนที่ 1",
			Status:        "Pending",
			AdvisorLogsID: 10,
			ActionItemID:  &actionID,
			SubmittedAt:   time.Now(),
			FileName:      "report.pdf",
		}

		ok, err := govalidator.ValidateStruct(report)
		Expect(ok).To(BeTrue())
		Expect(err).To(BeNil())
	})

	// ❌ Negative 3 cases
	t.Run("UT-02: Body is required", func(t *testing.T) {
		report := entity.ProgressReport{
			Body:          "", // ❌ Empty
			Status:        "Pending",
			AdvisorLogsID: 10,
			ActionItemID:  &actionID,
		}

		ok, err := govalidator.ValidateStruct(report)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("Body is required"))
	})

	t.Run("UT-03: Status is required", func(t *testing.T) {
		report := entity.ProgressReport{
			Body:          "Details...",
			Status:        "", // ❌ Empty
			AdvisorLogsID: 10,
			ActionItemID:  &actionID,
		}

		ok, err := govalidator.ValidateStruct(report)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("Status is required"))
	})

	t.Run("UT-04: AdvisorLogsID is required", func(t *testing.T) {
		report := entity.ProgressReport{
			Body:          "Details...",
			Status:        "Pending",
			AdvisorLogsID: 0, // ❌ Zero value (treated as empty for required)
			ActionItemID:  &actionID,
		}

		ok, err := govalidator.ValidateStruct(report)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("AdvisorLogsID is required"))
	})
}
