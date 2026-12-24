import { getStoreItem } from "./kits.js";

export const BASE_USDC_ADDRESS = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
export const ERC20_TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export const SOLANA_USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const SOLANA_NETWORK = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";

export const BASE_RPC_LIST = Object.freeze([
  "https://base-rpc.publicnode.com",
  "https://mainnet.base.org",
  "https://base.drpc.org",
  "https://1rpc.io/base"
]);

export const SOLANA_RPC_LIST = Object.freeze([
  "https://api.mainnet-beta.solana.com",
  "https://api.mainnet.solana.com",
  "https://solana-rpc.publicnode.com",
  "https://solana.drpc.org"
]);

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP = new Map([...BASE58_ALPHABET].map((ch, idx) => [ch, BigInt(idx)]));

export function decodeBase58(str) {
  if (typeof str !== "string" || str.length === 0) return null;
  let value = 0n;
  for (const ch of str) {
    const digit = BASE58_MAP.get(ch);
    if (digit === undefined) return null;
    value = value * 58n + digit;
  }
  const hex = value === 0n ? "" : value.toString(16).padStart(Math.ceil(value.toString(16).length / 2) * 2, "0");
  const bytes = [];
  for (const ch of str) {
    if (ch === "1") bytes.push(0);
    else break;
  }
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.slice(i, i + 2), 16));
  }
  return new Uint8Array(bytes);
}

export function normalizeTxHash(hash) {
  if (typeof hash !== "string") return null;
  const trimmed = hash.trim().toLowerCase();
  return /^0x[0-9a-f]{64}$/.test(trimmed) ? trimmed : null;
}

export function normalizeSolanaSignature(sig) {
  if (typeof sig !== "string") return null;
  const trimmed = sig.trim();
  if (trimmed.length < 64 || trimmed.length > 96) return null;
  const decoded = decodeBase58(trimmed);
  return decoded && decoded.length === 64 ? trimmed : null;
}

export function padAddressTopic(address) {
  const clean = address.trim().toLowerCase().replace(/^0x/, "");
  return "0x" + "0".repeat(24) + clean;
}

export function inspectReceiptForUsdcPayment(receipt, { payTo, minAmountAtomic }) {
  if (!receipt || typeof receipt !== "object") {
    return { paid: false, reason: "tx_not_found" };
  }
  if (receipt.status !== "0x1") {
    return { paid: false, reason: "tx_reverted", status: receipt.status };
  }
  const targetTopic = padAddressTopic(payTo);
  const logs = Array.isArray(receipt.logs) ? receipt.logs : [];
  let matchedTotal = 0n;
  let sender = null;
  let matchedTransfers = 0;

  for (const log of logs) {
    if (!log || typeof log !== "object") continue;
    if (String(log.address || "").toLowerCase() !== BASE_USDC_ADDRESS) continue;
    const topics = Array.isArray(log.topics) ? log.topics : [];
    if (topics.length < 3) continue;
    if (String(topics[0]).toLowerCase() !== ERC20_TRANSFER_TOPIC) continue;
    if (String(topics[2]).toLowerCase() !== targetTopic) continue;
    if (!/^0x[0-9a-fA-F]{64}$/.test(String(log.data || ""))) continue;

    matchedTotal += BigInt(log.data);
    matchedTransfers++;
    sender = "0x" + String(topics[1]).slice(-40).toLowerCase();
  }

  const required = BigInt(minAmountAtomic);
  if (matchedTransfers === 0) {
    return { paid: false, reason: "no_usdc_transfer_to_recipient", expectedRecipient: payTo };
  }
  if (matchedTotal < required) {
    return {
      paid: false,
      reason: "insufficient_amount",
      paidAtomic: matchedTotal.toString(10),
      requiredAtomic: required.toString(10)
    };
  }
  return {
    paid: true,
    chain: "base",
    network: "eip155:8453",
    asset: BASE_USDC_ADDRESS,
    payTo,
    from: sender,
    paidAtomic: matchedTotal.toString(10),
    blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : null,
    txHash: receipt.transactionHash
  };
}

export function inspectSolanaTxForUsdcPayment(txResult, { payTo, minAmountAtomic }) {
  if (!txResult || typeof txResult !== "object") {
    return { paid: false, reason: "tx_not_found" };
  }
  if (!txResult.meta || txResult.meta.err !== null) {
    return { paid: false, reason: "tx_failed", error: txResult.meta?.err ?? "missing_meta" };
  }

  const preMap = new Map();
  for (const b of Array.isArray(txResult.meta.preTokenBalances) ? txResult.meta.preTokenBalances : []) {
    if (b?.mint === SOLANA_USDC_MINT && b?.owner === payTo && /^\d+$/.test(String(b?.uiTokenAmount?.amount || ""))) {
      preMap.set(b.accountIndex, BigInt(b.uiTokenAmount.amount));
    }
  }

  let matchedTotal = 0n;
  let matchedAccounts = 0;
  for (const b of Array.isArray(txResult.meta.postTokenBalances) ? txResult.meta.postTokenBalances : []) {
    if (b?.mint !== SOLANA_USDC_MINT || b?.owner !== payTo) continue;
    const rawPost = String(b?.uiTokenAmount?.amount || "");
    if (!/^\d+$/.test(rawPost)) continue;
    const pre = preMap.get(b.accountIndex) ?? 0n;
    const post = BigInt(rawPost);
    if (post > pre) {
      matchedTotal += post - pre;
      matchedAccounts++;
    }
  }

  const required = BigInt(minAmountAtomic);
  if (matchedAccounts === 0) {
    return { paid: false, reason: "no_usdc_transfer_to_recipient", expectedRecipient: payTo };
  }
  if (matchedTotal < required) {
    return {
      paid: false,
      reason: "insufficient_amount",
      paidAtomic: matchedTotal.toString(10),
      requiredAtomic: required.toString(10)
    };
  }
  return {
    paid: true,
    chain: "solana",
    network: SOLANA_NETWORK,
    asset: SOLANA_USDC_MINT,
    payTo,
    paidAtomic: matchedTotal.toString(10),
    slot: txResult.slot ?? null,
    blockTime: txResult.blockTime ?? null
  };
}

