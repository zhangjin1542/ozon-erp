"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Link2, CheckCircle, XCircle, Trash2, RefreshCw, Store, Package, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

interface Shop {
  id: string;
  shopName: string;
  ozonShopId: string;
  status: string;
  syncedAt: string | null;
  createdAt: string;
  _count?: { products: number; orders: number };
}

export default function ShopsPage() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ shopName: "", clientId: "", apiKey: "" });
  const [submitting, setSubmitting] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  const fetchShops = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/shops");
    const data = await res.json();
    if (data.success) setShops(data.data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchShops(); }, [fetchShops]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.shopName || !form.clientId || !form.apiKey) {
      toast.error("请填写完整信息");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("店铺授权成功");
        setShowForm(false);
        setForm({ shopName: "", clientId: "", apiKey: "" });
        fetchShops();
      } else {
        toast.error(data.error || "授权失败");
      }
    } catch {
      toast.error("网络错误");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTest(id: string) {
    setTestingId(id);
    try {
      const res = await fetch(`/api/shops/${id}`, { method: "PUT" });
      const data = await res.json();
      if (data.success && data.data.connected) {
        toast.success("API连接正常");
      } else {
        toast.error("API连接失败");
      }
    } catch {
      toast.error("检测失败");
    } finally {
      setTestingId(null);
      fetchShops();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("确定要删除这个店铺吗？相关商品和订单数据将保留。")) return;
    const res = await fetch(`/api/shops/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      toast.success("已删除");
      fetchShops();
    } else {
      toast.error(data.error || "删除失败");
    }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">店铺管理</h1>
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogTrigger className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2">
            <Plus className="mr-2 h-4 w-4" />
            绑定店铺
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>绑定 Ozon 店铺</DialogTitle>
              <DialogDescription>输入Ozon Seller API凭证进行授权</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="shopName">店铺名称</Label>
                <Input
                  id="shopName"
                  placeholder="用于区分多个店铺"
                  value={form.shopName}
                  onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientId">Client ID</Label>
                <Input
                  id="clientId"
                  placeholder="从 Ozon Seller API 获取"
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="apiKey">API Key</Label>
                <Input
                  id="apiKey"
                  type="password"
                  placeholder="从 Ozon Seller API 获取"
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                <Link2 className="mr-2 h-4 w-4" />
                {submitting ? "验证中..." : "验证并绑定"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* 店铺列表 */}
      {loading ? (
        <div className="grid gap-4 animate-pulse">
          <div className="h-32 bg-muted rounded-xl" />
        </div>
      ) : shops.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Store className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="mb-2">暂无绑定店铺</p>
            <p className="text-sm">点击「绑定店铺」开始，需要 Ozon 卖家账号的 API 凭证</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shops.map((shop) => (
            <Card key={shop.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Store className="h-4 w-4 text-primary" />
                    {shop.shopName}
                  </CardTitle>
                  <Badge variant={shop.status === "active" ? "default" : shop.status === "error" ? "destructive" : "secondary"}>
                    {shop.status === "active" ? "已连接" : shop.status === "error" ? "异常" : "未激活"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-muted-foreground">Ozon ID</div>
                  <div className="text-right font-mono text-xs">{shop.ozonShopId || "-"}</div>
                  <div className="text-muted-foreground">同步时间</div>
                  <div className="text-right text-xs">
                    {shop.syncedAt ? new Date(shop.syncedAt).toLocaleString("zh-CN") : "未同步"}
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => handleTest(shop.id)} disabled={testingId === shop.id}>
                    <RefreshCw className={`mr-1 h-3 w-3 ${testingId === shop.id ? "animate-spin" : ""}`} />
                    {testingId === shop.id ? "检测中" : "检测"}
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1 text-red-500 hover:text-red-600" onClick={() => handleDelete(shop.id)}>
                    <Trash2 className="mr-1 h-3 w-3" />
                    删除
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
