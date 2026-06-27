// backend/internal/app/dto/reschedule.go
package dto

type RescheduleAppointmentRequest struct {
	NewDate      string `json:"new_date"`        // YYYY-MM-DD
	NewStartTime string `json:"new_start_time"`  // HH:mm
	NewEndTime   string `json:"new_end_time"`    // HH:mm
	Reason       string `json:"reason,omitempty"`
}
