const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_RAW_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_WIDTH = 1200
const MAX_HEIGHT = 800

export async function processEventImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or GIF image.')
  }

  if (file.size > MAX_RAW_SIZE_BYTES) {
    throw new Error('Image is too large. Maximum allowed size is 10 MB.')
  }

  const rawDataUrl = await readFileAsDataUrl(file)

  // Keep small animated GIFs untouched if under 600KB
  if (file.type === 'image/gif' && file.size <= 600 * 1024) {
    return rawDataUrl
  }

  return compressImageDataUrl(rawDataUrl)
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Could not read the selected image.'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read the selected image.'))
    reader.readAsDataURL(file)
  })
}

function compressImageDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img

      if (width > MAX_WIDTH) {
        height = Math.round((height * MAX_WIDTH) / width)
        width = MAX_WIDTH
      }
      if (height > MAX_HEIGHT) {
        width = Math.round((width * MAX_HEIGHT) / height)
        height = MAX_HEIGHT
      }

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(dataUrl)
        return
      }

      ctx.drawImage(img, 0, 0, width, height)
      const compressed = canvas.toDataURL('image/jpeg', 0.82)
      resolve(compressed)
    }
    img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'))
    img.src = dataUrl
  })
}
