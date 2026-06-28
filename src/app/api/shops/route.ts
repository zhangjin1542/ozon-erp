import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";
import { OzonClient } from "@/services/ozon-client";

const shopSchema = z.object({
  shopName: z.string().min(1, "请输入店铺名称"),
  clientId: z.string().min(1, "请输入 Client ID"),
  apiKey: z.string().min(1, "请输入 API Key"),
});

// 绑定店铺
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const body = await req.json();
    const parsed = shopSchema.safeParse(body);
    if (!parsed.success) return error(parsed.error.issues[0].message);

    const { shopName, clientId, apiKey } = parsed.data;

    // 验证 API 连通性
    const client = new OzonClient({ clientId, apiKey });
    const connected = await client.testConnection();

    if (!connected) {
      return error("Ozon API 验证失败，请检查 Client ID 和 API Key 是否正确");
    }

    // 检查店铺数量限制（免费用户限1个）
    const membership = await prisma.membership.findUnique({
      where: { userId: user.id },
    });

    const shopCount = await prisma.shop.count({
      where: { userId: user.id, status: "active" },
    });

    if (membership?.plan === "free" && shopCount >= 1) {
      return error("免费用户只能绑定1个店铺，请升级会员");
    }

    // 保存店铺
    const shop = await prisma.shop.create({
      data: {
        userId: user.id,
        shopName,
        clientId,
        apiKey, // 生产环境需加密
        ozonShopId: "pending", // 首次同步后更新
      },
    });

    return success(shop);
  } catch (e) {
    console.error("Shop create error:", e);
    return error("绑定失败，请稍后重试", 500);
  }
}

// 获取店铺列表
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const shops = await prisma.shop.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      shopName: true,
      ozonShopId: true,
      status: true,
      syncedAt: true,
      createdAt: true,
    },
  });

  return success(shops);
}
