export async function uploadToCloudinary(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", "profile_image");
  const isPDF = file.type === "application/pdf" || file.name.endsWith(".pdf");
  formData.append("resource_type", isPDF ? "raw" : "auto"); 

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/de6bzhgjg/${isPDF ? "raw" : "auto"}/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json();
  return data.secure_url;
}