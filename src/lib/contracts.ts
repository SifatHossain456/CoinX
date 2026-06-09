export const WETH_ADDRESS =
  (process.env.NEXT_PUBLIC_WETH_ADDRESS as `0x${string}`) ??
  "0x0000000000000000000000000000000000000000";

export const STABLE_ADDRESS =
  (process.env.NEXT_PUBLIC_STABLE_ADDRESS as `0x${string}`) ??
  "0x0000000000000000000000000000000000000000";

export const VAULT_ADDRESS =
  (process.env.NEXT_PUBLIC_VAULT_ADDRESS as `0x${string}`) ??
  "0x0000000000000000000000000000000000000000";

export const ORACLE_ADDRESS =
  (process.env.NEXT_PUBLIC_ORACLE_ADDRESS as `0x${string}`) ??
  "0x0000000000000000000000000000000000000000";

// ── Constants ──────────────────────────────────────────────────────────────

export const MIN_RATIO = 150n;
export const LIQUIDATION_RATIO = 110n;
export const DEBT_CEILING = 1_000_000n * 10n ** 18n;

// ── ABIs ───────────────────────────────────────────────────────────────────

export const WETH_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "faucet",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    name: "hasUsedFaucet",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "bool" }],
  },
] as const;

export const STABLE_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "totalSupply",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
] as const;

export const VAULT_ABI = [
  // Write functions
  {
    name: "depositCollateral",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    name: "withdrawCollateral",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    name: "mintStable",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    name: "repayStable",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    name: "liquidate",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "user", type: "address" }],
    outputs: [],
  },
  // View functions
  {
    name: "collateralRatio",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "maxMintable",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "getVaultInfo",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [
      { name: "_collateral", type: "uint256" },
      { name: "_debt", type: "uint256" },
      { name: "_ratio", type: "uint256" },
      { name: "_collateralUSD", type: "uint256" },
      { name: "_maxMintable", type: "uint256" },
      { name: "_liquidatable", type: "bool" },
      { name: "_exists", type: "bool" },
    ],
  },
  {
    name: "getGlobalStats",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "_totalCollateral", type: "uint256" },
      { name: "_totalCollateralUSD", type: "uint256" },
      { name: "_totalDebt", type: "uint256" },
      { name: "_debtCeiling", type: "uint256" },
      { name: "_utilizationBps", type: "uint256" },
      { name: "_ethPrice", type: "uint256" },
      { name: "_globalRatio", type: "uint256" },
    ],
  },
  {
    name: "vaults",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [
      { name: "collateral", type: "uint256" },
      { name: "debt", type: "uint256" },
      { name: "exists", type: "bool" },
    ],
  },
] as const;

export const ORACLE_ABI = [
  {
    name: "getPrice",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "setPrice",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "_price", type: "uint256" }],
    outputs: [],
  },
] as const;
