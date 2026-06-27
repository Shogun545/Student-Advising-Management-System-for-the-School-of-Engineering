package dto

type DepartmentResponse struct {
    ID   uint   `json:"id"`
    Name string `json:"name"`
}

type PrefixResponse struct {
	ID     uint   `json:"id"`
	Prefix string `json:"prefix"`
}