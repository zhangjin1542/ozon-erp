"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DollarSign,
  ShoppingCart,
  Package,
  Store,
  TrendingUp,
  TrendingDown,
  Clock,
  ArrowRight,
  Crown,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface DashboardData {
  todaySales: number;
  monthSales: number;
  lastMonthSales: number;
  todayOrders: number;
  pendingOrders: number;
  shopCount: number;
}

interface AnalyticsData {
  salesTrend: { date: string; amount: number }[];
  statusDistribution: { status: string; count: number }[];
  productStats: { status: string; count: number }[];
  shopAnalytics: {
    shopId: string;
    shopName: string;
    orderCount: number;
    productCount: number;
    totalSales: number;
  }[];
}

interface MembershipData {
  plan: string;
  expiresAt: string | null;
  isActive: boolean;
  daysRemaining: number;
  features: {
    maxShops: number;
    maxProducts: number;
    analytics: boolean;
  };
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  awaiting_packing: "等待备货",
  ready_to_ship: "准备发货",
  shipped: "已发货",
  delivered: "已签收",
  cancelled: "已取消",
};

const PIE_COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444"];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>({
    todaySales: 0, monthSales: 0, lastMonthSales: 0,
    todayOrders: 0, pendingOrders: 0, shopCount: 0,
  });
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [membership, setMembership] = useState<MembershipData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [dashRes, analyticsRes, memberRes] = await Promise.all([
        fetch("/api/dashboard"),
        fetch("/api/analytics"),
        fetch("/api/membership"),
      ]);
      const dashData = await dashRes.json();
      const analyticsData = await analyticsRes.json();
      const memberData = await memberRes.json();

      if (dashData.success) setData(dashData.data);
      if (analyticsData.success) setAnalytics(analyticsData.data);
      if (memberData.success) setMembership(memberData.data);
      setLoading(false);
    }
    load();
  }, []);

  const stats = [
    { title: "今日销售额", value: `¥${data.todaySales.toLocaleString()}`, icon: DollarSign, color: "text-green-600", bg: "bg-green-50 dark:bg-green-950" },
    { title: "本月销售额", value: `¥${data.monthSales.toLocaleString()}`, icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950" },
    { title: "上月销售额", value: `¥${data.lastMonthSales.toLocaleString()}`, icon: TrendingDown, color: "text-slate-600", bg: "bg-slate-50 dark:bg-slate-950" },
    { title: "今日订单", value: data.todayOrders.toString(), icon: ShoppingCart, color: "text-orange-600", bg: "bg-orange-50 dark:bg-orange-950" },
    { title: "等待备货", value: data.pendingOrders.toString(), icon: Clock, color: "text-red-600", bg: "bg-red-50 dark:bg-red-950" },
    { title: "店铺", value: data.shopCount.toString(), icon: Store, color: "text-purple-600", bg: "bg-purple-50 dark:bg-purple-950" },
  ];

  const phases = [
    { title: "开店前", subtitle: "了解市场和开店", steps: ["俄罗斯市场", "开店入驻"] },
    { title: "出单前", subtitle: "做好运营快速出单", steps: ["数据选品", "产品定价", "上传产品", "产品评测"] },
    { title: "出单后", subtitle: "分析优化爆单大卖", steps: ["物流发货", "分析优化", "爆单大卖"] },
  ];

  const quickLinks = [
    { label: "OZON卖家后台", icon: "🏪" }, { label: "OZON商城", icon: "🛒" },
    { label: "中国馆", icon: "🇨🇳" }, { label: "类目佣金", icon: "💰" },
    { label: "OZON物流", icon: "🚚" }, { label: "知识库", icon: "📚" },
    { label: "卖家大学", icon: "🎓" }, { label: "翻译工具", icon: "🌐" },
  ];

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 bg-muted rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl">
      {/* 会员状态栏 */}
      {membership && (
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 border-amber-200 dark:border-amber-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className={`h-5 w-5 ${membership.plan !== "free" ? "text-amber-500" : "text-muted-foreground"}`} />
              <div>
                <span className="font-medium">
                  {membership.plan === "free" ? "免费用户" : membership.plan === "monthly" ? "月卡会员" : "年卡会员"}
                </span>
                {membership.plan !== "free" && membership.daysRemaining > 0 && (
                  <span className="text-sm text-muted-foreground ml-2">
                    剩余 {membership.daysRemaining} 天
                  </span>
                )}
              </div>
            </div>
            {membership.plan === "free" && (
              <Button size="sm" variant="outline" className="border-amber-500 text-amber-600 hover:bg-amber-50">
                升级会员
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* 数据卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-muted-foreground">{stat.title}</span>
                  <div className={`p-1.5 rounded-lg ${stat.bg}`}>
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </div>
                <div className="text-xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 图表区 */}
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 销售趋势 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">近30天销售额趋势</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={analytics.salesTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => v.slice(5)}
                    className="text-muted-foreground"
                  />
                  <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{ borderRadius: "8px", border: "1px solid #e2e8f0" }}
                    formatter={(value) => [`¥${Number(value).toLocaleString()}`, "销售额"]}
                  />
                  <Line type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 订单状态分布 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">订单状态分布</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <ResponsiveContainer width="55%" height={220}>
                <PieChart>
                  <Pie
                    data={analytics.statusDistribution}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={50}
                  >
                    {analytics.statusDistribution.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [value, ORDER_STATUS_LABELS[String(name)] || String(name)]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 text-sm">
                {analytics.statusDistribution.map((item, i) => (
                  <div key={item.status} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                    <span className="text-muted-foreground">{ORDER_STATUS_LABELS[item.status] || item.status}</span>
                    <span className="font-medium ml-auto">{item.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 运营流程 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">运营流程</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {phases.map((phase, idx) => (
              <div key={phase.title} className="relative">
                {idx < phases.length - 1 && (
                  <div className="hidden md:block absolute top-6 -right-3 z-10">
                    <ArrowRight className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                <div className="rounded-xl border p-4 h-full">
                  <Badge variant="secondary" className="mb-2">{phase.title}</Badge>
                  <p className="text-sm text-muted-foreground mb-3">{phase.subtitle}</p>
                  <div className="space-y-1.5">
                    {phase.steps.map((step, si) => (
                      <div key={step} className="flex items-center gap-2 text-sm">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-medium">
                          {idx * 2 + si + 1}
                        </span>
                        {step}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 快捷入口 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">快捷入口</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
            {quickLinks.map((link) => (
              <button
                key={link.label}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-accent transition-colors"
              >
                <span className="text-2xl">{link.icon}</span>
                <span className="text-xs text-muted-foreground text-center leading-tight">{link.label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
