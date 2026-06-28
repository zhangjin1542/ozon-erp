import { clearSessionCookie } from "@/lib/auth";
import { success } from "@/lib/api-response";

export async function POST() {
  await clearSessionCookie();
  return success({ message: "已退出登录" });
}
