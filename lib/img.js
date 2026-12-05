export async function upload(supabase, file) {
  let blob = file, ext = 'pdf'
  if (file.type !== 'application/pdf') {
    ext = 'jpg'; const bmp = await createImageBitmap(file); let s = Math.min(1, 1280 / bmp.width), q = 0.8; const c = document.createElement('canvas'); blob = null
    for (let i = 0; i < 6 && !blob; i++) {
      c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (b.size <= 255 * 1024) blob = b; q -= 0.1; s *= 0.85
    }
    if (!blob) throw new Error('Photo trop lourde, essayez une photo plus simple.')
  } else if (file.size > 2 * 1024 * 1024) throw new Error('PDF trop lourd (2 Mo maximum).')
  const path = crypto.randomUUID() + '.' + ext
  const { error } = await supabase.storage.from('seances').upload(path, blob, { contentType: blob.type })
  if (error) throw error
  return path
}
export const fileUrl = (supabase, p) => supabase.storage.from('seances').getPublicUrl(p).data.publicUrl

export async function uploadAudio(supabase, blob, ext) {
  const path = crypto.randomUUID() + '.' + ext
  const { error } = await supabase.storage.from('seances').upload(path, blob, { contentType: blob.type })
  if (error) throw error
  return path
}
