import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "CoinX — CDP Stablecoin Protocol",
  description:
    "Lock WETH as collateral. Mint XUSD stablecoin at 150%+ collateralization ratio. MakerDAO-inspired CDP protocol on Base Sepolia.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
