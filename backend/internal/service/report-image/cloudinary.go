package reportimage

import (
	"context"
	"fmt"
	"log"
	"mime/multipart"
	"os"
	"path/filepath"
	"strings"

	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
)

func UploadToCloudinary(fileHeader *multipart.FileHeader) (string, string, error) {
	cloudName := os.Getenv("CLOUDINARY_CLOUD_NAME")
	apiKey := os.Getenv("CLOUDINARY_API_KEY")
	apiSecret := os.Getenv("CLOUDINARY_API_SECRET")

	// Debug: log credentials status
	log.Printf("☁️ Cloudinary Config - CloudName: %s, HasKey: %v, HasSecret: %v",
		cloudName, apiKey != "", apiSecret != "")

	if cloudName == "" || apiKey == "" || apiSecret == "" {
		log.Println("❌ Cloudinary credentials are missing!")
		return "", "", fmt.Errorf("cloudinary credentials not configured")
	}

	cld, err := cloudinary.NewFromParams(cloudName, apiKey, apiSecret)
	if err != nil {
		log.Printf("❌ Cloudinary init error: %v", err)
		return "", "", err
	}

	file, err := fileHeader.Open()
	if err != nil {
		log.Printf("❌ Failed to open file: %v", err)
		return "", "", err
	}
	defer file.Close()

	ctx := context.Background()

	log.Printf("📤 Uploading file: %s", fileHeader.Filename)

	// Determine resource type based on file extension
	// NOTE: Cloudinary sometimes ignores "raw" and stores as "image" anyway.
	// Using "auto" lets Cloudinary decide, which works better in practice.
	resourceType := "auto"
	ext := strings.ToLower(filepath.Ext(fileHeader.Filename))

	log.Printf("🔍 File Extension: [%s] -> Resource Type: [%s]", ext, resourceType)

	res, err := cld.Upload.Upload(ctx, file, uploader.UploadParams{
		Folder:       "advisorlog",
		ResourceType: resourceType,
	})
	if err != nil {
		log.Printf("❌ Cloudinary upload error: %v", err)
		return "", "", err
	}

	// Debug: log full response
	log.Printf("🔍 Cloudinary Response - SecureURL: [%s], URL: [%s], PublicID: [%s], Error: %v",
		res.SecureURL, res.URL, res.PublicID, res.Error)

	url := res.SecureURL
	if url == "" {
		url = res.URL // fallback to non-secure URL
	}

	// 🛠️ FIX: For non-image files (PDF, DOC, etc.), add fl_attachment flag
	// This forces the browser to download instead of trying to render.
	// Common issue: PDFs stored as "image" can't be rendered, but can be downloaded.
	nonImageExts := map[string]bool{
		".pdf": true, ".doc": true, ".docx": true,
		".xls": true, ".xlsx": true, ".ppt": true, ".pptx": true,
		".zip": true, ".rar": true, ".7z": true,
		".txt": true, ".csv": true,
	}
	if nonImageExts[ext] && url != "" {
		// Insert fl_attachment after /upload/
		// From: .../upload/v123/...
		// To:   .../upload/fl_attachment/v123/...
		url = strings.Replace(url, "/upload/", "/upload/fl_attachment/", 1)
		log.Printf("📎 Added fl_attachment for download: %s", url)
	}

	// If still empty, there might be an error in the response
	if url == "" && res.Error.Message != "" {
		log.Printf("❌ Cloudinary response error: %s", res.Error.Message)
		return "", "", fmt.Errorf("cloudinary error: %s", res.Error.Message)
	}

	log.Printf("✅ Upload success! URL: %s", url)
	return url, res.PublicID, nil
}

func DeleteFromCloudinary(publicID string) error {
	cld, err := cloudinary.NewFromParams(
		os.Getenv("CLOUDINARY_CLOUD_NAME"),
		os.Getenv("CLOUDINARY_API_KEY"),
		os.Getenv("CLOUDINARY_API_SECRET"),
	)
	if err != nil {
		return err
	}

	ctx := context.Background()

	_, err = cld.Upload.Destroy(ctx, uploader.DestroyParams{
		PublicID: publicID,
	})
	return err
}
