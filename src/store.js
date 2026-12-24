import { getStoreItem } from "./kits.js";

export const BASE_USDC_ADDRESS = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
export const ERC20_TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export const BASE_RPC_LIST = Object.freeze([
  "https://base-rpc.publicnode.com",
  "https://mainnet.base.org",
  "https://base.drpc.org",
  "https://1rpc.io/base"
]);

export function normalizeTxHash(hash) {
  if (typeof hash !== "string") return null;
  const trimmed = hash.trim().toLowerCase();
  return /^0x[0-9a-f]{64}$/.test(trimmed) ? trimmed : null;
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
    network: "eip155:8453",
    asset: BASE_USDC_ADDRESS,
    payTo,
    from: sender,
    paidAtomic: matchedTotal.toString(10),
    blockNumber: receipt.blockNumber ? parseInt(receipt.blockNumber, 16) : null,
    txHash: receipt.transactionHash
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

export async function verifyKitPurchase({ kitId, txHash, payTo, fetchImpl = fetch, rpcUrls = BASE_RPC_LIST }) {
  const item = getStoreItem(kitId);
  if (!item) return { ok: false, status: 404, error: `Unknown kit '${kitId}'.` };
  const cleanHash = normalizeTxHash(txHash);
  if (!cleanHash) return { ok: false, status: 400, error: "Invalid tx hash (expected 0x + 64 hex chars)." };

  const rpcResult = await fetchBaseTransactionReceipt(cleanHash, { fetchImpl, rpcUrls });
  if (!rpcResult.ok) return { ok: false, status: 502, error: rpcResult.error };

  const check = inspectReceiptForUsdcPayment(rpcResult.receipt, { payTo, minAmountAtomic: item.priceAtomic });
  return {
    ok: true,
    kit: { id: item.id, title: item.title, version: item.version, priceUsd: item.priceUsd, priceAtomic: item.priceAtomic, filename: item.filename },
    rpcUsed: rpcResult.rpcUrl,
    ...check,
    downloadUrl: check.paid ? `/api/store/download?kit=${encodeURIComponent(item.id)}&tx=${encodeURIComponent(cleanHash)}` : null
  };
}
