const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  // 1. Deploy MockWETH
  const MockWETH = await hre.ethers.getContractFactory("MockWETH");
  const weth = await MockWETH.deploy();
  await weth.waitForDeployment();
  const wethAddr = await weth.getAddress();
  console.log("MockWETH deployed to:", wethAddr);

  // 2. Deploy MockOracle ($2000/ETH)
  const MockOracle = await hre.ethers.getContractFactory("MockOracle");
  const oracle = await MockOracle.deploy(hre.ethers.parseEther("2000"));
  await oracle.waitForDeployment();
  const oracleAddr = await oracle.getAddress();
  console.log("MockOracle deployed to:", oracleAddr);

  // 3. Deploy CDPVault with a placeholder for stable (we'll use a two-step approach)
  // We deploy with a temporary placeholder and then deploy StableX pointing to the vault.
  // Since StableX only allows vault to mint/burn, we need to know vault address first.
  // We deploy vault with address(0) for stable initially, but that won't work.
  // Instead: precompute the StableX address by using nonce prediction,
  // or deploy CDPVault first using a ProxyStable pattern.
  // Simplest: deploy StableX with a deployer-controlled vault pointer, then set it.

  // Actually simplest approach: deploy CDPVault first with zero address stable,
  // but that means we need StableX to accept vault address after deploy.
  // Per spec: StableX constructor takes vault address (immutable).
  // So we must know vault address before deploying StableX.

  // Solution: Deploy CDPVault with a dummy stable address,
  // but since stable is immutable in vault, we need another approach.
  //
  // Best approach: use CREATE2 or predict nonce.
  // Current deployer nonce for CDPVault will be nonce+2 (after weth and oracle).
  // StableX deployed at nonce+3, CDPVault deployed at nonce+4? No...
  //
  // Actually: deploy CDPVaultFactory or just deploy StableX with deployer as vault first,
  // then deploy CDPVault pointing to it, then transfer vault ownership.
  // But StableX.vault is immutable.
  //
  // Correct order:
  //   - Predict vault address (deployer nonce+2 after oracle = current_nonce+2 from now)
  //   - Deploy StableX(predictedVaultAddr)
  //   - Deploy CDPVault(weth, stable, oracle)  <-- this will land at predicted addr

  // Get current nonce
  const nonce = await hre.ethers.provider.getTransactionCount(deployer.address);
  // StableX will be deployed at nonce (next tx)
  // CDPVault will be deployed at nonce+1
  const vaultAddress = hre.ethers.getCreateAddress({
    from: deployer.address,
    nonce: nonce + 1,
  });
  console.log("Predicted CDPVault address:", vaultAddress);

  // 3. Deploy StableX with predicted vault address
  const StableX = await hre.ethers.getContractFactory("StableX");
  const stable = await StableX.deploy(vaultAddress);
  await stable.waitForDeployment();
  const stableAddr = await stable.getAddress();
  console.log("StableX deployed to:", stableAddr);

  // 4. Deploy CDPVault (lands at predicted address)
  const CDPVault = await hre.ethers.getContractFactory("CDPVault");
  const vault = await CDPVault.deploy(wethAddr, stableAddr, oracleAddr);
  await vault.waitForDeployment();
  const vaultDeployedAddr = await vault.getAddress();
  console.log("CDPVault deployed to:", vaultDeployedAddr);

  if (vaultDeployedAddr.toLowerCase() !== vaultAddress.toLowerCase()) {
    console.warn("WARNING: Vault address mismatch! Predicted:", vaultAddress, "Got:", vaultDeployedAddr);
  } else {
    console.log("Vault address matches prediction.");
  }

  // 5. Seed the vault: approve + deposit 100 WETH, mint 50,000 XUSD
  console.log("\nSeeding vault...");

  const depositAmount = hre.ethers.parseEther("100");
  const mintAmount = hre.ethers.parseEther("50000");

  // Approve CDPVault to spend WETH
  const approveTx = await weth.approve(vaultDeployedAddr, depositAmount);
  await approveTx.wait();
  console.log("Approved 100 WETH for vault");

  // Deposit 100 WETH
  const depositTx = await vault.depositCollateral(depositAmount);
  await depositTx.wait();
  console.log("Deposited 100 WETH into vault");

  // Mint 50,000 XUSD (ratio = (100 * 2000) / 50000 * 100 = 400%)
  const mintTx = await vault.mintStable(mintAmount);
  await mintTx.wait();
  console.log("Minted 50,000 XUSD");

  // Print final state
  console.log("\n=== Deployment Summary ===");
  console.log("MockWETH:  ", wethAddr);
  console.log("MockOracle:", oracleAddr);
  console.log("StableX:   ", stableAddr);
  console.log("CDPVault:  ", vaultDeployedAddr);

  const globalStats = await vault.getGlobalStats();
  console.log("\n=== Global Stats ===");
  console.log("Total Collateral:", hre.ethers.formatEther(globalStats[0]), "WETH");
  console.log("Total Collateral USD: $" + hre.ethers.formatEther(globalStats[1]));
  console.log("Total Debt:", hre.ethers.formatEther(globalStats[2]), "XUSD");
  console.log("Debt Ceiling:", hre.ethers.formatEther(globalStats[3]), "XUSD");
  console.log("ETH Price: $" + hre.ethers.formatEther(globalStats[5]));

  const vaultInfo = await vault.getVaultInfo(deployer.address);
  console.log("\n=== Deployer Vault Info ===");
  console.log("Collateral:", hre.ethers.formatEther(vaultInfo[0]), "WETH");
  console.log("Debt:", hre.ethers.formatEther(vaultInfo[1]), "XUSD");
  console.log("Ratio:", vaultInfo[2].toString() + "%");
  console.log("Collateral USD: $" + hre.ethers.formatEther(vaultInfo[3]));
  console.log("Max Mintable:", hre.ethers.formatEther(vaultInfo[4]), "XUSD");
  console.log("Liquidatable:", vaultInfo[5]);

  console.log("\n=== env vars for frontend ===");
  console.log("NEXT_PUBLIC_WETH_ADDRESS=" + wethAddr);
  console.log("NEXT_PUBLIC_ORACLE_ADDRESS=" + oracleAddr);
  console.log("NEXT_PUBLIC_STABLE_ADDRESS=" + stableAddr);
  console.log("NEXT_PUBLIC_VAULT_ADDRESS=" + vaultDeployedAddr);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
