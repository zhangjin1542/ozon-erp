import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { success, unauthorized } from "@/lib/api-response";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const shops = await prisma.shop.findMany({
    where: { userId: user.id, status: "active" },
    select: { id: true },
  });
  const shopIds = shops.map((s) => s.id);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

  const lastMonthStart = new Date(todayStart.getFullYear(), todayStart.getMonth() - 1, 1);
  const lastMonthEnd = new Date(todayStart.getFullYear(), todayStart.getMonth(), 0, 23, 59, 59);

  // 今日订单
  const todayOrders = await prisma.order.count({
    where: {
      shopId: { in: shopIds },
      createdAt: { gte: todayStart },
    },
  });

  // 本月订单金额（简化：假设所有订单都是人民币）
  const monthOrders = await prisma.order.findMany({
    where: {
      shopId: { in: shopIds },
      createdAt: { gte: monthStart },
    },
    select: { totalAmount: true },
  });
  const monthSales = monthOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  // 上月
  const lastMonthOrders = await prisma.order.findMany({
    where: {
      shopId: { in: shopIds },
      createdAt: { gte: lastMonthStart, lte: lastMonthEnd },
    },
    select: { totalAmount: true },
  });
  const lastMonthSales = lastMonthOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  // 等待备货
  const pendingOrders = await prisma.order.count({
    where: {
      shopId: { in: shopIds },
      status: { in: ["awaiting_packing"] },
    },
  });

  return success({
    todaySales: 0, // Ozon订单以卢布计，汇率转换需要单独处理
    monthSales,
    lastMonthSales,
    todayOrders,
    pendingOrders,
    shopCount: shops.length,
  });
}
