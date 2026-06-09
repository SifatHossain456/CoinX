import { MIN_RATIO } from "./contracts";

/**
 * Format a bigint wei value as USD string: "$1,234.56"
 */
export function fmtUSD(wei: bigint, dp = 2): string {
  const num = Number(wei) / 1e18;
  return (
    "$" +
    num.toLocaleString("en-US", {
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    })
  );
}

/**
 * Format a bigint wei value as WETH: "1.2345 WETH"
 */
export function fmtWETH(wei: bigint, dp = 4): string {
  const num = Number(wei) / 1e18;
  return (
    num.toLocaleString("en-US", {
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    }) + " WETH"
  );
}

/**
 * Format a bigint wei value as XUSD: "1,234.56 XUSD"
 */
export function fmtXUSD(wei: bigint, dp = 2): string {
  const num = Number(wei) / 1e18;
  return (
    num.toLocaleString("en-US", {
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    }) + " XUSD"
  );
}

/**
 * Format ratio percentage bigint: "175%" or "∞" for max uint256
 */
export function fmtRatio(pct: bigint): string {
  // type(uint256).max sentinel
  if (pct >= BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff")) {
    return "∞";
  }
  if (pct > 9999n) return ">9999%";
  return pct.toString() + "%";
}

/**
 * Return Tailwind color class based on ratio
 */
export function ratioColor(ratio: bigint): string {
  if (ratio >= BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"))
    return "text-emerald-400";
  if (ratio >= 150n) return "text-emerald-400";
  if (ratio >= 120n) return "text-yellow-400";
  if (ratio >= 110n) return "text-orange-400";
  return "text-red-500";
}

/**
 * Return risk label based on ratio
 */
export function ratioRisk(ratio: bigint): string {
  if (ratio >= BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"))
    return "Safe";
  if (ratio >= 150n) return "Safe";
  if (ratio >= 120n) return "Warning";
  if (ratio >= 110n) return "Danger";
  return "Liquidatable";
}

/**
 * Calculate collateral ratio in percent given raw bigint values
 * Returns 0n if debt is 0
 */
export function calcRatio(
  collateralWETH: bigint,
  debtXUSD: bigint,
  ethPrice: bigint
): bigint {
  if (debtXUSD === 0n) return BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
  if (ethPrice === 0n) return 0n;
  const collateralUSD = (collateralWETH * ethPrice) / BigInt(1e18);
  return (collateralUSD * 100n) / debtXUSD;
}

/**
 * Calculate maximum mintable XUSD given collateral and existing debt
 */
export function calcMaxMint(
  collateralWETH: bigint,
  ethPrice: bigint,
  existingDebt: bigint
): bigint {
  if (ethPrice === 0n || collateralWETH === 0n) return 0n;
  const collateralUSD = (collateralWETH * ethPrice) / BigInt(1e18);
  const maxDebt = (collateralUSD * 100n) / MIN_RATIO;
  if (maxDebt <= existingDebt) return 0n;
  return maxDebt - existingDebt;
}

/**
 * Format ETH price (wei bigint) as "$2,000.00"
 */
export function fmtEthPrice(wei: bigint): string {
  return fmtUSD(wei, 2);
}
