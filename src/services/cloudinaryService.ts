const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export function validateImageFile(
  fileSizeBytes: number,
  mimeType: string
): string | null {
  if (fileSizeBytes > MAX_FILE_SIZE_BYTES) {
    return "A imagem excede o limite de 5MB.";
  }
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    return "Formato de imagem não suportado. Use JPEG, PNG ou WEBP.";
  }
  return null;
}

export async function uploadImageToCloudinary(
  fileUri: string,
  mimeType: string,
  userId: string
): Promise<string> {
  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  const extension = mimeType.split("/")[1] ?? "jpg";

  const formData = new FormData();
  formData.append("file", {
    uri: fileUri,
    type: mimeType,
    name: `cover_${Date.now()}.${extension}`,
  } as unknown as Blob);
  formData.append("upload_preset", uploadPreset);
  formData.append("tags", `user_${userId}`);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
      headers: { "Content-Type": "multipart/form-data" },
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Erro no upload ao Cloudinary: ${errorBody}`);
  }

  const data = (await response.json()) as { secure_url?: string };

  if (!data.secure_url || !data.secure_url.startsWith("https://")) {
    throw new Error("Resposta inválida do Cloudinary: URL insegura ou ausente.");
  }

  return data.secure_url;
}