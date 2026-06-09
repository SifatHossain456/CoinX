"use client";

import React from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import Link from "next/link";

function CoinXLogo() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#logoGradient)" />
      {/* Coin circle */}
      <circle cx="20" cy="20" r="12" stroke="white" strokeWidth="2" fill="none" />
      {/* X inside */}
      <line x1="14" y1="14" x2="26" y2="26" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="26" y1="14" x2="14" y2="26" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-amber-900/30 bg-[#060408]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo + Brand */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="transition-transform group-hover:scale-105">
              <CoinXLogo />
            </div>
            <div>
              <div className="flex items-baseline gap-0.5">
                <span className="text-xl font-bold text-white">Coin</span>
                <span className="text-xl font-bold bg-gradient-to-r from-amber-400 to-amber-300 bg-clip-text text-transparent">
                  X
                </span>
              </div>
              <div className="text-[10px] text-amber-600/80 font-medium uppercase tracking-widest leading-none">
                CDP Stablecoin Protocol
              </div>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            <Link
              href="/"
              className="px-4 py-2 rounded-lg text-sm font-medium text-amber-400 bg-amber-400/10 border border-amber-400/20 transition-all hover:bg-amber-400/20"
            >
              Vault
            </Link>
            <Link
              href="#liquidate"
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-amber-300 transition-colors"
            >
              Liquidate
            </Link>
            <a
              href="https://docs.makerdao.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-amber-300 transition-colors"
            >
              Docs
            </a>
          </div>

          {/* Connect Button */}
          <ConnectButton
            showBalance={false}
            chainStatus="icon"
            accountStatus="avatar"
          />
        </div>
      </div>
    </nav>
  );
}
