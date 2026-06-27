package controller

import (
	"backend/internal/app/dto"
	"backend/internal/service/appointment"
	"github.com/gin-gonic/gin"
	"net/http"
	"strconv"
)

type AppointmentController struct {
	svc appointment.Service
}

func NewAppointmentController(svc appointment.Service) *AppointmentController {
	return &AppointmentController{svc: svc}
}

func (ctrl *AppointmentController) GetAdvisors(c *gin.Context) {
	res, err := ctrl.svc.ListAdvisors()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (ctrl *AppointmentController) GetCategories(ctx *gin.Context) {
	categories, err := ctrl.svc.ListCategories()
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, categories)
}

func (ctrl *AppointmentController) GetTopics(ctx *gin.Context) {
	// รับ ID หมวดหมู่จาก Query Param เช่น /topics?category_id=1
	catIDStr := ctx.Query("category_id")
	catID, _ := strconv.ParseUint(catIDStr, 10, 32)

	topics, err := ctrl.svc.ListTopicsByCategory(uint(catID))
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, topics)
}

func (c *AppointmentController) GetAvailableSlots(ctx *gin.Context) {
	// ดึง ID ของอาจารย์จาก Path Parameter (:id)
	advisorIDStr := ctx.Param("id")

	// ดึงวันที่จาก Query Parameter เหมือนเดิม (?date=...)
	date := ctx.Query("date")

	if advisorIDStr == "" || date == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{
			"error": "กรุณาระบุวันที่ใน Query (เช่น /api/advisor/2/slots?date=2025-12-29)",
		})
		return
	}

	// แปลง advisorIDStr เป็นตัวเลข
	advisorID, err := strconv.Atoi(advisorIDStr)
	if err != nil || advisorID <= 0 {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "ID อาจารย์ไม่ถูกต้อง"})
		return
	}

	// เรียกใช้ Service ตามปกติ
	res, err := c.svc.GetAvailableSlots(uint(advisorID), date)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	ctx.JSON(http.StatusOK, res)
}

func (ctrl *AppointmentController) GetStudentProfile(c *gin.Context) {
	// ดึง user_id จาก Token (เหมือนเดิม)
	uid, _ := c.Get("user_id")

	// แปลงค่า uid ให้เป็น uint (ใช้ logic เดียวกับตอนสร้างนัดหมาย)
	var studentID uint
	if v, ok := uid.(float64); ok {
		studentID = uint(v)
	} else {
		studentID = uid.(uint)
	}

	// เรียก Service เพื่อดึงข้อมูล User + Prefix + Major
	student, err := ctrl.svc.GetStudentInfo(studentID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, student)
}

func (ctrl *AppointmentController) CreateAppointment(c *gin.Context) {
	var req dto.CreateAppointmentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง"})
		return
	}

	// 1. เปลี่ยนจาก "userID" เป็น "user_id" ให้ตรงกับ Middleware
	val, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "ไม่พบข้อมูลผู้ใช้ในระบบ (Unauthorized)"})
		return
	}

	// 2. ดึงค่าออกมาอย่างปลอดภัย (JWT มักเก็บตัวเลขเป็น float64)
	var studentID uint
	switch v := val.(type) {
	case float64:
		studentID = uint(v)
	case uint:
		studentID = v
	case int:
		studentID = uint(v)
	default:
		c.JSON(http.StatusInternalServerError, gin.H{"error": "รูปแบบ User ID ไม่ถูกต้อง"})
		return
	}

	// 3. ส่งไปให้ Service บันทึก
	res, err := ctrl.svc.CreateAppointment(studentID, req) // ต้องรับ 2 ตัวแปรแบบนี้
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, res)
}

func (ctrl *AppointmentController) GetMyAppointments(c *gin.Context) {
	uid, _ := c.Get("user_id")
	var studentID uint
	if v, ok := uid.(float64); ok { studentID = uint(v) } else { studentID = uid.(uint) }

	res, err := ctrl.svc.ListMyAppointments(studentID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, res)
}

func (ctrl *AppointmentController) CancelAppointment(c *gin.Context) {
    appIDStr := c.Param("id")
    appID, _ := strconv.ParseUint(appIDStr, 10, 32)
    
    uid, _ := c.Get("user_id")
    var studentID uint
    if v, ok := uid.(float64); ok { studentID = uint(v) } else { studentID = uid.(uint) }

    err := ctrl.svc.CancelAppointment(studentID, uint(appID))
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
    c.JSON(http.StatusOK, gin.H{"message": "ยกเลิกนัดหมายเรียบร้อยแล้ว"})
}

