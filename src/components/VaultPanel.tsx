"use client";

import React, { useState, useMemo } from "react";
import { useAccount } from "wagmi";
import {
  useVaultInfo,
  useTokenBalances,
  useEthPrice,
  useDepositCollateral,
  useWithdrawCollateral,
  useMintStable,
  useRepayStable,
  useApproveWETH,
  useFaucet,
} from "@/hooks/useCoinX";
import { VAULT_ADDRESS } from "@/lib/contracts";
import {
  fmtUSD,
  fmtWETH,
  fmtXUSD,
  fmtRatio,
  ratioColor,
  ratioRisk,
  calcRatio,
  calcMaxMint,
} from "@/lib/utils";

type TabId = "deposit" | "withdraw" | "mint" | "repay";

function parseInput(val: string): bigint {
  try {
    if (!val || isNaN(Number(val))) return 0n;
    const parts = val.split(".");
    const whole = BigInt(parts[0] || "0");
    let frac = 0n;
    if (parts[1]) {
      const truncated = parts[1].slice(0, 18).padEnd(18, "0");
      frac = BigInt(truncated);
    } else {
      frac = 0n;
    }
    return whole * 10n ** 18n + frac;
  } catch {
    return 0n;
  }
}

function RatioGauge({ ratio }: { ratio: bigint }) {
  const isInf =
    ratio >=
    BigInt(
      "0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
    );
  const numRatio = isInf ? 300 : Number(ratio);
  const clampedRatio = Math.min(Math.max(numRatio, 0), 300);

  // Map ratio to gauge position (0% to 100%)
  // 110% = danger zone start (left edge at ~20%), 150% = min (center at ~50%), 300% = safe (right edge 100%)
  const gaugePos = Math.min(((clampedRatio - 110) / (300 - 110)) * 100, 100);
  const isLiquidatable = !isInf && ratio < 110n;
  const isDanger = !isInf && ratio >= 110n && ratio < 120n;
  const isWarning = !isInf && ratio >= 120n && ratio < 150n;
  const isSafe = isInf || ratio >= 150n;

  let barColor = "#ef4444";
  if (isSafe) barColor = "#34d399";
  else if (isWarning) barColor = "#facc15";
  else if (isDanger) barColor = "#fb923c";

  return (
    <div className="w-full">
      {/* Gauge bar */}
      <div className="relative h-3 rounded-full bg-[#1a1520] overflow-hidden">
        {/* Danger zone marker */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-red-500/50"
          style={{ left: "0%" }}
        />
        {/* Min ratio marker */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-amber-500/50"
          style={{ left: "21%" }}
        />
        {/* Progress fill */}
        {!isLiquidatable && (
          <div
            className="absolute top-0 left-0 h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.max(gaugePos, 2)}%`,
              background: `linear-gradient(90deg, #ef4444, ${barColor})`,
            }}
          />
        )}
        {isLiquidatable && (
          <div className="absolute top-0 left-0 h-full w-full bg-red-500/30 animate-pulse" />
        )}
      </div>

      {/* Labels */}
      <div className="flex justify-between mt-1 text-[10px] text-slate-600">
        <span className="text-red-500">110%</span>
        <span className="text-amber-500">150% (min)</span>
        <span className="text-emerald-500">300%+</span>
      </div>
    </div>
  );
}

