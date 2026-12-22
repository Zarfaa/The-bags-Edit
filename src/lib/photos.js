// Review photo handling: shrink on the customer's phone, then upload straight to Cloudinary (unsigned preset).
export const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
export const PRESET = import.meta.env.VITE_CLOUDINARY_PRESET
export const photosEnabled = !!(CLOUD && PRESET)
export const MAX_PHOTOS = 3
export const MAX_INPUT_BYTES = 15 * 1024 * 1024
const MAX_EDGE = 1600
const TARGET_BYTES = 1024 * 1024

/** Resize to at most 1600px on the long edge and re-encode as JPEG, aiming for under 1 MB. */
export async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.')
  if (file.size > MAX_INPUT_BYTES) throw new Error('That photo is too large (max 15 MB).')
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('We could not read that photo. Try a JPG or PNG.')
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  let quality = 0.85
  let blob
  do {
    blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality))
    quality -= 0.1
  } while (blob && blob.size > TARGET_BYTES && quality > 0.4)
  if (!blob) throw new Error('We could not process that photo.')
  return blob
}

export async function uploadPhoto(blob) {
  const form = new FormData()
  form.append('file', blob, 'review.jpg')
  form.append('upload_preset', PRESET)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: form })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.secure_url) throw new Error(data?.error?.message || 'Photo upload failed.')
  return data.secure_url
}

/** Cloudinary delivery URL resized and optimised for display. */
export const thumb = (url, w = 600) => url.replace('/image/upload/', `/image/upload/c_limit,w_${w},q_auto,f_auto/`)
