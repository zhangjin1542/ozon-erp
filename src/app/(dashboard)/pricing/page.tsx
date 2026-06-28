"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Calculator } from "lucide-react";

export default function PricingPage() {
  const [cost, setCost] = useState<number>(0);        // 人民币成本
  const [logistics, setLogistics] = useState<number>(0);
  const [packaging, setPackaging] = useState<number>(0);
  const [other, setOther] = useState<number>(0);
  const [profitRate, setProfitRate] = useState<number>(30);
  const [exchangeRate, setExchangeRate] = useState<number>(12.5);
  const [commissionRate, setCommissionRate] = useState<number>(15);

  const totalCost = cost + logistics + packaging + other;
  const rubCost = totalCost * exchangeRate;
  const sellingPriceRub = rubCost / (1 - commissionRate / 100 - profitRate / 100);
  const sellingPriceCny = sellingPriceRub / exchangeRate;
  const profit = sellingPriceRub - rubCost - sellingPriceRub * (commissionRate / 100);
  const profitCny = profit / exchangeRate;

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">定价工具</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            利润计算器
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>商品成本 (¥)</Label>
                <Input
                  type="number"
                  placeholder="1688/拼多多进货价"
                  value={cost || ""}
                  onChange={(e) => setCost(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>物流费用 (¥)</Label>
                <Input
                  type="number"
                  placeholder="国际运费"
                  value={logistics || ""}
                  onChange={(e) => setLogistics(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>包装费用 (¥)</Label>
                <Input
                  type="number"
                  placeholder="打包材料费"
                  value={packaging || ""}
                  onChange={(e) => setPackaging(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>其他费用 (¥)</Label>
                <Input
                  type="number"
                  placeholder="贴标、服务费等"
                  value={other || ""}
                  onChange={(e) => setOther(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>目标利润率 (%)</Label>
                <Input
                  type="number"
                  value={profitRate || ""}
                  onChange={(e) => setProfitRate(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>汇率 (1 CNY = ? RUB)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={exchangeRate || ""}
                  onChange={(e) => setExchangeRate(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>Ozon 佣金率 (%)</Label>
                <Input
                  type="number"
                  value={commissionRate || ""}
                  onChange={(e) => setCommissionRate(Number(e.target.value))}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">计算结果</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-lg border p-4">
              <div className="text-xs text-muted-foreground mb-1">总成本</div>
              <div className="text-lg font-bold">¥{totalCost.toFixed(2)}</div>
              <div className="text-xs text-muted-foreground">{rubCost.toFixed(0)} ₽</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-xs text-muted-foreground mb-1">建议售价</div>
              <div className="text-lg font-bold text-green-600">{sellingPriceRub.toFixed(0)} ₽</div>
              <div className="text-xs text-muted-foreground">≈ ¥{sellingPriceCny.toFixed(2)}</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-xs text-muted-foreground mb-1">每单利润</div>
              <div className="text-lg font-bold text-blue-600">¥{profitCny.toFixed(2)}</div>
              <div className="text-xs text-muted-foreground">{profit.toFixed(0)} ₽</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-xs text-muted-foreground mb-1">实际利润率</div>
              <div className="text-lg font-bold text-orange-600">
                {sellingPriceRub > 0 ? ((profit / sellingPriceRub) * 100).toFixed(1) : 0}%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
