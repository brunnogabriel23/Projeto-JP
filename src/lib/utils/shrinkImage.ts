const MAX_SIDE = 1600;
const SMALL_ENOUGH = 400_000;

/** Diminui a foto antes do envio. Se algo der errado, envia a original. */
export async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || /svg|gif/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= SMALL_ENOUGH) return file;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    // escudo com fundo transparente continua PNG; foto comum vira JPEG
    const type = file.type !== "image/jpeg" && hasTransparency(ctx, canvas) ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]*$/, "") || "foto";
    return new File([blob], `${name}.${type === "image/png" ? "png" : "jpg"}`, { type });
  } catch {
    return file;
  }
}

function hasTransparency(ctx: CanvasRenderingContext2D, { width, height }: HTMLCanvasElement) {
  const { data } = ctx.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}
