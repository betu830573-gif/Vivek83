"use client";

import { useEffect, useState } from "react";
import { connectWallet } from "@/hooks/contract";

export default function Navbar({
  onAddressChange,
}: {
  onAddressChange?: (address: string | null) => void;
}) {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem("wallet_address");
    if (stored) {
      setAddress(stored);
      onAddressChange?.(stored);
    }
  }, [onAddressChange]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const addr = await connectWallet();
      setAddress(addr);
      sessionStorage.setItem("wallet_address", addr);
      onAddressChange?.(addr);
    } catch (e) {
      console.error("Wallet connect failed", e);
      alert("Failed to connect wallet. Make sure Freighter is installed and unlocked.");
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setAddress(null);
    sessionStorage.removeItem("wallet_address");
    onAddressChange?.(null);
  };

  return (
    <nav className="flex items-center justify-between px-6 py-3 border-b border-zinc-200 dark:border-zinc-800">
      <span className="text-lg font-semibold">Subscription Manager</span>
      <div className="flex items-center gap-3">
        {address ? (
          <>
            <span className="text-sm text-zinc-500 font-mono">
              {address.slice(0, 6)}...{address.slice(-4)}
            </span>
            <button
              onClick={handleDisconnect}
              className="text-sm px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Disconnect
            </button>
          </>
        ) : (
          <button
            onClick={handleConnect}
            disabled={connecting}
            className="text-sm px-4 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {connecting ? "Connecting..." : "Connect Wallet"}
          </button>
        )}
      </div>
    </nav>
  );
}
