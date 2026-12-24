export interface CloudinarySignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

/**
 * Injects standard mobile-optimized transformations (w_800, f_auto, q_auto)
 * into a Cloudinary secure_url so every image transforms once and caches.
 */
export function optimizeCloudinaryUrl(url: string): string {
  if (!url.includes("/upload/")) return url;
  return url.replace("/upload/", "/upload/w_800,f_auto,q_auto/");
}

/**
 * Uploads an image File directly from the browser to Cloudinary using
 * a short-lived signature from /api/upload/sign (bypasses Vercel 4.5 MB limit).
 */
export async function uploadImageWithPublicId(
  file: File,
  folderType: "products" | "banners" = "products"
): Promise<{ url: string; publicId: string }> {
  const signRes = await fetch("/api/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder: folderType }),
  });
  if (!signRes.ok) {
    const err = await signRes.json().catch(() => ({}));
    throw new Error(err.error || "Failed to get Cloudinary upload signature");
  }

  const { cloudName, apiKey, timestamp, folder, signature } =
    (await signRes.json()) as CloudinarySignatureResponse;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("signature", signature);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!uploadRes.ok) {
    const err = await uploadRes.json().catch(() => ({}));
    throw new Error(err.error?.message || "Cloudinary image upload failed");
  }

  const data = (await uploadRes.json()) as {
    secure_url: string;
    public_id: string;
  };
  return {
    url: optimizeCloudinaryUrl(data.secure_url),
    publicId: data.public_id,
  };
}

export async function uploadImageToCloudinary(file: File): Promise<string> {
  const { url } = await uploadImageWithPublicId(file);
  return url;
}
