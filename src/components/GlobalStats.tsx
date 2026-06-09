"use client";

import React from "react";
import { useGlobalStats } from "@/hooks/useCoinX";
import { fmtUSD, fmtWETH, fmtXUSD, fmtEthPrice, fmtRatio } from "@/lib/utils";

export function GlobalStats() {
  const { data } = useGlobalStats();

  const totalCollateral = (data as readonly bigint[] | undefined)?.[0] ?? 0n;
  const totalCollateralUSD = (data as readonly bigint[] | undefined)?.[1] ?? 0n;
  const totalDebt = (data as readonly bigint[] | undefined)?.[2] ?? 0n;
  const debtCeiling = (data as readonly bigint[] | undefined)?.[3] ?? 1_000_000n * 10n ** 18n;
  const utilizationBps = (data as readonly bigint[] | undefined)?.[4] ?? 0n;
  const ethPrice = (data as readonly bigint[] | undefined)?.[5] ?? 0n;
  const globalRatio = (data as readonly bigint[] | undefined)?.[6] ?? 0n;

  const utilizationPct = Number(utilizationBps) / 100;
  const barWidth = Math.min(utilizationPct, 100);

  return (
    <div className="w-full rounded-2xl border border-amber-900/30 bg-[#0d0b10] overflow-hidden">
      <div className="px-6 py-4 border-b border-amber-900/20 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-amber-500/80 uppercase tracking-widest">
          Protocol Overview
        </h2>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-slate-500">Live</span>
        </div>
      </div>

      <div className="p-6 grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* ETH Price */}
        <div className="col-span-1 bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-1">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide">ETH Price</div>
          <div className="text-2xl font-bold text-amber-400">
            {ethPrice > 0n ? fmtEthPrice(ethPrice) : "—"}
          </div>
          <div className="text-xs text-slate-600">Oracle price</div>
        </div>

        {/* Total Collateral */}
        <div className="col-span-1 bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-1">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide">Total Collateral</div>
          <div className="text-xl font-bold text-white">
            {fmtWETH(totalCollateral, 2)}
          </div>
          <div className="text-xs text-amber-600">
            {totalCollateralUSD > 0n ? fmtUSD(totalCollateralUSD, 0) : "$0"}
          </div>
        </div>

        {/* Total XUSD */}
        <div className="col-span-1 bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-1">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide">XUSD Supply</div>
          <div className="text-xl font-bold text-white">
            {fmtXUSD(totalDebt, 0)}
          </div>
          <div className="text-xs text-slate-600">Minted stablecoin</div>
        </div>

        {/* Global Ratio */}
        <div className="col-span-1 bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-1">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide">Global Ratio</div>
          <div className="text-xl font-bold text-emerald-400">
            {totalDebt > 0n ? fmtRatio(globalRatio) : "∞"}
          </div>
          <div className="text-xs text-slate-600">Min: 150%</div>
        </div>

        {/* Debt Ceiling Utilization */}
        <div className="col-span-2 md:col-span-1 bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-2">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide">Debt Ceiling</div>
          <div className="flex items-end justify-between">
            <div className="text-xl font-bold text-white">
              {utilizationPct.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-600">
              {fmtXUSD(totalDebt, 0)} / 1M
            </div>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-[#1a1520] rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${barWidth}%`,
                background:
                  barWidth > 80
                    ? "linear-gradient(90deg, #f59e0b, #ef4444)"
                    : "linear-gradient(90deg, #f59e0b, #fbbf24)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
