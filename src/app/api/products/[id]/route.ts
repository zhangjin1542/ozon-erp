import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";

// 获取单个商品
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: {
      id,
      shop: { userId: user.id },
    },
    include: {
      shop: { select: { id: true, shopName: true } },
      variants: true,
    },
  });

  if (!product) return error("商品不存在", 404);
  return success(product);
}

// 更新商品
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: { id, shop: { userId: user.id } },
  });
  if (!product) return error("商品不存在", 404);

  const body = await req.json();
  const {
    title,
    description,
    price,
    oldPrice,
    images,
    attributes,
    barcode,
    weight,
    width,
    height,
    depth,
    categoryId,
    variants,
  } = body;

  // 更新商品
  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(price !== undefined && { price }),
      ...(oldPrice !== undefined && { oldPrice }),
      ...(images !== undefined && { images }),
      ...(attributes !== undefined && { attributes }),
      ...(barcode !== undefined && { barcode }),
      ...(weight !== undefined && { weight }),
      ...(width !== undefined && { width }),
      ...(height !== undefined && { height }),
      ...(depth !== undefined && { depth }),
      ...(categoryId !== undefined && { categoryId }),
    },
  });

  // 更新变体
  if (variants) {
    await prisma.productVariant.deleteMany({ where: { productId: id } });
    await prisma.productVariant.createMany({
      data: variants.map((v: any) => ({
        productId: id,
        sku: v.sku,
        price: v.price || price,
        stock: v.stock || 0,
      })),
    });
  }

  return success(updated);
}

// 删除商品
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: { id, shop: { userId: user.id } },
  });
  if (!product) return error("商品不存在", 404);

  await prisma.product.update({
    where: { id },
    data: { status: "archived" },
  });

  return success({ message: "已删除" });
}

// 重新上传到Ozon
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: { id, shop: { userId: user.id } },
    include: { shop: true, variants: true },
  });
  if (!product) return error("商品不存在", 404);

  try {
    const { OzonClient } = await import("@/services/ozon-client");
    const client = new OzonClient({
      clientId: product.shop.clientId,
      apiKey: product.shop.apiKey,
    });

    const ozonResult = await client.importProduct({
      offer_id: product.offerId,
      name: product.title,
      description: product.description || "",
      category_id: parseInt(product.categoryId || "0"),
      price: product.price.toString(),
      old_price: product.oldPrice?.toString(),
      vat: product.vat,
      barcode: product.barcode || undefined,
      images: ((product.images as any[]) || []).map((url, i) => ({
        file_name: url as string,
        primary: i === 0,
      })),
      attributes: ((product.attributes as any[]) || []).map((a: any) => ({
        id: a.id,
        values: [{ value: a.value }],
      })),
      depth: product.depth || undefined,
      width: product.width || undefined,
      height: product.height || undefined,
      weight: product.weight || undefined,
      dimension_unit: "mm",
      weight_unit: "g",
    });

    await prisma.product.update({
      where: { id },
      data: { status: "uploading", errorMessage: null },
    });

    return success({ ozonResult });
  } catch (e: any) {
    await prisma.product.update({
      where: { id },
      data: { status: "error", errorMessage: e.message },
    });
    return error("上传失败: " + e.message);
  }
}
