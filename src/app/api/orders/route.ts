import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";

// 获取订单列表
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(req.url);
  const shopId = searchParams.get("shopId");
  const status = searchParams.get("status");
  const search = searchParams.get("search");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  const where: Record<string, unknown> = {};

  if (shopId) {
    where.shopId = shopId;
  } else {
    const shops = await prisma.shop.findMany({
      where: { userId: user.id, status: "active" },
      select: { id: true },
    });
    where.shopId = { in: shops.map((s) => s.id) };
  }

  if (status) where.status = status;
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: "insensitive" } },
      { ozonOrderId: { contains: search } },
      { postingNumber: { contains: search } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: where as any,
      orderBy: { ozonCreatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        shop: { select: { shopName: true } },
        items: { select: { name: true, quantity: true, price: true } },
      },
    }),
    prisma.order.count({ where: where as any }),
  ]);

  // 统计各状态数量
  const statusCounts = await prisma.order.groupBy({
    by: ["status"],
    where: where as any,
    _count: true,
  });

  return success({
    orders,
    statusCounts: statusCounts.map((s) => ({
      status: s.status,
      count: s._count,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// 同步订单（从Ozon拉取）
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const body = await req.json();
    const { shopId } = body;

    const shops = shopId
      ? await prisma.shop.findMany({
          where: { id: shopId, userId: user.id },
        })
      : await prisma.shop.findMany({
          where: { userId: user.id, status: "active" },
        });

    if (shops.length === 0) return error("没有已绑定的店铺");

    let syncedCount = 0;
    const errors: string[] = [];

    for (const shop of shops) {
      try {
        const { OzonClient } = await import("@/services/ozon-client");
        const client = new OzonClient({
          clientId: shop.clientId,
          apiKey: shop.apiKey,
        });

        // 获取最近的订单
        const result = (await client.getOrderList({
          limit: 100,
          filter: {
            since: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          },
        })) as any;

        const postings = result?.result?.postings || [];

        for (const posting of postings) {
          // Upsert订单
          await prisma.order.upsert({
            where: { ozonOrderId: posting.order_id?.toString() || posting.posting_number },
            update: {
              status: posting.status,
              totalAmount: posting.products?.reduce(
                (sum: number, p: any) => sum + parseFloat(p.price || "0") * (p.quantity || 1),
                0
              ),
              shippingAddress: posting?.address
                ? { city: posting.address.city, region: posting.address.region }
                : undefined,
              syncedAt: new Date(),
            },
            create: {
              shopId: shop.id,
              ozonOrderId: posting.order_id?.toString() || posting.posting_number,
              orderNumber: posting.order_number || posting.posting_number,
              postingNumber: posting.posting_number,
              status: posting.status || "awaiting_packing",
              totalAmount: posting.products?.reduce(
                (sum: number, p: any) => sum + parseFloat(p.price || "0") * (p.quantity || 1),
                0
              ),
              shippingAddress: posting?.address
                ? { city: posting.address.city, region: posting.address.region }
                : undefined,
              ozonCreatedAt: posting.created_at ? new Date(posting.created_at) : new Date(),
              items: {
                create: (posting.products || []).map((p: any) => ({
                  ozonSku: p.sku?.toString(),
                  offerId: p.offer_id,
                  name: p.name || "未知商品",
                  quantity: p.quantity || 1,
                  price: parseFloat(p.price || "0"),
                })),
              },
            },
          });
          syncedCount++;
        }
      } catch (e: any) {
        errors.push(`${shop.shopName}: ${e.message}`);
      }
    }

    return success({
      syncedCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (e: any) {
    console.error("Sync orders error:", e);
    return error("同步失败: " + e.message, 500);
  }
}
