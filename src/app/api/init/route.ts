import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// 数据库初始化（建表 + 种子数据）
// 访问一次 /api/init 即可完成数据库初始化
export async function GET() {
  try {
    // 检查是否已初始化
    const userCount = await prisma.user.count();
    if (userCount > 0) {
      return NextResponse.json({
        success: true,
        message: "数据库已初始化",
        initialized: true,
        demoUser: { phone: "13800138000", password: "123456" },
      });
    }

    // 创建演示用户
    const passwordHash = await bcrypt.hash("123456", 10);
    const user = await prisma.user.create({
      data: {
        phone: "13800138000",
        passwordHash,
        nickname: "演示卖家",
        membership: {
          create: {
            plan: "monthly",
            startedAt: new Date(),
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "数据库初始化完成",
      initialized: true,
      demoUser: { phone: "13800138000", password: "123456" },
    });
  } catch (e: any) {
    return NextResponse.json({
      success: false,
      error: e.message,
      hint: "请先在 Vercel 中创建 Postgres 数据库，然后 Redeploy",
    });
  }
}
