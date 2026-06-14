const IMGBB_KEY = process.env.EXPO_PUBLIC_IMGBB_API_KEY || '0034bcafb22f73d783e72569da50c8ba'

export async function uploadToImgBB(localUri) {
  const formData = new FormData()
  formData.append('key', IMGBB_KEY)
  formData.append('image', {
    uri: localUri,
    type: 'image/jpeg',
    name: 'upload.jpg',
  })

  const res = await fetch('https://api.imgbb.com/1/upload', {
    method: 'POST',
    body: formData,
    headers: { Accept: 'application/json' },
  })

  const data = await res.json()
  if (!data.success) throw new Error('Image upload failed: ' + (data.error?.message || 'unknown'))
  return data.data.url
}
