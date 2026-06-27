package test

import (
	"testing"

	"backend/internal/app/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)

func TestReportFeedbackValidation(t *testing.T) {
	RegisterTestingT(t)

	// ✅ Positive 1 case
	t.Run("UT-01: valid report feedback", func(t *testing.T) {
		feedback := entity.ReportFeedback{
			ProgressReportsID: 1,
			Body:              "เนื้อหาต้องปรับปรุงส่วนที่ 2 เพิ่มเติม",
		}

		ok, err := govalidator.ValidateStruct(feedback)
		Expect(ok).To(BeTrue())
		Expect(err).To(BeNil())
	})

	// ❌ Negative 2 cases
	t.Run("UT-02: ProgressReportsID is required", func(t *testing.T) {
		feedback := entity.ReportFeedback{
			ProgressReportsID: 0, // ❌ Zero value
			Body:              "Feedback detail",
		}

		ok, err := govalidator.ValidateStruct(feedback)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("ProgressReportsID is required"))
	})

	t.Run("UT-03: Body is required", func(t *testing.T) {
		feedback := entity.ReportFeedback{
			ProgressReportsID: 1,
			Body:              "", // ❌ Empty
		}

		ok, err := govalidator.ValidateStruct(feedback)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("Body is required"))
	})
}