export async function fetchBaseTransactionReceipt(txHash, { fetchImpl = fetch, rpcUrls = BASE_RPC_LIST } = {}) {
  let lastError = null;
  for (const rpcUrl of rpcUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetchImpl(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [txHash] }),
        signal: controller.signal
      });
      if (!res.ok) {
        lastError = `RPC ${rpcUrl} HTTP ${res.status}`;
        continue;
      }
      const json = await res.json();
      if (json.error) {
        lastError = json.error.message || "RPC error";
        continue;
      }
      return { ok: true, rpcUrl, receipt: json.result ?? null };
    } catch (err) {
      lastError = err.message;
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, error: lastError || "All Base RPC endpoints failed." };
}

export async function fetchSolanaTransaction(signature, { fetchImpl = fetch, rpcUrls = SOLANA_RPC_LIST } = {}) {
  let lastError = null;
  for (const rpcUrl of rpcUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetchImpl(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getTransaction",
          params: [signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }]
        }),
        signal: controller.signal
      });
      if (!res.ok) {
        lastError = `Solana RPC ${rpcUrl} HTTP ${res.status}`;
        continue;
      }
      const json = await res.json();
      if (json.error) {
        lastError = json.error.message || "Solana RPC error";
        continue;
      }
      return { ok: true, rpcUrl, tx: json.result ?? null };
    } catch (err) {
      lastError = err.message;
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, error: lastError || "All Solana RPC endpoints failed." };
}

export async function verifyKitPurchase({
  kitId,
  chain = "base",
  txHash,
  payTo,
  solanaPayTo,
  fetchImpl = fetch,
  rpcUrls
}) {
  const item = getStoreItem(kitId);
  if (!item) return { ok: false, status: 404, error: `Unknown kit '${kitId}'.` };

  const selectedChain = String(chain || "base").toLowerCase();
  if (selectedChain === "solana") {
    const cleanSig = normalizeSolanaSignature(txHash);
    if (!cleanSig) {
      return { ok: false, status: 400, error: "Invalid Solana signature (expected Base58-encoded 64-byte tx signature)." };
    }
    const rpcResult = await fetchSolanaTransaction(cleanSig, { fetchImpl, rpcUrls: rpcUrls || SOLANA_RPC_LIST });
    if (!rpcResult.ok) return { ok: false, status: 502, error: rpcResult.error };

    const check = inspectSolanaTxForUsdcPayment(rpcResult.tx, {
      payTo: solanaPayTo || payTo,
      minAmountAtomic: item.priceAtomic
    });
    return {
      ok: true,
      chain: "solana",
      signature: cleanSig,
      kit: { id: item.id, title: item.title, version: item.version, priceUsd: item.priceUsd, priceAtomic: item.priceAtomic, filename: item.filename },
      rpcUsed: rpcResult.rpcUrl,
      ...check,
      downloadUrl: check.paid
        ? `/api/store/download?kit=${encodeURIComponent(item.id)}&chain=solana&tx=${encodeURIComponent(cleanSig)}`
        : null
    };
  }

  if (selectedChain !== "base") {
    return { ok: false, status: 400, error: `Unsupported payment chain '${selectedChain}' (use 'base' or 'solana').` };
  }

  const cleanHash = normalizeTxHash(txHash);
  if (!cleanHash) return { ok: false, status: 400, error: "Invalid Base tx hash (expected 0x + 64 hex chars)." };

  const rpcResult = await fetchBaseTransactionReceipt(cleanHash, { fetchImpl, rpcUrls: rpcUrls || BASE_RPC_LIST });
  if (!rpcResult.ok) return { ok: false, status: 502, error: rpcResult.error };

  const check = inspectReceiptForUsdcPayment(rpcResult.receipt, { payTo, minAmountAtomic: item.priceAtomic });
  return {
    ok: true,
    chain: "base",
    kit: { id: item.id, title: item.title, version: item.version, priceUsd: item.priceUsd, priceAtomic: item.priceAtomic, filename: item.filename },
    rpcUsed: rpcResult.rpcUrl,
    ...check,
    downloadUrl: check.paid
      ? `/api/store/download?kit=${encodeURIComponent(item.id)}&chain=base&tx=${encodeURIComponent(cleanHash)}`
      : null
  };
}
