import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createToken, setSessionCookie } from "@/lib/auth";
import { success, error } from "@/lib/api-response";

const loginSchema = z.object({
  phone: z.string().min(1, "请输入手机号"),
  password: z.string().min(1, "请输入密码"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return error(parsed.error.issues[0].message);
    }

    const { phone, password } = parsed.data;

    // 查找用户
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      return error("手机号或密码错误");
    }

    // 验证密码
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return error("手机号或密码错误");
    }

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
    console.error("Login error:", e);
    return error("登录失败，请稍后重试", 500);
  }
}
