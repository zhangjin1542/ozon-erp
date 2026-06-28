import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 开始种子数据...");

  // 创建演示用户
  const passwordHash = await bcrypt.hash("123456", 10);
  const user = await prisma.user.upsert({
    where: { phone: "13800138000" },
    update: {},
    create: {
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
  console.log(`✅ 演示用户创建: ${user.phone}`);

  console.log("🌱 种子数据完成!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
