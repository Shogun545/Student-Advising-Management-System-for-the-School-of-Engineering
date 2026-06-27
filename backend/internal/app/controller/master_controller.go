package controller

import (
    "net/http"
    "github.com/gin-gonic/gin"
	"backend/internal/service/master"
)

type MasterController struct {
    masterService *master.MasterService 
}

func NewMasterController(masterService *master.MasterService) *MasterController {
    return &MasterController{
        masterService: masterService,
    }
}

func (c *MasterController) GetPrefixes(ctx *gin.Context) {
    prefixes, err := c.masterService.GetAllPrefixes()
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{
			"error": "cannot load prefixes",
		})
        return
    }

    ctx.JSON(http.StatusOK, prefixes)
}

func (c *MasterController) GetMajors(ctx *gin.Context) {
    majors, err := c.masterService.GetAllMajors()
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": "cannot load majors"})
        return
    }
    ctx.JSON(http.StatusOK, majors)
}

func (c *MasterController) GetDepartments(ctx *gin.Context) {
    departments, err := c.masterService.GetAllDepartments()
    if err != nil {
        ctx.JSON(http.StatusInternalServerError, gin.H{"error": "cannot load departments"})
        return
    }
    ctx.JSON(http.StatusOK, departments)
}