func (ctrl *AppointmentController) GetIncomingAppointments(c *gin.Context) {
    uid, _ := c.Get("user_id")
    var advisorID uint
    if v, ok := uid.(float64); ok { advisorID = uint(v) } else { advisorID = uid.(uint) }

    res, err := ctrl.svc.ListIncomingAppointments(advisorID)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }
    c.JSON(http.StatusOK, res)
}
func (ctrl *AppointmentController) ApproveAppointment(c *gin.Context) {
	// appID จาก param
	appIDStr := c.Param("id")
	appID64, err := strconv.ParseUint(appIDStr, 10, 32)
	if err != nil || appID64 == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "appointment id ไม่ถูกต้อง"})
		return
	}

	// advisorID จาก token
	uid, _ := c.Get("user_id")
	var advisorID uint
	if v, ok := uid.(float64); ok {
		advisorID = uint(v)
	} else {
		advisorID = uid.(uint)
	}

	// เรียก service
	if err := ctrl.svc.ApproveAppointment(advisorID, uint(appID64)); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "อนุมัติคำขอนัดหมายสำเร็จ"})
}


func (ctrl *AppointmentController) AdminCreateSlot(c *gin.Context) {
    var req dto.CreateTimeSlotRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง"})
        return
    }

    if err := ctrl.svc.AddStandardSlot(req); err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }
    c.JSON(http.StatusCreated, gin.H{"message": "เพิ่มช่วงเวลามาตรฐานสำเร็จ"})
}

func (ctrl *AppointmentController) AdminDeleteSlot(c *gin.Context) {
    idStr := c.Param("id")
    id, _ := strconv.Atoi(idStr)

    if err := ctrl.svc.RemoveStandardSlot(uint(id)); err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }
    c.JSON(http.StatusOK, gin.H{"message": "ลบช่วงเวลาสำเร็จ"})
}

func (ctrl *AppointmentController) GetMajors(ctx *gin.Context) {
    // เรียกใช้ service ของนัดหมายที่ไปดึงข้อมูลสาขามาเหมือนกับที่ admin ทำ
    majors, err := ctrl.svc.ListMajors() 
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch majors"})
        return
    }
    ctx.JSON(http.StatusOK, majors)
}
func (ctrl *AppointmentController) GetAppointmentById(c *gin.Context) {
	// param id
	appIDStr := c.Param("id")
	appID64, err := strconv.ParseUint(appIDStr, 10, 32)
	if err != nil || appID64 == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "appointment id ไม่ถูกต้อง"})
		return
	}

	// user id from token
	uid, _ := c.Get("user_id")
	var userID uint
	if v, ok := uid.(float64); ok {
		userID = uint(v)
	} else {
		userID = uid.(uint)
	}

	// call service
	res, err := ctrl.svc.GetAppointmentById(userID, uint(appID64))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, res)
}
func (ctrl *AppointmentController) RequestRescheduleByAdvisor(c *gin.Context) {
	appID64, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil || appID64 == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "appointment id ไม่ถูกต้อง"})
		return
	}

	uid, _ := c.Get("user_id")
	var advisorID uint
	if v, ok := uid.(float64); ok { advisorID = uint(v) } else { advisorID = uid.(uint) }

	if err := ctrl.svc.RequestRescheduleByAdvisor(advisorID, uint(appID64)); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "ส่งคำขอให้นักศึกษาเสนอเวลาใหม่แล้ว"})
}

func (ctrl *AppointmentController) RescheduleByStudent(c *gin.Context) {
	appID64, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil || appID64 == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "appointment id ไม่ถูกต้อง"})
		return
	}

	uid, _ := c.Get("user_id")
	var studentID uint
	if v, ok := uid.(float64); ok { studentID = uint(v) } else { studentID = uid.(uint) }

	var req dto.RescheduleAppointmentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง"})
		return
	}

	if err := ctrl.svc.RescheduleByStudent(studentID, uint(appID64), req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "นักศึกษาเสนอเวลาใหม่สำเร็จ"})
}
func (ctrl *AppointmentController) CompleteAppointment(c *gin.Context) {
	// appID จาก param
	appIDStr := c.Param("id")
	appID64, err := strconv.ParseUint(appIDStr, 10, 32)
	if err != nil || appID64 == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "appointment id ไม่ถูกต้อง"})
		return
	}

	// advisorID จาก token
	uid, _ := c.Get("user_id")
	var advisorID uint
	if v, ok := uid.(float64); ok {
		advisorID = uint(v)
	} else {
		advisorID = uid.(uint)
	}

	// เรียก service
	if err := ctrl.svc.CompleteAppointment(advisorID, uint(appID64)); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "จบการนัดหมายสำเร็จ"})
}

func (ctrl *AppointmentController) AdminGetSlots(c *gin.Context) {
    // เรียกใช้ repo.GetAllStandardSlots() ที่คุณเขียนไว้แล้วใน repository
    res, err := ctrl.svc.ListAllStandardSlots() // สร้าง method นี้ใน service
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }
    c.JSON(http.StatusOK, res)
}

func (ctrl *AppointmentController) AdminGenerateSlots(c *gin.Context) {
    var req dto.AutoGenerateSlotsRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "ข้อมูลไม่ถูกต้อง"})
        return
    }

    if err := ctrl.svc.AutoGenerateSlots(req); err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"message": "สร้างช่วงเวลามาตรฐานใหม่เรียบร้อยแล้ว"})
}
