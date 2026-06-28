import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";

const shipSchema = z.object({
  trackingNumber: z.string().min(1, "请输入物流单号"),
  logisticsProvider: z.string().optional(),
});

// 标记发货
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const order = await prisma.order.findFirst({
    where: { id, shop: { userId: user.id } },
    include: { shop: true },
  });
  if (!order) return error("订单不存在", 404);

  if (order.status !== "awaiting_packing" && order.status !== "ready_to_ship") {
    return error(`当前订单状态为"${order.status}"，无法发货`);
  }

  const body = await req.json();
  const parsed = shipSchema.safeParse(body);
  if (!parsed.success) return error(parsed.error.issues[0].message);

  const { trackingNumber, logisticsProvider } = parsed.data;

  try {
    // 调用Ozon API发货
    const { OzonClient } = await import("@/services/ozon-client");
    const client = new OzonClient({
      clientId: order.shop.clientId,
      apiKey: order.shop.apiKey,
    });

    const postingNumbers = order.postingNumber ? [order.postingNumber] : [order.ozonOrderId];
    await client.shipOrder(postingNumbers);

    // 更新本地订单状态
    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: "shipped",
        trackingNumber,
        logisticsProvider: logisticsProvider || "中国邮政",
        shippedAt: new Date(),
      },
    });

    return success({
      order: updated,
      message: "发货成功",
    });
  } catch (e: any) {
    console.error("Ship order error:", e);
    return error("发货失败: " + e.message, 500);
  }
}
