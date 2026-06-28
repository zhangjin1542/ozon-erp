import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";
import { OzonClient } from "@/services/ozon-client";

// 获取单个店铺
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const shop = await prisma.shop.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      shopName: true,
      ozonShopId: true,
      status: true,
      syncedAt: true,
      createdAt: true,
    },
  });

  if (!shop) return error("店铺不存在", 404);
  return success(shop);
}

// 更新店铺
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const shop = await prisma.shop.findFirst({
    where: { id, userId: user.id },
  });
  if (!shop) return error("店铺不存在", 404);

  const body = await req.json();
  const updated = await prisma.shop.update({
    where: { id },
    data: {
      ...(body.shopName && { shopName: body.shopName }),
      ...(body.clientId && { clientId: body.clientId }),
      ...(body.apiKey && { apiKey: body.apiKey }),
    },
    select: { id: true, shopName: true, status: true, syncedAt: true },
  });

  return success(updated);
}

// 删除店铺
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const shop = await prisma.shop.findFirst({
    where: { id, userId: user.id },
  });
  if (!shop) return error("店铺不存在", 404);

  await prisma.shop.update({
    where: { id },
    data: { status: "inactive" },
  });

  return success({ message: "店铺已删除" });
}

// 检测API连通性
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const shop = await prisma.shop.findFirst({
    where: { id, userId: user.id },
  });
  if (!shop) return error("店铺不存在", 404);

  try {
    const client = new OzonClient({
      clientId: shop.clientId,
      apiKey: shop.apiKey,
    });
    const connected = await client.testConnection();

    await prisma.shop.update({
      where: { id },
      data: {
        status: connected ? "active" : "error",
        syncedAt: new Date(),
      },
    });

    return success({ connected });
  } catch (e: any) {
    return error("检测失败: " + e.message);
  }
}
