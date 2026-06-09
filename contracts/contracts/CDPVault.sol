// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IStableX {
    function mint(address to, uint256 amount) external;
    function burn(address from, uint256 amount) external;
    function balanceOf(address account) external view returns (uint256);
}

interface IOracle {
    function getPrice() external view returns (uint256);
}

/**
 * CDPVault — MakerDAO-inspired Collateralized Debt Position Vault
 *
 * Each user has one vault. They deposit WETH as collateral and mint XUSD.
 *
 * Key parameters:
 *   MIN_RATIO        = 150%  — minimum collateral/debt ratio to mint
 *   LIQUIDATION_RATIO = 110% — ratio below which vault is liquidatable
 *   LIQUIDATION_BONUS =  5%  — liquidator receives 5% extra collateral
 *   DEBT_CEILING = 1,000,000 XUSD — max total supply
 *
 * Core math (prices in 1e18 USD per token):
 *   collateralValueUSD = collateralAmount * ethPrice / 1e18
 *   ratio = collateralValueUSD * 100 / debt   (in percent, e.g. 200 = 200%)
 *   maxMintable = collateralValueUSD * 100 / MIN_RATIO - existingDebt
 */
contract CDPVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Vault {
        uint256 collateral;   // WETH deposited (18 decimals)
        uint256 debt;         // XUSD minted (18 decimals)
        bool    exists;
    }

    IERC20   public immutable weth;
    IStableX public immutable stable;
    IOracle  public immutable oracle;

    uint256 public constant MIN_RATIO         = 150;  // 150%
    uint256 public constant LIQUIDATION_RATIO = 110;  // 110%
    uint256 public constant LIQUIDATION_BONUS =   5;  // 5%
    uint256 public constant DEBT_CEILING      = 1_000_000 * 1e18;

    uint256 public totalDebt;       // global XUSD minted
    uint256 public totalCollateral; // global WETH locked

    mapping(address => Vault) public vaults;

    event CollateralDeposited(address indexed user, uint256 amount);
    event CollateralWithdrawn(address indexed user, uint256 amount);
    event StableMinted(address indexed user, uint256 amount);
    event StableRepaid(address indexed user, uint256 amount);
    event VaultLiquidated(address indexed user, address indexed liquidator, uint256 debtRepaid, uint256 collateralSeized);

    constructor(address _weth, address _stable, address _oracle) {
        weth   = IERC20(_weth);
        stable = IStableX(_stable);
        oracle = IOracle(_oracle);
    }

    // ── Deposit Collateral ────────────────────────────────────────────────────

    function depositCollateral(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");
        weth.safeTransferFrom(msg.sender, address(this), amount);
        vaults[msg.sender].collateral += amount;
        vaults[msg.sender].exists = true;
        totalCollateral += amount;
        emit CollateralDeposited(msg.sender, amount);
    }

    // ── Withdraw Collateral ───────────────────────────────────────────────────

    function withdrawCollateral(uint256 amount) external nonReentrant {
        Vault storage v = vaults[msg.sender];
        require(v.collateral >= amount, "Insufficient collateral");

        uint256 newCollateral = v.collateral - amount;
        if (v.debt > 0) {
            uint256 ethPrice = oracle.getPrice();
            uint256 newValueUSD = newCollateral * ethPrice / 1e18;
            uint256 newRatio = newValueUSD * 100 / v.debt;
            require(newRatio >= MIN_RATIO, "Below min ratio");
        }

        v.collateral -= amount;
        totalCollateral -= amount;
        weth.safeTransfer(msg.sender, amount);
        emit CollateralWithdrawn(msg.sender, amount);
    }

    // ── Mint XUSD ─────────────────────────────────────────────────────────────

    function mintStable(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");
        require(totalDebt + amount <= DEBT_CEILING, "Debt ceiling reached");

        Vault storage v = vaults[msg.sender];
        require(v.collateral > 0, "No collateral");

        uint256 ethPrice = oracle.getPrice();
        uint256 collateralValueUSD = v.collateral * ethPrice / 1e18;
        uint256 newDebt = v.debt + amount;
        uint256 newRatio = collateralValueUSD * 100 / newDebt;
        require(newRatio >= MIN_RATIO, "Below min ratio");

        v.debt += amount;
        totalDebt += amount;
        stable.mint(msg.sender, amount);
        emit StableMinted(msg.sender, amount);
    }

    // ── Repay XUSD ────────────────────────────────────────────────────────────

    function repayStable(uint256 amount) external nonReentrant {
        Vault storage v = vaults[msg.sender];
        require(v.debt >= amount, "Exceeds debt");
        require(amount > 0, "Zero amount");

        v.debt -= amount;
        totalDebt -= amount;
        stable.burn(msg.sender, amount);
        emit StableRepaid(msg.sender, amount);
    }

    // ── Liquidate ─────────────────────────────────────────────────────────────

    /**
     * @notice Liquidate an undercollateralized vault.
     * Liquidator repays the vault's full debt and receives collateral + 5% bonus.
     */
    function liquidate(address user) external nonReentrant {
        require(user != msg.sender, "Cannot self-liquidate");
        Vault storage v = vaults[user];
        require(v.debt > 0, "No debt");

        uint256 ethPrice = oracle.getPrice();
        uint256 ratio = collateralRatio(user);
        require(ratio < LIQUIDATION_RATIO, "Not liquidatable");

        uint256 debt = v.debt;
        // collateral to seize = debt value in ETH + bonus
        uint256 debtInETH = debt * 1e18 / ethPrice;
        uint256 bonus = debtInETH * LIQUIDATION_BONUS / 100;
        uint256 collateralToSeize = debtInETH + bonus;
        if (collateralToSeize > v.collateral) collateralToSeize = v.collateral;

        // Clear the vault
        totalCollateral -= v.collateral;
        totalDebt -= debt;
        uint256 remainingCollateral = v.collateral - collateralToSeize;
        v.collateral = 0;
        v.debt = 0;

        // Burn debt from liquidator
        stable.burn(msg.sender, debt);

        // Send seized collateral to liquidator
        weth.safeTransfer(msg.sender, collateralToSeize);
        // Return any remaining collateral to vault owner
        if (remainingCollateral > 0) {
            weth.safeTransfer(user, remainingCollateral);
        }

        emit VaultLiquidated(user, msg.sender, debt, collateralToSeize);
    }

    // ── Views ─────────────────────────────────────────────────────────────────

    function collateralRatio(address user) public view returns (uint256) {
        Vault storage v = vaults[user];
        if (v.debt == 0) return type(uint256).max;
        uint256 ethPrice = oracle.getPrice();
        uint256 collateralValueUSD = v.collateral * ethPrice / 1e18;
        return collateralValueUSD * 100 / v.debt;
    }

    function maxMintable(address user) external view returns (uint256) {
        Vault storage v = vaults[user];
        uint256 ethPrice = oracle.getPrice();
        uint256 collateralValueUSD = v.collateral * ethPrice / 1e18;
        uint256 maxDebt = collateralValueUSD * 100 / MIN_RATIO;
        if (maxDebt <= v.debt) return 0;
        uint256 available = maxDebt - v.debt;
        uint256 ceilingRoom = DEBT_CEILING > totalDebt ? DEBT_CEILING - totalDebt : 0;
        return available < ceilingRoom ? available : ceilingRoom;
    }

    function getVaultInfo(address user) external view returns (
        uint256 _collateral,
        uint256 _debt,
        uint256 _ratio,         // in percent (e.g. 175 = 175%)
        uint256 _collateralUSD, // collateral value in USD (1e18)
        uint256 _maxMintable,
        bool    _liquidatable,
        bool    _exists
    ) {
        Vault storage v = vaults[user];
        uint256 ethPrice = oracle.getPrice();
        _collateral    = v.collateral;
        _debt          = v.debt;
        _ratio         = collateralRatio(user);
        _collateralUSD = v.collateral * ethPrice / 1e18;
        _exists        = v.exists;

        uint256 maxDebt = _collateralUSD * 100 / MIN_RATIO;
        _maxMintable = maxDebt > v.debt ? maxDebt - v.debt : 0;
        uint256 ceilingRoom = DEBT_CEILING > totalDebt ? DEBT_CEILING - totalDebt : 0;
        if (_maxMintable > ceilingRoom) _maxMintable = ceilingRoom;

        _liquidatable = v.debt > 0 && _ratio < LIQUIDATION_RATIO;
    }

    function getGlobalStats() external view returns (
        uint256 _totalCollateral,
        uint256 _totalCollateralUSD,
        uint256 _totalDebt,
        uint256 _debtCeiling,
        uint256 _utilizationBps, // debt/ceiling in bps (10000 = 100%)
        uint256 _ethPrice,
        uint256 _globalRatio
    ) {
        uint256 ethPrice = oracle.getPrice();
        _totalCollateral    = totalCollateral;
        _totalCollateralUSD = totalCollateral * ethPrice / 1e18;
        _totalDebt          = totalDebt;
        _debtCeiling        = DEBT_CEILING;
        _utilizationBps     = totalDebt > 0 ? totalDebt * 10000 / DEBT_CEILING : 0;
        _ethPrice           = ethPrice;
        _globalRatio        = totalDebt > 0 ? (_totalCollateralUSD * 100 / totalDebt) : 0;
    }
}
