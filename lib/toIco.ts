/**
 * Convert a base64 string (without the data URI prefix) to a Uint8Array.
 */
function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/**
 * Resize the source canvas to the given square size and return the PNG bytes.
 */
function resizeToBytes(sourceCanvas: HTMLCanvasElement, size: number): Uint8Array {
  const offscreen = document.createElement('canvas')
  offscreen.width = size
  offscreen.height = size

  const ctx = offscreen.getContext('2d')
  if (!ctx) throw new Error('Could not get 2D context')

  ctx.drawImage(sourceCanvas, 0, 0, size, size)

  const dataUrl = offscreen.toDataURL('image/png')
  // dataUrl format: "data:image/png;base64,<base64data>"
  const base64 = dataUrl.split(',')[1]
  return base64ToUint8Array(base64)
}

/**
 * Write a little-endian unsigned 16-bit integer into a DataView.
 */
function writeUint16LE(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value, true)
}

/**
 * Write a little-endian unsigned 32-bit integer into a DataView.
 */
function writeUint32LE(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value, true)
}

/**
 * Convert a source canvas to a .ico Blob containing 16×16, 32×32, and 48×48 PNG frames.
 *
 * ICO binary layout:
 *   ICONDIR        (6 bytes)
 *   ICONDIRENTRY × 3  (16 bytes each = 48 bytes)
 *   PNG data for each size (variable)
 */
export function generateIco(sourceCanvas: HTMLCanvasElement): Blob {
  if (sourceCanvas.width === 0 || sourceCanvas.height === 0) {
    throw new Error('Source canvas has zero dimensions')
  }

  const sizes = [16, 32, 48]
  const pngDataArrays = sizes.map((s) => resizeToBytes(sourceCanvas, s))

  // ICO header sizes
  const ICONDIR_SIZE = 6
  const ICONDIRENTRY_SIZE = 16
  const headerSize = ICONDIR_SIZE + ICONDIRENTRY_SIZE * sizes.length

  // Calculate total buffer size
  const totalPngSize = pngDataArrays.reduce((acc, arr) => acc + arr.byteLength, 0)
  const totalSize = headerSize + totalPngSize

  const buffer = new ArrayBuffer(totalSize)
  const view = new DataView(buffer)
  const uint8 = new Uint8Array(buffer)

  // --- ICONDIR (6 bytes) ---
  // Reserved (must be 0)
  writeUint16LE(view, 0, 0)
  // Type: 1 = ICO
  writeUint16LE(view, 2, 1)
  // Number of images
  writeUint16LE(view, 4, sizes.length)

  // --- ICONDIRENTRYs (16 bytes each) ---
  let imageOffset = headerSize
  for (let i = 0; i < sizes.length; i++) {
    const entryOffset = ICONDIR_SIZE + i * ICONDIRENTRY_SIZE
    const size = sizes[i]
    const imageSize = pngDataArrays[i].byteLength

    // Width  (1 byte): 0 means 256; 16/32/48 fit directly
    view.setUint8(entryOffset + 0, size)
    // Height (1 byte)
    view.setUint8(entryOffset + 1, size)
    // Color count (0 = no palette / true color)
    view.setUint8(entryOffset + 2, 0)
    // Reserved (must be 0)
    view.setUint8(entryOffset + 3, 0)
    // Color planes (0 for PNG-embedded ICO)
    writeUint16LE(view, entryOffset + 4, 0)
    // Bits per pixel (32 for RGBA PNG)
    writeUint16LE(view, entryOffset + 6, 32)
    // Size of image data in bytes
    writeUint32LE(view, entryOffset + 8, imageSize)
    // Offset of image data from beginning of file
    writeUint32LE(view, entryOffset + 12, imageOffset)

    imageOffset += imageSize
  }

  // --- PNG image data ---
  let dataOffset = headerSize
  for (const pngData of pngDataArrays) {
    uint8.set(pngData, dataOffset)
    dataOffset += pngData.byteLength
  }

  return new Blob([buffer], { type: 'image/x-icon' })
}
