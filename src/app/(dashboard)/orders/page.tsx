"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { Search, Truck, RefreshCw, Package, Eye } from "lucide-react";
import { toast } from "sonner";

const ORDER_STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  awaiting_packing: { label: "等待备货", variant: "destructive" },
  ready_to_ship: { label: "准备发货", variant: "secondary" },
  shipped: { label: "已发货", variant: "default" },
  delivered: { label: "已签收", variant: "outline" },
  cancelled: { label: "已取消", variant: "outline" },
};

interface OrderItem {
  name: string;
  quantity: number;
  price: string;
}

interface Order {
  id: string;
  ozonOrderId: string;
  orderNumber: string;
  postingNumber?: string;
  status: string;
  buyerName?: string;
  totalAmount?: string;
  trackingNumber?: string;
  logisticsProvider?: string;
  ozonCreatedAt: string;
  shippedAt?: string;
  shop: { shopName: string };
  items: OrderItem[];
}

interface StatusCount {
  status: string;
  count: number;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusCounts, setStatusCounts] = useState<StatusCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [shipForm, setShipForm] = useState({ trackingNumber: "", logisticsProvider: "" });
  const [shipping, setShipping] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
    const res = await fetch(`/api/orders?${params}`);
    const data = await res.json();
    if (data.success) {
      setOrders(data.data.orders);
      setStatusCounts(data.data.statusCounts || []);
    }
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function handleSync() {
    setSyncing(true);
    toast.info("正在从Ozon同步订单...");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (data.success) {
      toast.success(`同步完成，共 ${data.data.syncedCount} 条订单`);
      fetchOrders();
    } else {
      toast.error(data.error || "同步失败");
    }
    setSyncing(false);
  }

  async function handleShip(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrder || !shipForm.trackingNumber) {
      toast.error("请输入物流单号");
      return;
    }
    setShipping(true);
    const res = await fetch(`/api/orders/${selectedOrder.id}/ship`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(shipForm),
    });
    const data = await res.json();
    if (data.success) {
      toast.success("发货成功！物流信息已回传Ozon");
      setSelectedOrder(null);
      setShipForm({ trackingNumber: "", logisticsProvider: "" });
      fetchOrders();
    } else {
      toast.error(data.error || "发货失败");
    }
    setShipping(false);
  }

  function formatDate(dateStr?: string) {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleString("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getStatusCount(status: string) {
    return statusCounts.find((s) => s.status === status)?.count || 0;
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">订单管理</h1>
        <Button onClick={handleSync} disabled={syncing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "同步中..." : "同步订单"}
        </Button>
      </div>

      {/* 状态统计 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { status: "awaiting_packing", label: "待备货", color: "text-red-600", bg: "bg-red-50 dark:bg-red-950" },
          { status: "ready_to_ship", label: "待发货", color: "text-orange-600", bg: "bg-orange-50 dark:bg-orange-950" },
          { status: "shipped", label: "已发货", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950" },
          { status: "delivered", label: "已签收", color: "text-green-600", bg: "bg-green-50 dark:bg-green-950" },
          { status: "cancelled", label: "已取消", color: "text-slate-600", bg: "bg-slate-50 dark:bg-slate-950" },
        ].map((item) => (
          <button
            key={item.status}
            onClick={() => setStatusFilter(statusFilter === item.status ? "" : item.status)}
            className={`rounded-xl border p-3 text-left transition-colors hover:border-primary ${
              statusFilter === item.status ? "border-primary bg-primary/5" : ""
            }`}
          >
            <div className="text-xs text-muted-foreground mb-1">{item.label}</div>
            <div className={`text-xl font-bold ${item.color}`}>{getStatusCount(item.status)}</div>
          </button>
        ))}
      </div>

      {/* 搜索栏 */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索订单号..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchOrders()}
              />
            </div>
            <Select value={statusFilter || "all"} onValueChange={(v) => setStatusFilter((v || "") === "all" ? "" : (v || ""))}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="awaiting_packing">等待备货</SelectItem>
                <SelectItem value="ready_to_ship">准备发货</SelectItem>
                <SelectItem value="shipped">已发货</SelectItem>
                <SelectItem value="delivered">已签收</SelectItem>
                <SelectItem value="cancelled">已取消</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>订单号</TableHead>
                <TableHead>商品</TableHead>
                <TableHead>金额</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>下单时间</TableHead>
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
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    暂无订单，点击「同步订单」从Ozon拉取
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => {
                  const status = ORDER_STATUS_MAP[order.status] || { label: order.status, variant: "outline" as const };
                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <div className="font-medium text-sm">{order.orderNumber}</div>
                        <div className="text-xs text-muted-foreground">{order.shop.shopName}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm line-clamp-1">
                          {order.items?.map((i) => `${i.name} x${i.quantity}`).join(", ") || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-medium">{order.totalAmount} ₽</TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                        {order.trackingNumber && (
                          <div className="text-xs text-muted-foreground mt-1">{order.trackingNumber}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(order.ozonCreatedAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="查看详情"
                            onClick={() => setSelectedOrder(order)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {(order.status === "awaiting_packing" || order.status === "ready_to_ship") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="发货"
                              onClick={() => setSelectedOrder(order)}
                            >
                              <Truck className="h-4 w-4 text-blue-600" />
                            </Button>
                          )}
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

      {/* 订单详情/发货弹窗 */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>订单详情</DialogTitle>
            <DialogDescription>{selectedOrder?.orderNumber}</DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-muted-foreground">状态</div>
                  <Badge variant={ORDER_STATUS_MAP[selectedOrder.status]?.variant}>
                    {ORDER_STATUS_MAP[selectedOrder.status]?.label}
                  </Badge>
                </div>
                <div>
                  <div className="text-muted-foreground">金额</div>
                  <div className="font-medium">{selectedOrder.totalAmount} ₽</div>
                </div>
                <div>
                  <div className="text-muted-foreground">下单时间</div>
                  <div>{formatDate(selectedOrder.ozonCreatedAt)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">店铺</div>
                  <div>{selectedOrder.shop.shopName}</div>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium mb-2">商品清单</div>
                <div className="space-y-1">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm py-1 border-b last:border-0">
                      <span>{item.name} x{item.quantity}</span>
                      <span className="text-muted-foreground">{item.price} ₽</span>
                    </div>
                  ))}
                </div>
              </div>

              {(selectedOrder.status === "awaiting_packing" || selectedOrder.status === "ready_to_ship") && (
                <form onSubmit={handleShip} className="space-y-3 border-t pt-4">
                  <div className="text-sm font-medium">标记发货</div>
                  <div className="space-y-2">
                    <Label htmlFor="tracking">物流单号 *</Label>
                    <Input
                      id="tracking"
                      placeholder="输入物流追踪号"
                      value={shipForm.trackingNumber}
                      onChange={(e) => setShipForm({ ...shipForm, trackingNumber: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="provider">物流商</Label>
                    <Input
                      id="provider"
                      placeholder="如：中国邮政、菜鸟"
                      value={shipForm.logisticsProvider}
                      onChange={(e) => setShipForm({ ...shipForm, logisticsProvider: e.target.value })}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={shipping}>
                    <Truck className="mr-2 h-4 w-4" />
                    {shipping ? "发货中..." : "确认发货并回传Ozon"}
                  </Button>
                </form>
              )}

              {selectedOrder.trackingNumber && (
                <div className="border-t pt-4">
                  <div className="text-sm text-muted-foreground">物流信息</div>
                  <div className="text-sm font-medium mt-1">{selectedOrder.trackingNumber}</div>
                  {selectedOrder.logisticsProvider && (
                    <div className="text-xs text-muted-foreground">{selectedOrder.logisticsProvider}</div>
                  )}
                  {selectedOrder.shippedAt && (
                    <div className="text-xs text-muted-foreground mt-1">
                      发货时间：{formatDate(selectedOrder.shippedAt)}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
