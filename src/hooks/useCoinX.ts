"use client";

import { useReadContract, useWriteContract, useReadContracts } from "wagmi";
import {
  WETH_ADDRESS,
  STABLE_ADDRESS,
  VAULT_ADDRESS,
  ORACLE_ADDRESS,
  WETH_ABI,
  STABLE_ABI,
  VAULT_ABI,
  ORACLE_ABI,
} from "@/lib/contracts";

// ── Read Hooks ─────────────────────────────────────────────────────────────

export function useGlobalStats() {
  return useReadContract({
    address: VAULT_ADDRESS,
    abi: VAULT_ABI,
    functionName: "getGlobalStats",
    query: {
      refetchInterval: 5000,
    },
  });
}

export function useVaultInfo(address?: `0x${string}`) {
  return useReadContract({
    address: VAULT_ADDRESS,
    abi: VAULT_ABI,
    functionName: "getVaultInfo",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
      refetchInterval: 3000,
    },
  });
}

export function useEthPrice() {
  return useReadContract({
    address: ORACLE_ADDRESS,
    abi: ORACLE_ABI,
    functionName: "getPrice",
    query: {
      refetchInterval: 5000,
    },
  });
}

export function useTokenBalances(address?: `0x${string}`) {
  const result = useReadContracts({
    contracts: [
      {
        address: WETH_ADDRESS,
        abi: WETH_ABI,
        functionName: "balanceOf",
        args: address ? [address] : ["0x0000000000000000000000000000000000000000"],
      },
      {
        address: STABLE_ADDRESS,
        abi: STABLE_ABI,
        functionName: "balanceOf",
        args: address ? [address] : ["0x0000000000000000000000000000000000000000"],
      },
      {
        address: WETH_ADDRESS,
        abi: WETH_ABI,
        functionName: "allowance",
        args: address
          ? [address, VAULT_ADDRESS]
          : [
              "0x0000000000000000000000000000000000000000",
              VAULT_ADDRESS,
            ],
      },
      {
        address: WETH_ADDRESS,
        abi: WETH_ABI,
        functionName: "hasUsedFaucet",
        args: address ? [address] : ["0x0000000000000000000000000000000000000000"],
      },
    ],
    query: {
      enabled: !!address,
      refetchInterval: 5000,
    },
  });

  const wethBalance = (result.data?.[0]?.result as bigint) ?? 0n;
  const xUSDBalance = (result.data?.[1]?.result as bigint) ?? 0n;
  const wethAllowance = (result.data?.[2]?.result as bigint) ?? 0n;
  const faucetUsed = (result.data?.[3]?.result as boolean) ?? false;

  return {
    ...result,
    wethBalance,
    xUSDBalance,
    wethAllowance,
    faucetUsed,
  };
}

// ── Write Hooks ────────────────────────────────────────────────────────────

export function useDepositCollateral() {
  const { writeContractAsync, isPending, isSuccess, error } = useWriteContract();

  const depositCollateral = async (amount: bigint) => {
    return writeContractAsync({
      address: VAULT_ADDRESS,
      abi: VAULT_ABI,
      functionName: "depositCollateral",
      args: [amount],
    });
  };

  return { depositCollateral, isPending, isSuccess, error };
}

export function useWithdrawCollateral() {
  const { writeContractAsync, isPending, isSuccess, error } = useWriteContract();

  const withdrawCollateral = async (amount: bigint) => {
    return writeContractAsync({
      address: VAULT_ADDRESS,
      abi: VAULT_ABI,
      functionName: "withdrawCollateral",
      args: [amount],
    });
  };

  return { withdrawCollateral, isPending, isSuccess, error };
}

export function useMintStable() {
  const { writeContractAsync, isPending, isSuccess, error } = useWriteContract();

  const mintStable = async (amount: bigint) => {
    return writeContractAsync({
      address: VAULT_ADDRESS,
      abi: VAULT_ABI,
      functionName: "mintStable",
      args: [amount],
    });
  };

  return { mintStable, isPending, isSuccess, error };
}

export function useRepayStable() {
  const { writeContractAsync, isPending, isSuccess, error } = useWriteContract();

  const repayStable = async (amount: bigint) => {
    return writeContractAsync({
      address: VAULT_ADDRESS,
      abi: VAULT_ABI,
      functionName: "repayStable",
      args: [amount],
    });
  };

  return { repayStable, isPending, isSuccess, error };
}

export function useLiquidate() {
  const { writeContractAsync, isPending, isSuccess, error } = useWriteContract();

  const liquidate = async (user: `0x${string}`) => {
    return writeContractAsync({
      address: VAULT_ADDRESS,
      abi: VAULT_ABI,
      functionName: "liquidate",
      args: [user],
    });
  };

  return { liquidate, isPending, isSuccess, error };
}

export function useApproveWETH() {
  const { writeContractAsync, isPending, isSuccess, error } = useWriteContract();

  const approveWETH = async (amount: bigint) => {
    return writeContractAsync({
      address: WETH_ADDRESS,
      abi: WETH_ABI,
      functionName: "approve",
      args: [VAULT_ADDRESS, amount],
    });
  };

  return { approveWETH, isPending, isSuccess, error };
}

export function useFaucet() {
  const { writeContractAsync, isPending, isSuccess, error } = useWriteContract();

  const claimFaucet = async () => {
    return writeContractAsync({
      address: WETH_ADDRESS,
      abi: WETH_ABI,
      functionName: "faucet",
      args: [],
    });
  };

  return { claimFaucet, isPending, isSuccess, error };
}
