// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MockOracle {
    address public owner;
    uint256 public ethPrice; // USD with 18 decimals (e.g. 2000e18 = $2000)

    event PriceUpdated(uint256 newPrice);

    constructor(uint256 _initialPrice) {
        owner = msg.sender;
        ethPrice = _initialPrice;
    }

    function setPrice(uint256 _price) external {
        require(msg.sender == owner);
        ethPrice = _price;
        emit PriceUpdated(_price);
    }

    function getPrice() external view returns (uint256) {
        return ethPrice;
    }
}
