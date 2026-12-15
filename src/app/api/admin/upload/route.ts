import { NextRequest, NextResponse } from 'next/server'
import { v2 as cloudinary } from 'cloudinary'
import { requireAdminApi } from '@/lib/require-admin'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export const runtime = 'nodejs'

// POST /api/admin/upload
// body: FormData with field "file" (image or video) and optional "folder"
export async function POST(req: NextRequest) {
  const guard = await requireAdminApi()
  if (guard) return guard

  try {
    const form   = await req.formData()
    const file   = form.get('file') as File | null
    const folder = (form.get('folder') as string | null) ?? 'dior/products'

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    const bytes  = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const mime   = file.type // e.g. image/jpeg, video/mp4

    const isVideo = mime.startsWith('video/')

    const result: any = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: isVideo ? 'video' : 'image',
          // For images: auto-optimize quality and format
          ...(isVideo ? {} : { quality: 'auto', fetch_format: 'auto' }),
        },
        (error, result) => {
          if (error) reject(error)
          else resolve(result)
        }
      )
      stream.end(buffer)
    })

    return NextResponse.json({
      url:         result.secure_url,
      publicId:    result.public_id,
      resourceType:result.resource_type,
      width:       result.width,
      height:      result.height,
      format:      result.format,
      duration:    result.duration ?? null, // only for videos
    })
  } catch (err: any) {
    console.error('[Cloudinary upload]', err)
    return NextResponse.json({ error: err.message ?? 'Upload failed' }, { status: 500 })
  }
}
