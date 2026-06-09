// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockWETH is ERC20 {
    uint256 public constant FAUCET_AMOUNT = 10 * 1e18;
    mapping(address => bool) public hasUsedFaucet;

    constructor() ERC20("Wrapped Ether", "WETH") {
        _mint(msg.sender, 1_000_000 * 1e18);
    }

    function faucet() external {
        require(!hasUsedFaucet[msg.sender], "Already used faucet");
        hasUsedFaucet[msg.sender] = true;
        _mint(msg.sender, FAUCET_AMOUNT);
    }
}
