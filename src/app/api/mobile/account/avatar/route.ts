import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getMobileUser } from '@/lib/mobile-auth'
import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

// Espejo de /api/account/avatar del sitio (mismo Cloudinary, mismas
// transformaciones), autenticado con el Bearer token propio de mobile.
export async function POST(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    const formData = await req.formData()
    const file = formData.get('avatar') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'File must be an image' }, { status: 400 })
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large. Max 5MB' }, { status: 400 })
    }

    const bytes  = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const uploadPublicId = `dior-clone/avatars/${auth.userId}`

    const result = await new Promise<any>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          public_id:     uploadPublicId,
          overwrite:     true,
          resource_type: 'image',
          transformation: [
            { width: 400, height: 400, crop: 'fill', gravity: 'face' },
            { quality: 'auto', fetch_format: 'auto' },
          ],
        },
        (err, result) => {
          if (err) reject(err)
          else     resolve(result)
        }
      )
      stream.end(buffer)
    })

    await prisma.user.update({
      where: { id: auth.userId },
      data:  { image: result.secure_url },
    })

    return NextResponse.json({
      url:       result.secure_url,
      public_id: result.public_id,
    })

  } catch (err: any) {
    console.error('[mobile avatar upload]', err)
    return NextResponse.json(
      { error: err?.message ?? 'Upload failed' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  const auth = getMobileUser(req)
  if (!auth) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    const uploadPublicId = `dior-clone/avatars/${auth.userId}`
    await cloudinary.uploader.destroy(uploadPublicId)
    await prisma.user.update({
      where: { id: auth.userId },
      data:  { image: null },
    })
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message }, { status: 500 })
  }
}
