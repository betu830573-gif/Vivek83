"use client";

import { useEffect, useState, useCallback } from "react";
import {
  initContract,
  addTier,
  subscribe,
  deposit,
  withdraw,
  cancelSubscription,
  processRenewals,
  getTier,
  getBalance,
  getSubscription,
  getBillingHistory,
} from "@/hooks/contract";
import type { Tier, Subscription, BillingRecord } from "contract";

type Section = "tiers" | "subscribe" | "balance" | "billing" | "admin";

export default function Contract({ address }: { address: string | null }) {
  const [activeSection, setActiveSection] = useState<Section>("tiers");

  return (
    <div className="flex flex-1 w-full max-w-4xl mx-auto p-6 gap-6">
      {/* Sidebar */}
      <nav className="w-48 shrink-0 flex flex-col gap-1">
        {(["tiers", "subscribe", "balance", "billing", "admin"] as Section[]).map(
          (s) => (
            <button
              key={s}
              onClick={() => setActiveSection(s)}
              className={`text-left px-3 py-2 rounded-lg text-sm capitalize transition-colors ${
                activeSection === s
                  ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 font-medium"
                  : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              {s === "tiers"
                ? "Tiers"
                : s === "subscribe"
                  ? "My Subscription"
                  : s === "balance"
                    ? "Balance"
                    : s === "billing"
                      ? "Billing History"
                      : "Admin"}
            </button>
          )
        )}
      </nav>

      {/* Content */}
      <div className="flex-1">
        {!address && (
          <div className="text-center py-16 text-zinc-500">
            Connect your wallet to manage subscriptions.
          </div>
        )}
        {address && activeSection === "tiers" && <TiersPanel />}
        {address && activeSection === "subscribe" && (
          <SubscribePanel address={address} />
        )}
        {address && activeSection === "balance" && (
          <BalancePanel address={address} />
        )}
        {address && activeSection === "billing" && (
          <BillingPanel address={address} />
        )}
        {address && activeSection === "admin" && (
          <AdminPanel address={address} />
        )}
      </div>
    </div>
  );
}

// ---- Tiers ----

function TiersPanel() {
  const [tiers, setTiers] = useState<{ id: string; data: Tier }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const ids = ["basic", "pro", "enterprise"];
        const results: { id: string; data: Tier }[] = [];
        for (const id of ids) {
          try {
            const data = await getTier(id);
            results.push({ id, data });
          } catch {
            // tier doesn't exist
          }
        }
        setTiers(results);
      } catch (e) {
        console.error("Failed to load tiers", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="text-zinc-500">Loading tiers...</div>;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Subscription Tiers</h2>
      {tiers.length === 0 ? (
        <p className="text-zinc-500">
          No tiers created yet. Ask the admin to add tiers.
        </p>
      ) : (
        <div className="grid gap-4">
          {tiers.map(({ id, data }) => (
            <div
              key={id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4"
            >
              <div className="font-medium text-lg">{data.name}</div>
              <div className="text-sm text-zinc-500">ID: {id}</div>
              <div className="text-sm text-zinc-500">
                Amount: {data.amount.toString()} units
              </div>
              <div className="text-sm text-zinc-500">
                Interval: {Number(data.interval_secs)} seconds
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Subscribe ----

function SubscribePanel({ address }: { address: string }) {
  const [sub, setSub] = useState<Subscription | undefined | null>(null);
  const [tierId, setTierId] = useState("basic");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const s = await getSubscription(address);
      setSub(s ?? null);
    } catch {
      setSub(null);
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleSubscribe = async () => {
    if (!token) {
      alert("Enter the token contract address to use for payments.");
      return;
    }
    setBusy(true);
    try {
      await subscribe(address, tierId, token);
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Subscribe failed. Check console for details.");
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    try {
      await cancelSubscription(address);
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Cancel failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="text-zinc-500">Loading...</div>;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">My Subscription</h2>

      {sub ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 mb-4">
          <div className="text-sm text-zinc-500">
            Tier: <span className="font-medium text-zinc-800 dark:text-zinc-200">{sub.tier_id}</span>
          </div>
          <div className="text-sm text-zinc-500">
            Active until:{" "}
            {Number(sub.active_until) > 0
              ? new Date(Number(sub.active_until) * 1000).toLocaleString()
              : "First billing pending"}
          </div>
          <button
            onClick={handleCancel}
            disabled={busy}
            className="mt-3 text-sm px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? "Processing..." : "Cancel Subscription"}
          </button>
        </div>
      ) : (
        <p className="text-zinc-500 mb-4">No active subscription.</p>
      )}

      {!sub && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 space-y-3">
          <h3 className="font-medium">Subscribe to a Tier</h3>
          <div>
            <label className="block text-sm text-zinc-500 mb-1">
              Tier ID
            </label>
            <input
              value={tierId}
              onChange={(e) => setTierId(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent"
              placeholder="basic"
            />
          </div>
          <div>
            <label className="block text-sm text-zinc-500 mb-1">
              Token Contract Address
            </label>
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent font-mono"
              placeholder="CDLZFC..."
            />
          </div>
          <button
            onClick={handleSubscribe}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {busy ? "Processing..." : "Subscribe"}
          </button>
        </div>
      )}
    </div>
  );
}

// ---- Balance ----

function BalancePanel({ address }: { address: string }) {
  const [bal, setBal] = useState<bigint>(0n);
  const [token, setToken] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const b = await getBalance(address);
      setBal(b);
    } catch {
      setBal(0n);
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleDeposit = async () => {
    if (!token || !amount) {
      alert("Enter token address and amount.");
      return;
    }
    setBusy(true);
    try {
      await deposit(address, token, Number(amount));
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Deposit failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async () => {
    if (!token || !amount) {
      alert("Enter token address and amount.");
      return;
    }
    setBusy(true);
    try {
      await withdraw(address, token, Number(amount));
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Withdraw failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="text-zinc-500">Loading...</div>;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Balance</h2>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 mb-4">
        <div className="text-sm text-zinc-500">Deposited balance</div>
        <div className="text-2xl font-mono mt-1">{bal.toString()} units</div>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 space-y-3">
        <h3 className="font-medium">Deposit / Withdraw</h3>
        <div>
          <label className="block text-sm text-zinc-500 mb-1">
            Token Contract Address
          </label>
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent font-mono"
            placeholder="CDLZFC..."
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-500 mb-1">Amount</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent"
            placeholder="100"
          />
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleDeposit}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 text-sm"
          >
            {busy ? "Processing..." : "Deposit"}
          </button>
          <button
            onClick={handleWithdraw}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 text-sm"
          >
            {busy ? "Processing..." : "Withdraw"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---- Billing ----

function BillingPanel({ address }: { address: string }) {
  const [history, setHistory] = useState<BillingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const h = await getBillingHistory(address);
      setHistory(h);
    } catch {
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleProcessRenewals = async () => {
    try {
      await processRenewals();
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Process renewals failed.");
    }
  };

  if (loading) return <div className="text-zinc-500">Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Billing History</h2>
        <button
          onClick={handleProcessRenewals}
          className="text-sm px-3 py-1.5 rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors"
        >
          Process Renewals
        </button>
      </div>

      {history.length === 0 ? (
        <p className="text-zinc-500">No billing records yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-700">
                <th className="text-left py-2 px-2">Date</th>
                <th className="text-left py-2 px-2">Tier</th>
                <th className="text-left py-2 px-2">Amount</th>
                <th className="text-left py-2 px-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r, i) => (
                <tr
                  key={i}
                  className="border-b border-zinc-100 dark:border-zinc-800"
                >
                  <td className="py-2 px-2 text-zinc-500">
                    {new Date(Number(r.timestamp) * 1000).toLocaleString()}
                  </td>
                  <td className="py-2 px-2">{r.tier_name}</td>
                  <td className="py-2 px-2">{r.amount.toString()}</td>
                  <td className="py-2 px-2">
                    {r.success ? (
                      <span className="text-green-600 font-medium">Success</span>
                    ) : (
                      <span className="text-red-600 font-medium">Failed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---- Admin ----

function AdminPanel({ address }: { address: string }) {
  const [busy, setBusy] = useState(false);

  // Init
  const [adminInput, setAdminInput] = useState(address);
  const [initMsg, setInitMsg] = useState("");

  // Add tier
  const [tierId, setTierId] = useState("basic");
  const [tierName, setTierName] = useState("Basic Plan");
  const [tierAmount, setTierAmount] = useState("100");
  const [tierInterval, setTierInterval] = useState("86400");

  const handleInit = async () => {
    setBusy(true);
    try {
      await initContract(adminInput);
      setInitMsg("Contract initialized successfully!");
    } catch (e) {
      console.error(e);
      setInitMsg("Init failed. It may already be initialized.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddTier = async () => {
    setBusy(true);
    try {
      await addTier(tierId, tierName, Number(tierAmount), Number(tierInterval));
      alert(`Tier "${tierId}" added!`);
    } catch (e) {
      console.error(e);
      alert("Add tier failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Admin</h2>

      <div className="space-y-6">
        {/* Init */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 space-y-3">
          <h3 className="font-medium">Initialize Contract</h3>
          <p className="text-sm text-zinc-500">
            Only needed once. Sets the contract admin.
          </p>
          <div>
            <label className="block text-sm text-zinc-500 mb-1">
              Admin Address
            </label>
            <input
              value={adminInput}
              onChange={(e) => setAdminInput(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent font-mono"
            />
          </div>
          <button
            onClick={handleInit}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {busy ? "Processing..." : "Initialize"}
          </button>
          {initMsg && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{initMsg}</p>
          )}
        </div>

        {/* Add Tier */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 space-y-3">
          <h3 className="font-medium">Add Subscription Tier</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-zinc-500 mb-1">Tier ID</label>
              <input
                value={tierId}
                onChange={(e) => setTierId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-500 mb-1">Name</label>
              <input
                value={tierName}
                onChange={(e) => setTierName(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-500 mb-1">
                Amount (units)
              </label>
              <input
                type="number"
                value={tierAmount}
                onChange={(e) => setTierAmount(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-zinc-500 mb-1">
                Interval (seconds)
              </label>
              <input
                type="number"
                value={tierInterval}
                onChange={(e) => setTierInterval(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-600 px-3 py-2 text-sm bg-transparent"
              />
            </div>
          </div>
          <button
            onClick={handleAddTier}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 text-sm"
          >
            {busy ? "Processing..." : "Add Tier"}
          </button>
        </div>
      </div>
    </div>
  );
}
