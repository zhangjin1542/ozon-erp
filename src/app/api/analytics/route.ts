import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, unauthorized } from "@/lib/api-response";

// Dashboard 数据分析
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const shops = await prisma.shop.findMany({
    where: { userId: user.id, status: "active" },
    select: { id: true, shopName: true },
  });
  const shopIds = shops.map((s) => s.id);

  // 近30天每日销售额趋势
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentOrders = await prisma.order.findMany({
    where: {
      shopId: { in: shopIds },
      createdAt: { gte: thirtyDaysAgo },
      status: { not: "cancelled" },
    },
    select: { totalAmount: true, createdAt: true, status: true },
    orderBy: { createdAt: "asc" },
  });

  // 按天聚合销售额
  const dailySales: Record<string, number> = {};
  for (let i = 0; i < 30; i++) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dailySales[key] = 0;
  }
  for (const o of recentOrders) {
    const key = o.createdAt.toISOString().slice(0, 10);
    dailySales[key] = (dailySales[key] || 0) + Number(o.totalAmount || 0);
  }
  const salesTrend = Object.entries(dailySales)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, amount]) => ({ date, amount }));

  // 订单状态分布
  const statusDistribution = await prisma.order.groupBy({
    by: ["status"],
    where: { shopId: { in: shopIds } },
    _count: true,
  });

  // 商品统计
  const productStats = await prisma.product.groupBy({
    by: ["status"],
    where: { shopId: { in: shopIds } },
    _count: true,
  });

  // 各店铺数据
  const shopAnalytics = await Promise.all(
    shops.map(async (shop) => {
      const orderCount = await prisma.order.count({
        where: { shopId: shop.id },
      });
      const productCount = await prisma.product.count({
        where: { shopId: shop.id, status: "active" },
      });
      const totalSales = await prisma.order.aggregate({
        where: { shopId: shop.id, status: { not: "cancelled" } },
        _sum: { totalAmount: true },
      });
      return {
        shopId: shop.id,
        shopName: shop.shopName,
        orderCount,
        productCount,
        totalSales: totalSales._sum.totalAmount || 0,
      };
    })
  );

  return success({
    salesTrend,
    statusDistribution: statusDistribution.map((s) => ({
      status: s.status,
      count: s._count,
    })),
    productStats: productStats.map((p) => ({
      status: p.status,
      count: p._count,
    })),
    shopAnalytics,
  });
}
