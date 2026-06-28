"use client";

import { Client, networks, Tier, Subscription, BillingRecord } from "contract";
import type { SignTransaction } from "@stellar/stellar-sdk/contract";

const RPC_URL = "https://soroban-testnet.stellar.org";
const network = networks.testnet;

async function getFreighterSignFn(): Promise<SignTransaction> {
  const freighterModule = await import("@stellar/freighter-api");
  return async (xdr: string, opts?) => {
    const { signTransaction } = freighterModule;
    const result = await signTransaction(xdr, {
      networkPassphrase: opts?.networkPassphrase ?? network.networkPassphrase,
    });
    return { signedTxXdr: result.signedTxXdr };
  };
}

function createClient(signTransaction?: SignTransaction) {
  return new Client({
    rpcUrl: RPC_URL,
    networkPassphrase: network.networkPassphrase,
    contractId: network.contractId,
    ...(signTransaction ? { signTransaction } : {}),
  });
}

// --- Wallet ---

export async function connectWallet(): Promise<string> {
  const freighterModule = await import("@stellar/freighter-api");
  const { getAddress, isAllowed, requestAccess } = freighterModule;

  const allowed = await isAllowed();
  if (!allowed) {
    await requestAccess();
  }

  const { address } = await getAddress();
  return address;
}

// --- State-changing (write) methods ---

export async function initContract(admin: string) {
  const signTransaction = await getFreighterSignFn();
  const client = createClient(signTransaction);
  const tx = await client.init({ admin });
  await tx.signAndSend();
}

export async function addTier(
  tierId: string,
  name: string,
  amount: number,
  intervalSecs: number
) {
  const signTransaction = await getFreighterSignFn();
  const client = createClient(signTransaction);
  const tx = await client.add_tier({
    tier_id: tierId,
    name,
    amount: BigInt(amount),
    interval_secs: BigInt(intervalSecs),
  });
  await tx.signAndSend();
}

export async function subscribe(
  subscriber: string,
  tierId: string,
  token: string
) {
  const signTransaction = await getFreighterSignFn();
  const client = createClient(signTransaction);
  const tx = await client.subscribe({ subscriber, tier_id: tierId, token });
  await tx.signAndSend();
}

export async function deposit(from: string, token: string, amount: number) {
  const signTransaction = await getFreighterSignFn();
  const client = createClient(signTransaction);
  const tx = await client.deposit({ from, token, amount: BigInt(amount) });
  await tx.signAndSend();
}

export async function withdraw(to: string, token: string, amount: number) {
  const signTransaction = await getFreighterSignFn();
  const client = createClient(signTransaction);
  const tx = await client.withdraw({ to, token, amount: BigInt(amount) });
  await tx.signAndSend();
}

export async function cancelSubscription(subscriber: string) {
  const signTransaction = await getFreighterSignFn();
  const client = createClient(signTransaction);
  const tx = await client.cancel({ subscriber });
  await tx.signAndSend();
}

export async function processRenewals() {
  const signTransaction = await getFreighterSignFn();
  const client = createClient(signTransaction);
  const tx = await client.process_renewals();
  await tx.signAndSend();
}

// --- Read-only methods ---

export async function getTier(tierId: string): Promise<Tier> {
  const client = createClient();
  const tx = await client.get_tier({ tier_id: tierId });
  return tx.result;
}

export async function getBalance(subscriber: string): Promise<bigint> {
  const client = createClient();
  const tx = await client.get_balance({ subscriber });
  return tx.result;
}

export async function getSubscription(
  subscriber: string
): Promise<Subscription | undefined> {
  const client = createClient();
  const tx = await client.get_subscription({ subscriber });
  return tx.result;
}

export async function getBillingHistory(
  subscriber: string
): Promise<BillingRecord[]> {
  const client = createClient();
  const tx = await client.get_billing_history({ subscriber });
  return tx.result;
}
