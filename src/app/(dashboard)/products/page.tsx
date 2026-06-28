"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Upload, Search, ExternalLink, Link2, Trash2, RefreshCw, FileUp } from "lucide-react";
import { toast } from "sonner";

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "草稿", variant: "secondary" },
  uploading: { label: "上传中", variant: "default" },
  active: { label: "已上架", variant: "default" },
  error: { label: "失败", variant: "destructive" },
  archived: { label: "已归档", variant: "outline" },
};

interface Product {
  id: string;
  offerId: string;
  title: string;
  price: string;
  oldPrice?: string;
  categoryId?: string;
  status: string;
  source: string;
  ozonProductId?: string;
  errorMessage?: string;
  images: string[];
  shop: { shopName: string };
  createdAt: string;
}

interface Shop {
  id: string;
  shopName: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  // 添加表单
  const [form, setForm] = useState({
    shopId: "",
    offerId: "",
    title: "",
    description: "",
    price: "",
    oldPrice: "",
    images: "",
    source: "manual" as "manual" | "follow",
    sourceUrl: "",
  });

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/products?${params}`);
    const data = await res.json();
    if (data.success) setProducts(data.data.products);
    setLoading(false);
  }, [search, statusFilter]);

  const fetchShops = useCallback(async () => {
    const res = await fetch("/api/shops");
    const data = await res.json();
    if (data.success) setShops(data.data);
  }, []);

  useEffect(() => {
    fetchShops();
  }, [fetchShops]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.shopId || !form.title || !form.price) {
      toast.error("请填写必填项：店铺、标题、价格");
      return;
    }

    setUploading(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: form.shopId,
          offerId: form.offerId || `OFFER_${Date.now()}`,
          title: form.title,
          description: form.description,
          price: parseFloat(form.price),
          oldPrice: form.oldPrice ? parseFloat(form.oldPrice) : undefined,
          images: form.images ? form.images.split("\n").filter(Boolean) : [],
          source: form.source,
          sourceUrl: form.sourceUrl || undefined,
          uploadNow: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("商品创建成功，正在上传到Ozon");
        setAddOpen(false);
        setForm({ shopId: "", offerId: "", title: "", description: "", price: "", oldPrice: "", images: "", source: "manual", sourceUrl: "" });
        fetchProducts();
      } else {
        toast.error(data.error || "创建失败");
      }
    } catch {
      toast.error("网络错误");
    } finally {
      setUploading(false);
    }
  }

  async function handleReupload(productId: string) {
    toast.info("正在重新上传...");
    const res = await fetch(`/api/products/${productId}`, { method: "PUT" });
    const data = await res.json();
    if (data.success) {
      toast.success("已提交上传请求");
      fetchProducts();
    } else {
      toast.error(data.error || "上传失败");
    }
  }

  async function handleDelete(productId: string) {
    if (!confirm("确定要删除这个商品吗？")) return;
    const res = await fetch(`/api/products/${productId}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      toast.success("已删除");
      fetchProducts();
    } else {
      toast.error(data.error || "删除失败");
    }
  }

  async function handleBatchImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    toast.info(`正在解析 ${file.name}...`);
    const text = await file.text();
    const lines = text.split("\n").filter(Boolean);

    if (lines.length < 2) {
      toast.error("CSV文件至少需要标题行和1行数据");
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const titleIdx = headers.findIndex((h) => h.includes("title") || h.includes("标题") || h.includes("название"));
    const priceIdx = headers.findIndex((h) => h.includes("price") || h.includes("价格") || h.includes("цена"));
    const descIdx = headers.findIndex((h) => h.includes("desc") || h.includes("描述") || h.includes("описание"));

    if (titleIdx === -1 || priceIdx === -1) {
      toast.error("CSV文件缺少标题(title)或价格(price)列");
      return;
    }

    if (!form.shopId && shops.length > 0) {
      setForm((f) => ({ ...f, shopId: shops[0].id }));
    }

    let success = 0, fail = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      try {
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shopId: form.shopId || shops[0]?.id,
            offerId: `BATCH_${Date.now()}_${i}`,
            title: cols[titleIdx]?.trim() || "未命名商品",
            description: descIdx > -1 ? cols[descIdx]?.trim() : "",
            price: parseFloat(cols[priceIdx]?.trim() || "0"),
            source: "batch",
            uploadNow: true,
          }),
        });
        if ((await res.json()).success) success++;
        else fail++;
      } catch {
        fail++;
      }
    }

    toast.success(`批量导入完成：成功 ${success} 条，失败 ${fail} 条`);
    fetchProducts();
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">商品管理</h1>
        <div className="flex gap-2">
          <label className="cursor-pointer">
            <input
              id="batch-upload"
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={handleBatchImport}
            />
            <Button variant="outline" onClick={() => document.getElementById('batch-upload')?.click()}>
              <FileUp className="mr-2 h-4 w-4" />
              批量导入
            </Button>
          </label>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2">
              <Plus className="mr-2 h-4 w-4" />
              添加商品
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>添加商品</DialogTitle>
                <DialogDescription>手动创建或跟卖Ozon商品</DialogDescription>
              </DialogHeader>
              <Tabs defaultValue="manual" onValueChange={(v) => setForm({ ...form, source: v as "manual" | "follow" })}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="manual">手动上品</TabsTrigger>
                  <TabsTrigger value="follow">一键跟卖</TabsTrigger>
                </TabsList>
                <TabsContent value="manual">
                  <form onSubmit={handleAdd} className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>店铺 *</Label>
                        <Select value={form.shopId} onValueChange={(v) => setForm({ ...form, shopId: v || "" })}>
                          <SelectTrigger>
                            <SelectValue placeholder="选择店铺" />
                          </SelectTrigger>
                          <SelectContent>
                            {shops.map((s) => (
                              <SelectItem key={s.id} value={s.id}>{s.shopName}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>商品编码</Label>
                        <Input
                          placeholder="自动生成"
                          value={form.offerId}
                          onChange={(e) => setForm({ ...form, offerId: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>商品标题 *</Label>
                      <Input
                        placeholder="请输入俄语商品标题"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>商品描述</Label>
                      <Textarea
                        placeholder="请输入俄语商品描述"
                        rows={4}
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>售价 (₽) *</Label>
                        <Input
                          type="number"
                          placeholder="卢布"
                          value={form.price}
                          onChange={(e) => setForm({ ...form, price: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>原价 (₽)</Label>
                        <Input
                          type="number"
                          placeholder="划线价"
                          value={form.oldPrice}
                          onChange={(e) => setForm({ ...form, oldPrice: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>图片URL（每行一个）</Label>
                      <Textarea
                        placeholder="https://..."
                        rows={3}
                        value={form.images}
                        onChange={(e) => setForm({ ...form, images: e.target.value })}
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={uploading}>
                      {uploading ? "上传中..." : "创建并上传到Ozon"}
                    </Button>
                  </form>
                </TabsContent>
                <TabsContent value="follow">
                  <div className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>Ozon 商品链接</Label>
                      <div className="flex gap-2">
                        <Input
                          placeholder="https://www.ozon.ru/product/..."
                          value={form.sourceUrl}
                          onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                        />
                        <Button variant="outline" type="button">
                          <Link2 className="mr-2 h-4 w-4" />
                          采集
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">输入Ozon商品链接，自动采集标题、图片、类目等信息</p>
                    </div>
                    <div className="space-y-2">
                      <Label>店铺 *</Label>
                      <Select value={form.shopId} onValueChange={(v) => setForm({ ...form, shopId: v || "" })}>
                        <SelectTrigger>
                          <SelectValue placeholder="选择店铺" />
                        </SelectTrigger>
                        <SelectContent>
                          {shops.map((s) => (
                            <SelectItem key={s.id} value={s.id}>{s.shopName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>售价 (₽) *</Label>
                        <Input
                          type="number"
                          placeholder="建议售价"
                          value={form.price}
                          onChange={(e) => setForm({ ...form, price: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>原价 (₽)</Label>
                        <Input
                          type="number"
                          placeholder="划线价"
                          value={form.oldPrice}
                          onChange={(e) => setForm({ ...form, oldPrice: e.target.value })}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      className="w-full"
                      disabled={uploading || !form.sourceUrl || !form.shopId || !form.price}
                      onClick={handleAdd}
                    >
                      {uploading ? "上传中..." : "跟卖上传"}
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* 搜索栏 */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索商品标题或编码..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchProducts()}
              />
            </div>
            <Select value={statusFilter || "all"} onValueChange={(v) => setStatusFilter((v || "") === "all" ? "" : (v || ""))}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="draft">草稿</SelectItem>
                <SelectItem value="uploading">上传中</SelectItem>
                <SelectItem value="active">已上架</SelectItem>
                <SelectItem value="error">失败</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>商品信息</TableHead>
                <TableHead>店铺</TableHead>
                <TableHead>价格</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>来源</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    加载中...
                  </TableCell>
                </TableRow>
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    暂无商品，点击「添加商品」开始上传
                  </TableCell>
                </TableRow>
              ) : (
                products.map((p) => {
                  const status = STATUS_MAP[p.status] || STATUS_MAP.draft;
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {p.images?.[0] ? (
                            <img src={p.images[0]} alt="" className="w-10 h-10 rounded object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded bg-muted flex items-center justify-center text-muted-foreground text-xs">
                              无图
                            </div>
                          )}
                          <div>
                            <div className="font-medium text-sm line-clamp-1">{p.title}</div>
                            <div className="text-xs text-muted-foreground">{p.offerId}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{p.shop.shopName}</TableCell>
                      <TableCell className="text-sm font-medium">{p.price} ₽</TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                        {p.errorMessage && (
                          <div className="text-xs text-red-500 mt-1 line-clamp-1" title={p.errorMessage}>
                            {p.errorMessage}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {p.source === "manual" ? "手动" : p.source === "follow" ? "跟卖" : "批量"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {p.ozonProductId && (
                            <Button variant="ghost" size="icon" title="在Ozon查看">
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          )}
                          {(p.status === "error" || p.status === "draft") && (
                            <Button variant="ghost" size="icon" title="重新上传" onClick={() => handleReupload(p.id)}>
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" title="删除" onClick={() => handleDelete(p.id)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
