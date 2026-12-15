import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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

    // Use a local const so it's captured correctly in the closure
    const uploadPublicId = `dior-clone/avatars/${session.user.id}`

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

    // Find user by email (most reliable) or id
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { id: session.user.id },
          { email: session.user.email ?? '' },
        ],
      },
    })
    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data:  { image: result.secure_url },
      })
    }

    return NextResponse.json({
      url:       result.secure_url,
      public_id: result.public_id,
    })

  } catch (err: any) {
    console.error('[Cloudinary upload]', err)
    return NextResponse.json(
      { error: err?.message ?? 'Upload failed' },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const uploadPublicId = `dior-clone/avatars/${session.user.id}`
    await cloudinary.uploader.destroy(uploadPublicId)
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { id: session.user.id },
          { email: session.user.email ?? '' },
        ],
      },
    })
    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data:  { image: null },
      })
    }
    return NextResponse.json({ ok: true })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message }, { status: 500 })
  }
}
