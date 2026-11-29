import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUserFromReq, verifyPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const categoryId = searchParams.get('categoryId') || undefined;
  const search = searchParams.get('search') || undefined;
  const isFeatured = searchParams.has('featured')
    ? searchParams.get('featured') === 'true'
    : undefined;
  const onlyAvailable = searchParams.get('available') === 'true';

  const user = await getCurrentUserFromReq(req);
  const canSeeCost = user && verifyPermission(user, 'view_cost_price').allowed;

  let products = await db.getProducts({ categoryId, isFeatured, search, onlyAvailable });

  // Hide costPrice from public / non-privileged users
  if (!canSeeCost) {
    products = products.map((p) => {
      const { costPrice, ...rest } = p;
      return rest as any;
    });
  }

  // Optimize caching: Public storefront requests cached on Edge CDN, private requests not cached
  const headers: Record<string, string> = {};
  if (!user) {
    headers['Cache-Control'] = 'public, s-maxage=30, stale-while-revalidate=120';
  } else {
    headers['Cache-Control'] = 'private, no-cache, no-store';
  }

  return NextResponse.json(products, { headers });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_products');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!body.name || !body.categoryId || body.price === undefined) {
      return NextResponse.json({ error: 'Thiếu thông tin bắt buộc của sản phẩm' }, { status: 400 });
    }

    const slug =
      body.slug ||
      body.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

    const newProd = await db.createProduct({
      name: body.name,
      slug,
      categoryId: body.categoryId,
      price: Number(body.price),
      originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
      costPrice: body.costPrice ? Number(body.costPrice) : Math.round(Number(body.price) * 0.5),
      stock: Number(body.stock || 0),
      unit: body.unit || 'cái',
      image: body.image || 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600',
      description: body.description || '',
      isFeatured: Boolean(body.isFeatured),
      isAvailable: body.isAvailable !== false,
    });

    return NextResponse.json(newProd, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: 'Lỗi khi tạo sản phẩm' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUserFromReq(req);
  const authCheck = verifyPermission(user, 'manage_products');
  if (!authCheck.allowed) {
    return NextResponse.json({ error: authCheck.error }, { status: 403 });
  }

  try {
    const body = await req.json();
    const ids: string[] = body.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Danh sách ID không hợp lệ' }, { status: 400 });
    }

    const count = await db.deleteProducts(ids);
    return NextResponse.json({ success: true, count, message: `Đã xóa thành công ${count} sản phẩm` });
  } catch (error) {
    console.error('Error bulk deleting products:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa nhiều sản phẩm' }, { status: 500 });
  }
}
