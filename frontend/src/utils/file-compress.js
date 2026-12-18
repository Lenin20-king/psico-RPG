/**
 * Comprime imágenes en el navegador antes de subirlas para ocupar el mínimo espacio posible.
 * Fotos de iPhone (3-6 MB) se reducen a ~80-160 KB (WebP/JPEG, máx 1280px).
 */
const compressFileIfImage = async (file, { maxDim = 1280, quality = 0.72 } = {}) => {
  if (!file || !file.type || !file.type.startsWith("image/")) return file;
  if (file.type === "image/gif" || file.size < 90 * 1024) return file;

  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const outType = "image/webp";
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, outType, quality));
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.webp`, { type: outType, lastModified: Date.now() });
  } catch {
    return file;
  }
};

export { compressFileIfImage };
