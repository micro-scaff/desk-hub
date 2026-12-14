export interface ImageInput {
  blob: Blob
  name: string
}

export function canvasBytes(canvas: HTMLCanvasElement, format: 'png' | 'jpg' = 'png') {
  return new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) return reject(new Error('图片编码失败。'))
      blob.arrayBuffer().then(buffer => resolve(new Uint8Array(buffer)), reject)
    }, format === 'png' ? 'image/png' : 'image/jpeg', 0.96)
  })
}

export async function decodeImage(blob: Blob) {
  const image = await createImageBitmap(blob).catch(() => {
    throw new Error('无法打开图片，请使用 PNG、JPEG 或 WebP 文件。')
  })
  try {
    if (image.width * image.height > 40_000_000 || Math.max(image.width, image.height) > 16384) {
      throw new Error('图片分辨率过高，请先缩小图片。')
    }
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    return canvas
  } finally {
    image.close()
  }
}

export function describeError(error: unknown) {
  return error instanceof Error ? error.message.replace(/^Error invoking remote method .+?: Error: /, '') : '处理失败，请重试。'
}
