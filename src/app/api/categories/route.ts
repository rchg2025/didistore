import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const categories = await db.getCategories();
  return NextResponse.json(categories, {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_categories');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!body.name || !body.slug) {
      return NextResponse.json({ error: 'Tên và mã danh mục là bắt buộc' }, { status: 400 });
    }

    const newCat = await db.createCategory({
      name: body.name,
      slug: body.slug,
      icon: body.icon || '📦',
      description: body.description || '',
      image: body.image || 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=600',
      displayOrder: body.displayOrder || 99,
    });

    return NextResponse.json(newCat, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json({ error: 'Lỗi khi tạo danh mục' }, { status: 500 });
  }
}
