import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";

// 获取会员状态
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const membership = await prisma.membership.findUnique({
    where: { userId: user.id },
  });

  const isActive = membership
    ? membership.plan === "free" || (membership.expiresAt && membership.expiresAt > new Date())
    : false;

  return success({
    plan: membership?.plan || "free",
    expiresAt: membership?.expiresAt,
    isActive,
    daysRemaining: membership?.expiresAt
      ? Math.max(0, Math.ceil((membership.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
      : 0,
    features: {
      maxShops: membership?.plan === "free" ? 1 : 10,
      maxProducts: membership?.plan === "free" ? 50 : 99999,
      analytics: membership?.plan !== "free",
      batchImport: membership?.plan !== "free",
      followSell: membership?.plan !== "free",
    },
  });
}

// 购买/续费会员
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const body = await req.json();
  const { plan } = body; // monthly / yearly

  if (!["monthly", "yearly"].includes(plan)) {
    return error("无效的会员计划");
  }

  const days = plan === "yearly" ? 365 : 30;
  const now = new Date();
  const current = await prisma.membership.findUnique({
    where: { userId: user.id },
  });

  // 如果已有会员且未过期，从到期日开始续
  const startFrom =
    current && current.expiresAt && current.expiresAt > now
      ? current.expiresAt
      : now;

  const expiresAt = new Date(startFrom.getTime() + days * 24 * 60 * 60 * 1000);

  const membership = await prisma.membership.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      plan,
      startedAt: now,
      expiresAt,
      autoRenew: false,
    },
    update: {
      plan,
      startedAt: startFrom,
      expiresAt,
    },
  });

  return success({
    plan: membership.plan,
    expiresAt: membership.expiresAt,
    daysRemaining: days,
  });
}
