export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* 左侧品牌区 */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-indigo-800 items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        <div className="relative z-10 text-center px-8">
          <div className="mb-6">
            <div className="w-20 h-20 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">🛒</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">Ozon 智能上品工具</h1>
          <p className="text-xl text-blue-100">解放双手，让赚钱更轻松</p>
          <div className="mt-8 grid grid-cols-3 gap-4 max-w-md mx-auto">
            {[
              { title: "一键跟卖", desc: "快速采集上架" },
              { title: "智能上品", desc: "AI辅助优化" },
              { title: "全链路管理", desc: "订单物流追踪" },
            ].map((item) => (
              <div key={item.title} className="bg-white/10 backdrop-blur rounded-xl p-4">
                <div className="text-white font-semibold text-sm">{item.title}</div>
                <div className="text-blue-200 text-xs mt-1">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* 右侧表单区 */}
      <div className="flex-1 flex items-center justify-center bg-background p-8">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
