import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { success, error, unauthorized } from "@/lib/api-response";

// 获取商品列表
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(req.url);
  const shopId = searchParams.get("shopId");
  const status = searchParams.get("status");
  const search = searchParams.get("search");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  // 构建查询条件
  const where: Record<string, unknown> = {};

  if (shopId) {
    where.shopId = shopId;
  } else {
    // 查询用户所有店铺的商品
    const shops = await prisma.shop.findMany({
      where: { userId: user.id, status: "active" },
      select: { id: true },
    });
    where.shopId = { in: shops.map((s) => s.id) };
  }

  if (status) where.status = status;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { offerId: { contains: search, mode: "insensitive" } },
      { ozonProductId: { contains: search } },
    ];
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where: where as any,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        shop: { select: { shopName: true } },
        variants: { select: { id: true, sku: true, price: true, stock: true } },
      },
    }),
    prisma.product.count({ where: where as any }),
  ]);

  return success({
    products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// 创建商品（手动上品）
const createProductSchema = z.object({
  shopId: z.string().min(1, "请选择店铺"),
  offerId: z.string().min(1, "请输入商品编码"),
  title: z.string().min(1, "请输入商品标题"),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  price: z.number().positive("价格必须大于0"),
  oldPrice: z.number().optional(),
  images: z.array(z.string()).optional(),
  attributes: z.array(z.any()).optional(),
  barcode: z.string().optional(),
  weight: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  depth: z.number().optional(),
  source: z.enum(["manual", "follow"]).default("manual"),
  sourceUrl: z.string().optional(),
  variants: z
    .array(
      z.object({
        sku: z.string(),
        price: z.number().optional(),
        stock: z.number().default(0),
      })
    )
    .optional(),
  // 是否立即上传到Ozon
  uploadNow: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return error(parsed.error.issues[0].message);
    }

    const { shopId, uploadNow, variants, ...data } = parsed.data;

    // 验证店铺归属
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId: user.id },
    });
    if (!shop) return error("店铺不存在或无权限");

    // 检查 offerId 唯一性
    const existing = await prisma.product.findFirst({
      where: { shopId, offerId: data.offerId },
    });
    if (existing) return error("该商品编码已存在");

    // 创建商品
    const product = await prisma.product.create({
      data: {
        ...data,
        shopId,
        images: data.images || [],
        attributes: data.attributes || [],
        status: uploadNow ? "uploading" : "draft",
      },
    });

    // 创建 SKU 变体
    if (variants && variants.length > 0) {
      await prisma.productVariant.createMany({
        data: variants.map((v) => ({
          productId: product.id,
          sku: v.sku,
          price: v.price || data.price,
          stock: v.stock,
        })),
      });
    }

    // 立即上传到Ozon
    let uploadResult = null;
    if (uploadNow) {
      try {
        const { OzonClient } = await import("@/services/ozon-client");
        const client = new OzonClient({
          clientId: shop.clientId,
          apiKey: shop.apiKey,
        });

        const ozonResult = await client.importProduct({
          offer_id: data.offerId,
          name: data.title,
          description: data.description || "",
          category_id: parseInt(data.categoryId || "0"),
          price: data.price.toString(),
          old_price: data.oldPrice?.toString(),
          vat: "0",
          barcode: data.barcode,
          images: (data.images || []).map((url, i) => ({
            file_name: url,
            primary: i === 0,
          })),
          attributes: (data.attributes || []).map((a: any) => ({
            id: a.id,
            values: [{ value: a.value }],
          })),
          depth: data.depth,
          width: data.width,
          height: data.height,
          weight: data.weight,
          dimension_unit: "mm",
          weight_unit: "g",
        });

        // 更新上传结果
        const taskId = (ozonResult as any)?.result?.task_id;
        await prisma.product.update({
          where: { id: product.id },
          data: {
            status: "uploading",
            errorMessage: taskId ? `任务ID: ${taskId}` : null,
          },
        });

        uploadResult = ozonResult;
      } catch (e: any) {
        await prisma.product.update({
          where: { id: product.id },
          data: {
            status: "error",
            errorMessage: e.message,
          },
        });
      }
    }

    return success({
      product: {
        ...product,
        uploadResult,
      },
    });
  } catch (e: any) {
    console.error("Create product error:", e);
    return error("创建失败: " + e.message, 500);
  }
}