function PreviewRatio({
  label,
  newRatio,
}: {
  label: string;
  newRatio: bigint;
}) {
  const isInf =
    newRatio >=
    BigInt(
      "0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
    );
  if (isInf) {
    return (
      <div className="mt-3 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
        <span className="text-xs text-slate-400">{label}</span>
        <span className="text-sm font-bold text-emerald-400">∞ (No debt)</span>
      </div>
    );
  }
  const color = ratioColor(newRatio);
  const risk = ratioRisk(newRatio);
  const bgMap: Record<string, string> = {
    "text-emerald-400": "bg-emerald-500/10 border-emerald-500/20",
    "text-yellow-400": "bg-yellow-500/10 border-yellow-500/20",
    "text-orange-400": "bg-orange-500/10 border-orange-500/20",
    "text-red-500": "bg-red-500/10 border-red-500/20",
  };
  const bg = bgMap[color] || "bg-slate-500/10 border-slate-500/20";
  return (
    <div className={`mt-3 px-3 py-2 rounded-lg border flex items-center justify-between ${bg}`}>
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-sm font-bold ${color}`}>
        {fmtRatio(newRatio)} &mdash; {risk}
      </span>
    </div>
  );
}

export function VaultPanel() {
  const { address } = useAccount();
  const { data: vaultData, refetch: refetchVault } = useVaultInfo(address);
  const { wethBalance, xUSDBalance, wethAllowance, faucetUsed, refetch: refetchBalances } =
    useTokenBalances(address);
  const { data: ethPrice } = useEthPrice();
  const price = ethPrice ?? 0n;

  const [activeTab, setActiveTab] = useState<TabId>("deposit");
  const [inputVal, setInputVal] = useState("");
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const vaultArr = vaultData as readonly unknown[] | undefined;
  const collateral = (vaultArr?.[0] as bigint) ?? 0n;
  const debt = (vaultArr?.[1] as bigint) ?? 0n;
  const ratio = (vaultArr?.[2] as bigint) ?? BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
  const collateralUSD = (vaultArr?.[3] as bigint) ?? 0n;
  const maxMintableAmount = (vaultArr?.[4] as bigint) ?? 0n;
  const isLiquidatable = (vaultArr?.[5] as boolean) ?? false;

  const inputBigint = useMemo(() => parseInput(inputVal), [inputVal]);

  // Live ratio preview
  const previewRatio = useMemo((): bigint => {
    if (!inputVal || inputBigint === 0n) return ratio;
    if (activeTab === "deposit") {
      const newCollateral = collateral + inputBigint;
      return calcRatio(newCollateral, debt, price);
    }
    if (activeTab === "withdraw") {
      if (inputBigint > collateral) return 0n;
      const newCollateral = collateral - inputBigint;
      return calcRatio(newCollateral, debt, price);
    }
    if (activeTab === "mint") {
      const newDebt = debt + inputBigint;
      return calcRatio(collateral, newDebt, price);
    }
    if (activeTab === "repay") {
      if (inputBigint > debt) return BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
      const newDebt = debt - inputBigint;
      return calcRatio(collateral, newDebt, price);
    }
    return ratio;
  }, [inputVal, inputBigint, activeTab, collateral, debt, price, ratio]);

  const { depositCollateral } = useDepositCollateral();
  const { withdrawCollateral } = useWithdrawCollateral();
  const { mintStable } = useMintStable();
  const { repayStable } = useRepayStable();
  const { approveWETH } = useApproveWETH();
  const { claimFaucet } = useFaucet();

  const needsApproval = activeTab === "deposit" && wethAllowance < inputBigint && inputBigint > 0n;

  async function handleAction() {
    if (!address || !inputVal || inputBigint === 0n) return;
    setIsLoading(true);
    setTxStatus(null);
    try {
      if (activeTab === "deposit") {
        if (needsApproval) {
          setTxStatus("Approving WETH...");
          await approveWETH(inputBigint);
          setTxStatus("Depositing collateral...");
          await depositCollateral(inputBigint);
        } else {
          setTxStatus("Depositing collateral...");
          await depositCollateral(inputBigint);
        }
        setTxStatus("Deposited!");
      } else if (activeTab === "withdraw") {
        setTxStatus("Withdrawing collateral...");
        await withdrawCollateral(inputBigint);
        setTxStatus("Withdrawn!");
      } else if (activeTab === "mint") {
        setTxStatus("Minting XUSD...");
        await mintStable(inputBigint);
        setTxStatus("Minted!");
      } else if (activeTab === "repay") {
        setTxStatus("Repaying XUSD...");
        await repayStable(inputBigint);
        setTxStatus("Repaid!");
      }
      setInputVal("");
      await refetchVault();
      await refetchBalances();
    } catch (err: unknown) {
      const error = err as Error;
      setTxStatus("Error: " + (error?.message?.slice(0, 60) ?? "Unknown error"));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFaucet() {
    if (!address) return;
    setIsLoading(true);
    setTxStatus("Claiming 10 WETH...");
    try {
      await claimFaucet();
      setTxStatus("Claimed 10 WETH!");
      await refetchBalances();
    } catch (err: unknown) {
      const error = err as Error;
      setTxStatus("Error: " + (error?.message?.slice(0, 60) ?? "Unknown error"));
    } finally {
      setIsLoading(false);
    }
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "deposit", label: "Deposit" },
    { id: "withdraw", label: "Withdraw" },
    { id: "mint", label: "Mint XUSD" },
    { id: "repay", label: "Repay" },
  ];

  const isActionDisabled =
    !address || !inputVal || inputBigint === 0n || isLoading;

  if (!address) {
    return (
      <div className="w-full rounded-2xl border border-amber-900/30 bg-[#0d0b10] p-8 flex flex-col items-center justify-center gap-4 min-h-[280px]">
        <div className="text-4xl">🔒</div>
        <div className="text-lg font-semibold text-white">Connect Your Wallet</div>
        <div className="text-sm text-slate-500 text-center max-w-xs">
          Connect your wallet to manage your CDP vault, deposit collateral, and mint XUSD.
        </div>
      </div>
    );
  }

  const riskLabel = ratioRisk(ratio);
  const rColor = ratioColor(ratio);
  const riskBadgeMap: Record<string, string> = {
    Safe: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
    Warning: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
    Danger: "bg-orange-500/15 text-orange-400 border-orange-500/20",
    Liquidatable: "bg-red-500/15 text-red-400 border-red-500/20",
  };
  const riskBadge = riskBadgeMap[riskLabel] || "";

  return (
    <div className="w-full rounded-2xl border border-amber-900/30 bg-[#0d0b10] overflow-hidden">
      <div className="px-6 py-4 border-b border-amber-900/20 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-amber-500/80 uppercase tracking-widest">
          Your CDP Vault
        </h2>
        {address && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-600 font-mono">
              {address.slice(0, 6)}...{address.slice(-4)}
            </span>
          </div>
        )}
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* LEFT — Vault Status */}
        <div className="flex flex-col gap-5">
          {/* Balances Row */}
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">Wallet Balances</div>
            {!faucetUsed && (
              <button
                onClick={handleFaucet}
                disabled={isLoading}
                className="text-xs text-amber-400 border border-amber-400/30 rounded-lg px-3 py-1 hover:bg-amber-400/10 transition-all disabled:opacity-50"
              >
                Claim 10 WETH
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#13101a] rounded-xl p-3 border border-amber-900/20">
              <div className="text-xs text-slate-500 mb-1">WETH Balance</div>
              <div className="text-base font-semibold text-white">
                {fmtWETH(wethBalance, 4)}
              </div>
            </div>
            <div className="bg-[#13101a] rounded-xl p-3 border border-amber-900/20">
              <div className="text-xs text-slate-500 mb-1">XUSD Balance</div>
              <div className="text-base font-semibold text-white">
                {fmtXUSD(xUSDBalance, 2)}
              </div>
            </div>
          </div>

          {/* Vault Stats */}
          <div className="bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Vault Status</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${riskBadge}`}>
                {riskLabel}
              </span>
            </div>

            {/* Ratio Display */}
            <div className="flex items-end gap-3">
              <div>
                <div className="text-xs text-slate-500 mb-1">Collateral Ratio</div>
                <div className={`text-4xl font-bold ${rColor}`}>
                  {fmtRatio(ratio)}
                </div>
              </div>
              <div className="text-xs text-slate-600 pb-2">
                Min: 150%
                <br />
                Liq: 110%
              </div>
            </div>

            {/* Ratio Gauge */}
            <RatioGauge ratio={ratio} />

            {/* Collateral & Debt */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <div className="text-xs text-slate-500 mb-0.5">Collateral</div>
                <div className="text-sm font-semibold text-white">
                  {fmtWETH(collateral, 4)}
                </div>
                <div className="text-xs text-amber-600">
                  {fmtUSD(collateralUSD, 2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-0.5">Debt</div>
                <div className="text-sm font-semibold text-white">
                  {fmtXUSD(debt, 2)}
                </div>
                <div className="text-xs text-slate-600">
                  Max: {fmtXUSD(maxMintableAmount, 2)}
                </div>
              </div>
            </div>
          </div>

          {isLiquidatable && (
            <div className="rounded-xl p-3 bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              Warning: Your vault is below the liquidation threshold (110%). Add collateral or repay debt immediately to avoid liquidation.
            </div>
          )}
        </div>

        {/* RIGHT — Actions */}
        <div className="flex flex-col gap-4">
          {/* Tabs */}
          <div className="flex rounded-xl overflow-hidden border border-amber-900/30 bg-[#0a0810]">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setInputVal("");
                  setTxStatus(null);
                }}
                className={`flex-1 py-3 text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-amber-500/20 text-amber-400 border-b-2 border-amber-400"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-[#13101a] rounded-xl p-4 border border-amber-900/20 flex flex-col gap-4 flex-1">
            {/* Tab Header */}
            <div>
              {activeTab === "deposit" && (
                <div>
                  <div className="text-base font-semibold text-white mb-0.5">Deposit WETH</div>
                  <div className="text-xs text-slate-500">
                    Lock WETH as collateral to enable minting XUSD.
                  </div>
                </div>
              )}
              {activeTab === "withdraw" && (
                <div>
                  <div className="text-base font-semibold text-white mb-0.5">Withdraw WETH</div>
                  <div className="text-xs text-slate-500">
                    Remove collateral. Must maintain 150%+ ratio.
                  </div>
                </div>
              )}
              {activeTab === "mint" && (
                <div>
                  <div className="text-base font-semibold text-white mb-0.5">Mint XUSD</div>
                  <div className="text-xs text-slate-500">
                    Create XUSD stablecoin against your collateral.
                  </div>
                </div>
              )}
              {activeTab === "repay" && (
                <div>
                  <div className="text-base font-semibold text-white mb-0.5">Repay XUSD</div>
                  <div className="text-xs text-slate-500">
                    Burn XUSD to reduce debt and unlock collateral.
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs text-slate-500">
                  {activeTab === "deposit" || activeTab === "withdraw"
                    ? "WETH Amount"
                    : "XUSD Amount"}
                </label>
                <div className="flex gap-2">
                  {activeTab === "mint" && (
                    <button
                      onClick={() =>
                        setInputVal(
                          (Number(maxMintableAmount) / 1e18).toFixed(6)
                        )
                      }
                      className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                    >
                      MAX
                    </button>
                  )}
                  {activeTab === "repay" && (
                    <button
                      onClick={() =>
                        setInputVal((Number(debt) / 1e18).toFixed(6))
                      }
                      className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                    >
                      MAX
                    </button>
                  )}
                  {activeTab === "withdraw" && (
                    <button
                      onClick={() =>
                        setInputVal((Number(collateral) / 1e18).toFixed(6))
                      }
                      className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                    >
                      MAX
                    </button>
                  )}
                  {activeTab === "deposit" && (
                    <button
                      onClick={() =>
                        setInputVal((Number(wethBalance) / 1e18).toFixed(6))
                      }
                      className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                    >
                      MAX
                    </button>
                  )}
                </div>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  step="0.0001"
                  placeholder="0.0"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  className="w-full bg-[#0a0810] border border-amber-900/30 rounded-xl px-4 py-3 text-white text-lg font-semibold placeholder-slate-700 focus:outline-none focus:border-amber-500/50 transition-colors"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-500 font-medium">
                  {activeTab === "deposit" || activeTab === "withdraw"
                    ? "WETH"
                    : "XUSD"}
                </div>
              </div>

              {/* Balance hint */}
              {activeTab === "deposit" && (
                <div className="text-xs text-slate-600">
                  Available: {fmtWETH(wethBalance, 4)}
                  {wethAllowance < inputBigint && inputBigint > 0n && (
                    <span className="ml-2 text-amber-500">
                      (Approval required)
                    </span>
                  )}
                </div>
              )}
              {activeTab === "withdraw" && (
                <div className="text-xs text-slate-600">
                  Deposited: {fmtWETH(collateral, 4)}
                </div>
              )}
              {activeTab === "mint" && (
                <div className="text-xs text-slate-600">
                  Max mintable: {fmtXUSD(maxMintableAmount, 2)}
                </div>
              )}
              {activeTab === "repay" && (
                <div className="text-xs text-slate-600">
                  Current debt: {fmtXUSD(debt, 2)} &nbsp;|&nbsp; Balance:{" "}
                  {fmtXUSD(xUSDBalance, 2)}
                </div>
              )}
            </div>

            {/* Live Ratio Preview */}
            {inputVal && inputBigint > 0n && (
              <PreviewRatio
                label="After this action, ratio:"
                newRatio={previewRatio}
              />
            )}

            {/* Action Button */}
            <button
              onClick={handleAction}
              disabled={isActionDisabled}
              className={`w-full py-4 rounded-xl font-bold text-sm transition-all ${
                isActionDisabled
                  ? "bg-amber-500/20 text-amber-500/40 cursor-not-allowed"
                  : "bg-gradient-to-r from-amber-500 to-amber-400 text-[#060408] hover:from-amber-400 hover:to-amber-300 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 active:scale-[0.98]"
              }`}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </span>
              ) : needsApproval ? (
                "Approve & Deposit WETH"
              ) : activeTab === "deposit" ? (
                "Deposit WETH"
              ) : activeTab === "withdraw" ? (
                "Withdraw WETH"
              ) : activeTab === "mint" ? (
                "Mint XUSD"
              ) : (
                "Repay XUSD"
              )}
            </button>

            {/* Status */}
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
      </div>
    </div>
  );
}
