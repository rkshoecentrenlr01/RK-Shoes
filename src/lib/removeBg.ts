/**
 * Client-side background removal using @imgly/background-removal (WebAssembly).
 * Dynamically imported so 0 KB is loaded on the public storefront pages.
 * Returns a transparent PNG File ready for direct Cloudinary upload.
 */
export async function removeBackgroundToPng(
  file: File,
  onProgress?: (statusText: string) => void
): Promise<File> {
  onProgress?.("Loading cutout model...");
  const { removeBackground } = await import("@imgly/background-removal");

  onProgress?.("Removing background...");
  const blob = await removeBackground(file, {
    output: { format: "image/png", quality: 0.92 },
    progress: (key, current, total) => {
      if (total > 0 && key.includes("fetch")) {
        const pct = Math.min(100, Math.round((current / total) * 100));
        onProgress?.(`Loading AI model (${pct}%)...`);
      }
    },
  });

  const baseName = file.name.replace(/\.[^.]+$/, "") || "product";
  return new File([blob], `${baseName}-cutout.png`, { type: "image/png" });
}
