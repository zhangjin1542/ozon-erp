import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";

// 获取单个订单
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  const order = await prisma.order.findFirst({
    where: { id, shop: { userId: user.id } },
    include: {
      shop: { select: { shopName: true, clientId: true, apiKey: true } },
      items: true,
    },
  });

  if (!order) return error("订单不存在", 404);
  return success(order);
}
