/**
 * Draw an image element onto a canvas at the given square size.
 * Uses center-crop (cover) logic: maintains aspect ratio and fills the square,
 * cropping the sides if wider than tall, or top/bottom if taller than wide.
 */
export function drawImageToCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  size: number
): void {
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not get 2D context from canvas')

  ctx.clearRect(0, 0, size, size)

  const imgW = img.naturalWidth
  const imgH = img.naturalHeight

  if (imgW === 0 || imgH === 0) {
    throw new Error('Image has not loaded or has zero dimensions')
  }

  // Scale so the image covers the square (center-crop / object-fit: cover)
  const scale = Math.max(size / imgW, size / imgH)
  const scaledW = imgW * scale
  const scaledH = imgH * scale

  // Offset to center the scaled image
  const offsetX = (size - scaledW) / 2
  const offsetY = (size - scaledH) / 2

  ctx.drawImage(img, offsetX, offsetY, scaledW, scaledH)
}

/**
 * Get the data URL (base64 PNG) from a canvas.
 */
export function getCanvasDataURL(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png')
}
