package test

import (
	"testing"

	"backend/internal/app/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)

func TestFAQValidation(t *testing.T) {
	RegisterTestingT(t)

	// ✅ test all correct
	t.Run("valid: all required fields", func(t *testing.T) {
		faq := entity.FAQ{
			Question: "ส่งงานช้าได้ไหม",
			Answer:   "สามารถส่งช้าได้ไม่เกิน 3 วัน",
			CreateBy: 1,
			TopicID:  1,
			Status:   entity.FAQDraft,
		}

		ok, err := govalidator.ValidateStruct(faq)
		Expect(ok).To(BeTrue())
		Expect(err).To(BeNil())
	})

	// ❌ test question required
	t.Run("invalid: question is required", func(t *testing.T) {
		faq := entity.FAQ{
			Question: "",
			Answer:   "คำตอบ",
			CreateBy: 1,
			TopicID:  1,
		}

		ok, err := govalidator.ValidateStruct(faq)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("question is required"))
	})

	// ❌ test answer required
	t.Run("invalid: answer is required", func(t *testing.T) {
		faq := entity.FAQ{
			Question: "คำถาม",
			Answer:   "",
			CreateBy: 1,
			TopicID:  1,
		}

		ok, err := govalidator.ValidateStruct(faq)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("answer is required"))
	})

	// ❌ test create_by required
	t.Run("invalid: create_by is required", func(t *testing.T) {
		faq := entity.FAQ{
			Question: "คำถาม",
			Answer:   "คำตอบ",
			CreateBy: 0,
			TopicID:  1,
		}

		ok, err := govalidator.ValidateStruct(faq)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("create_by is required"))
	})

	// ❌ test topic_id required
	t.Run("invalid: topic_id is required", func(t *testing.T) {
		faq := entity.FAQ{
			Question: "คำถาม",
			Answer:   "คำตอบ",
			CreateBy: 1,
			TopicID:  0,
		}

		ok, err := govalidator.ValidateStruct(faq)
		Expect(ok).To(BeFalse())
		Expect(err).ToNot(BeNil())
		Expect(err.Error()).To(ContainSubstring("topic_id is required"))
	})
}
