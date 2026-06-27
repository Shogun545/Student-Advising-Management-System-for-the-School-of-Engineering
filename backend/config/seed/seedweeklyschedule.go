package seed

// import (
// 	"backend/internal/app/entity"
// 	"gorm.io/gorm"
// 	"time"
// )

// func SeedWeeklyAdvisorSchedule(db *gorm.DB) {
//     var advisors []entity.User
//     db.Joins("JOIN roles ON roles.id = users.role_id").
//         Where("roles.role IN ?", []string{"advisor", "Advisor"}).
//         Find(&advisors)

//     if len(advisors) == 0 {
//         return
//     }

//     // 1. ✅ ปรับการหาค่า Monday ให้เป็นเวลา 00:00:00 ของวันนั้นจริงๆ
//     now := time.Now()
//     monday := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.Local).
//         AddDate(0, 0, -int(now.Weekday())+1)

//     schedules := []struct {
//         DayOffset int
//         Subject   string
//         SubID     string
//         StartH    int
//         EndH      int
//     }{
//         {0, "Calculus I", "MATH101", 9, 12}, 
//         {1, "Physics Lab", "PHYS102", 13, 16},
//         {2, "English Communication", "ENG103", 10, 12},
//     }

//     for _, advisor := range advisors {
//         for _, s := range schedules {
//             // 2. ✅ targetDate จะเป็นวันที่แบบ 00:00:00 เสมอ
//             targetDate := monday.AddDate(0, 0, s.DayOffset)

//             timeSlot := entity.TimeNonAvailability{
//                 Subjects:   s.Subject,
//                 SubjectsID: s.SubID,
//                 StartTime:  time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day(), s.StartH, 0, 0, 0, time.Local),
//                 EndTime:    time.Date(targetDate.Year(), targetDate.Month(), targetDate.Day(), s.EndH, 0, 0, 0, time.Local),
//             }

//             // ค้นหาช่วงเวลา ถ้ามีแล้วให้ดึง ID มา ถ้าไม่มีให้สร้าง
//             db.Where(entity.TimeNonAvailability{
//                 SubjectsID: s.SubID,
//                 StartTime:  timeSlot.StartTime,
//                 EndTime:    timeSlot.EndTime,
//             }).FirstOrCreate(&timeSlot)

//             advisorBusy := entity.AdvisorNonAvailability{
//                 AdvisorID:         advisor.ID,
//                 Description:       "ตารางสอนวิชา " + s.Subject,
//                 TypeAvailabillity: "Teaching",
//                 Day:               targetDate,
//                 IsRecurring:       true,
//                 TimeID:            timeSlot.ID,
//             }

//             // 3. ✅ เช็คด้วย AdvisorID, Day, และ TimeID พร้อมกัน 
//             // คราวนี้ไม่ว่าจะรันกี่รอบ ข้อมูลจะไม่งอกใหม่แน่นอน
//             db.Where(entity.AdvisorNonAvailability{
//                 AdvisorID: advisor.ID,
//                 Day:       targetDate,
//                 TimeID:    timeSlot.ID,
//             }).FirstOrCreate(&advisorBusy)
//         }
//     }
// }
