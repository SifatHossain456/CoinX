import { Navbar } from "@/components/Navbar";
import { GlobalStats } from "@/components/GlobalStats";
import { VaultPanel } from "@/components/VaultPanel";
import { LiquidationPanel } from "@/components/LiquidationPanel";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#060408]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        {/* Hero Section */}
        <div className="flex flex-col items-center text-center mb-12 animate-slideUp">
          {/* Animated badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-amber-500/30 bg-amber-500/10 text-xs text-amber-400 font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse inline-block" />
            Mint XUSD &middot; Collateralized Debt Protocol &middot; Base Sepolia
          </div>

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight mb-4">
            <span className="text-white">Mint Stablecoins.</span>
            <br />
            <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-200 bg-clip-text text-transparent">
              Keep Your WETH.
            </span>
          </h1>

          <p className="text-lg text-slate-400 max-w-2xl leading-relaxed">
            Lock WETH as collateral. Mint XUSD stablecoin at 150%+ ratio.
            <br className="hidden md:block" />
            Repay anytime to reclaim your collateral.
          </p>

          {/* Key stats pills */}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <div className="px-4 py-2 rounded-full bg-[#13101a] border border-amber-900/30 text-sm text-slate-400">
              <span className="text-amber-400 font-semibold">150%</span> Min Collateral
            </div>
            <div className="px-4 py-2 rounded-full bg-[#13101a] border border-amber-900/30 text-sm text-slate-400">
              <span className="text-amber-400 font-semibold">0%</span> Interest Rate
            </div>
            <div className="px-4 py-2 rounded-full bg-[#13101a] border border-amber-900/30 text-sm text-slate-400">
              <span className="text-amber-400 font-semibold">1M</span> XUSD Ceiling
            </div>
            <div className="px-4 py-2 rounded-full bg-[#13101a] border border-amber-900/30 text-sm text-slate-400">
              <span className="text-amber-400 font-semibold">5%</span> Liquidation Bonus
            </div>
          </div>
        </div>

        {/* Global Stats */}
        <div className="mb-6 animate-fadeIn">
          <GlobalStats />
        </div>

        {/* Vault Panel */}
        <div className="mb-6 animate-fadeIn">
          <VaultPanel />
        </div>

        {/* Liquidation Panel */}
        <div className="mb-12 animate-fadeIn">
          <LiquidationPanel />
        </div>

        {/* Protocol Mechanics */}
        <div className="w-full rounded-2xl border border-amber-900/30 bg-[#0d0b10] overflow-hidden">
          <div className="px-6 py-4 border-b border-amber-900/20">
            <h2 className="text-sm font-semibold text-amber-500/80 uppercase tracking-widest">
              How CoinX Works
            </h2>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: "01",
                title: "Deposit WETH",
                desc: "Lock collateral into your CDP vault. More collateral = more XUSD you can mint.",
                color: "from-amber-500/20 to-amber-600/10",
                border: "border-amber-500/20",
              },
              {
                step: "02",
                title: "Mint XUSD",
                desc: "Create XUSD stablecoin against your WETH. Maintain at least 150% collateral ratio.",
                color: "from-amber-400/20 to-amber-500/10",
                border: "border-amber-400/20",
              },
              {
                step: "03",
                title: "Monitor Ratio",
                desc: "Keep ratio above 150% to stay safe. Below 110% makes your vault liquidatable.",
                color: "from-yellow-500/20 to-yellow-600/10",
                border: "border-yellow-500/20",
              },
              {
                step: "04",
                title: "Repay & Reclaim",
                desc: "Burn XUSD to reduce debt anytime. Repay fully to withdraw all your WETH.",
                color: "from-emerald-500/20 to-emerald-600/10",
                border: "border-emerald-500/20",
              },
            ].map((item) => (
              <div
                key={item.step}
                className={`rounded-xl p-4 bg-gradient-to-br ${item.color} border ${item.border} flex flex-col gap-3`}
              >
                <div className="text-3xl font-black text-amber-500/30">{item.step}</div>
                <div className="text-base font-bold text-white">{item.title}</div>
                <div className="text-sm text-slate-400 leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <div className="text-xs text-slate-700">
            CoinX &mdash; CDP Stablecoin Protocol on Base Sepolia &middot; For educational/demo purposes only
          </div>
        </div>
      </main>
    </div>
  );
}
