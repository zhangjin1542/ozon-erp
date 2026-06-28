import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createToken, setSessionCookie } from "@/lib/auth";
import { success, error } from "@/lib/api-response";

const registerSchema = z.object({
  phone: z.string().regex(/^1[3-9]\d{9}$/, "请输入正确的手机号"),
  password: z.string().min(6, "密码至少6位").max(32, "密码最多32位"),
  nickname: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return error(parsed.error.issues[0].message);
    }

    const { phone, password, nickname } = parsed.data;

    // 检查手机号是否已注册
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return error("该手机号已注册");
    }

    // 创建用户
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        phone,
        passwordHash,
        nickname: nickname || `用户${phone.slice(-4)}`,
        membership: {
          create: { plan: "free" },
        },
      },
    });

    // 生成 token 并设置 cookie
    const token = await createToken(user.id);
    await setSessionCookie(token);

    return success({
      user: {
        id: user.id,
        phone: user.phone,
        nickname: user.nickname,
      },
    });
  } catch (e) {
    console.error("Register error:", e);
    return error("注册失败，请稍后重试", 500);
  }
}
