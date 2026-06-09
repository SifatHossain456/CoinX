"use client";

import React, { useState } from "react";
import { useAccount } from "wagmi";
import { useReadContract } from "wagmi";
import { VAULT_ADDRESS, VAULT_ABI, LIQUIDATION_RATIO } from "@/lib/contracts";
import { useLiquidate } from "@/hooks/useCoinX";
import { fmtRatio, fmtWETH, fmtXUSD, ratioColor, ratioRisk, fmtUSD } from "@/lib/utils";
import { useEthPrice } from "@/hooks/useCoinX";

function isValidAddress(addr: string): addr is `0x${string}` {
  return /^0x[0-9a-fA-F]{40}$/.test(addr);
}

export function LiquidationPanel() {
  const { address } = useAccount();
  const [targetAddress, setTargetAddress] = useState("");
  const [checkedAddress, setCheckedAddress] = useState<`0x${string}` | null>(null);
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { data: vaultData } = useReadContract({
    address: VAULT_ADDRESS,
    abi: VAULT_ABI,
    functionName: "getVaultInfo",
    args: checkedAddress ? [checkedAddress] : undefined,
    query: {
      enabled: !!checkedAddress,
      refetchInterval: 5000,
    },
  });

  const { data: ethPrice } = useEthPrice();
  const price = ethPrice ?? 0n;

  const vaultArr = vaultData as readonly unknown[] | undefined;
  const collateral = (vaultArr?.[0] as bigint) ?? 0n;
  const debt = (vaultArr?.[1] as bigint) ?? 0n;
  const ratio = (vaultArr?.[2] as bigint) ?? 0n;
  const collateralUSD = (vaultArr?.[3] as bigint) ?? 0n;
  const isLiquidatable = (vaultArr?.[5] as boolean) ?? false;
  const exists = (vaultArr?.[6] as boolean) ?? false;

  // Calculate liquidation reward
  const debtInETH = price > 0n && debt > 0n ? (debt * BigInt(1e18)) / price : 0n;
  const bonus = (debtInETH * 5n) / 100n;
  const collateralToSeize = debtInETH + bonus > collateral ? collateral : debtInETH + bonus;
  const bonusUSD = price > 0n ? (bonus * price) / BigInt(1e18) : 0n;

  const { liquidate } = useLiquidate();

  function handleCheck() {
    if (isValidAddress(targetAddress)) {
      setCheckedAddress(targetAddress as `0x${string}`);
      setTxStatus(null);
    }
  }

  async function handleLiquidate() {
    if (!address || !checkedAddress) return;
    setIsLoading(true);
    setTxStatus("Liquidating vault...");
    try {
      await liquidate(checkedAddress);
      setTxStatus("Vault liquidated successfully!");
      setCheckedAddress(null);
      setTargetAddress("");
    } catch (err: unknown) {
      const error = err as Error;
      setTxStatus("Error: " + (error?.message?.slice(0, 80) ?? "Unknown error"));
    } finally {
      setIsLoading(false);
    }
  }

  const rColor = ratio > 0n ? ratioColor(ratio) : "text-slate-500";
  const rRisk = ratio > 0n ? ratioRisk(ratio) : "—";

  return (
    <div id="liquidate" className="w-full rounded-2xl border border-amber-900/30 bg-[#0d0b10] overflow-hidden">
      <div className="px-6 py-4 border-b border-amber-900/20">
        <h2 className="text-sm font-semibold text-amber-500/80 uppercase tracking-widest">
          Liquidation Portal
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Repay another vault&apos;s debt and earn a 5% collateral bonus.
        </p>
      </div>

      <div className="p-6 flex flex-col gap-5">
        {/* How it works */}
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[160px] bg-[#13101a] rounded-xl p-3 border border-amber-900/20">
            <div className="text-xs text-amber-500 font-semibold mb-1">Liquidation Threshold</div>
            <div className="text-xl font-bold text-white">&lt; 110%</div>
            <div className="text-xs text-slate-600">Ratio required</div>
          </div>
          <div className="flex-1 min-w-[160px] bg-[#13101a] rounded-xl p-3 border border-amber-900/20">
            <div className="text-xs text-amber-500 font-semibold mb-1">Liquidator Bonus</div>
            <div className="text-xl font-bold text-emerald-400">+5%</div>
            <div className="text-xs text-slate-600">Extra collateral</div>
          </div>
          <div className="flex-1 min-w-[160px] bg-[#13101a] rounded-xl p-3 border border-amber-900/20">
            <div className="text-xs text-amber-500 font-semibold mb-1">Process</div>
            <div className="text-sm font-semibold text-white">Repay → Seize</div>
            <div className="text-xs text-slate-600">Atomic transaction</div>
          </div>
        </div>

        {/* Address Input */}
        <div className="flex flex-col gap-2">
          <label className="text-xs text-slate-500">Vault Address to Check</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="0x..."
              value={targetAddress}
              onChange={(e) => setTargetAddress(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCheck()}
              className="flex-1 bg-[#0a0810] border border-amber-900/30 rounded-xl px-4 py-3 text-white text-sm font-mono placeholder-slate-700 focus:outline-none focus:border-amber-500/50 transition-colors"
            />
            <button
              onClick={handleCheck}
              disabled={!isValidAddress(targetAddress)}
              className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all ${
                isValidAddress(targetAddress)
                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30"
                  : "bg-[#13101a] text-slate-600 border border-amber-900/20 cursor-not-allowed"
              }`}
            >
              Check
            </button>
          </div>
        </div>

        {/* Vault Info */}
        {checkedAddress && vaultArr && (
          <div className="bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-500 font-mono">
                {checkedAddress.slice(0, 10)}...{checkedAddress.slice(-8)}
              </div>
              <div
                className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                  isLiquidatable
                    ? "bg-red-500/15 text-red-400 border-red-500/20"
                    : "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
                }`}
              >
                {isLiquidatable ? "Liquidatable" : rRisk}
              </div>
            </div>

            {!exists || debt === 0n ? (
              <div className="text-sm text-slate-500 text-center py-4">
                No active debt position found for this address.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <div className="text-xs text-slate-500 mb-0.5">Collateral</div>
                    <div className="text-sm font-semibold text-white">{fmtWETH(collateral, 4)}</div>
                    <div className="text-xs text-amber-600">{fmtUSD(collateralUSD, 2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-0.5">Debt</div>
                    <div className="text-sm font-semibold text-white">{fmtXUSD(debt, 2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-0.5">Ratio</div>
                    <div className={`text-sm font-bold ${rColor}`}>{fmtRatio(ratio)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-0.5">Status</div>
                    <div className={`text-sm font-semibold ${rColor}`}>{rRisk}</div>
                  </div>
                </div>

                {isLiquidatable && (
                  <div className="flex flex-col gap-3">
                    <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                      <div className="text-xs text-emerald-400 font-semibold mb-2">
                        Liquidation Reward Estimate
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500">You repay:</span>
                          <span className="ml-2 text-white font-semibold">{fmtXUSD(debt, 2)}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">You receive:</span>
                          <span className="ml-2 text-white font-semibold">{fmtWETH(collateralToSeize, 4)}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">5% bonus:</span>
                          <span className="ml-2 text-emerald-400 font-semibold">
                            {fmtWETH(bonus, 4)} ({fmtUSD(bonusUSD, 2)})
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handleLiquidate}
                      disabled={!address || isLoading}
                      className={`w-full py-4 rounded-xl font-bold text-sm transition-all ${
                        !address || isLoading
                          ? "bg-red-500/20 text-red-500/40 cursor-not-allowed"
                          : "bg-gradient-to-r from-red-600 to-red-500 text-white hover:from-red-500 hover:to-red-400 shadow-lg shadow-red-500/20 active:scale-[0.98]"
                      }`}
                    >
                      {isLoading ? "Liquidating..." : "Liquidate Vault"}
                    </button>
                  </div>
                )}

                {!isLiquidatable && debt > 0n && (
                  <div className="text-xs text-slate-500 text-center py-2 bg-[#0a0810] rounded-xl px-3">
                    This vault is above the liquidation threshold ({LIQUIDATION_RATIO.toString()}%) and cannot be liquidated.
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {txStatus && (
          <div
            className={`text-xs text-center px-3 py-2 rounded-lg ${
              txStatus.startsWith("Error")
                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
            }`}
          >
            {txStatus}
          </div>
        )}
      </div>
    </div>
  );
}
