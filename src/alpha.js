import { BASE_RPC_LIST, SOLANA_RPC_LIST } from "./store.js";

export const DEFAULT_POLYALPHA_BASE = "https://polyalpha-x402-api.dlagdhi.workers.dev";

export function parsePolymarketMarkets(rows, limit = 6) {
  const list = Array.isArray(rows) ? rows : [];
  return list.slice(0, limit).map((m) => {
    let prices = [];
    try {
      prices = typeof m.outcomePrices === "string" ? JSON.parse(m.outcomePrices) : Array.isArray(m.outcomePrices) ? m.outcomePrices : [];
    } catch {
      prices = [];
    }
    const yes = Number(prices[0] ?? 0);
    const no = Number(prices[1] ?? 0);
    const sum = prices.map(Number).filter(Number.isFinite).reduce((a, b) => a + b, 0);
    return {
      question: m.question || "Untitled market",
      slug: m.slug || "",
      yesPct: Number((yes * 100).toFixed(1)),
      noPct: Number((no * 100).toFixed(1)),
      sumPrices: Number(sum.toFixed(4)),
      volume24hrUsd: Math.round(Number(m.volume24hr || 0)),
      liquidityUsd: Math.round(Number(m.liquidity || 0)),
      endDate: m.endDate || null
    };
  });
}

export function parseHyperliquidFunding(payload, limit = 8) {
  if (!Array.isArray(payload) || payload.length < 2) return [];
  const universe = Array.isArray(payload[0]?.universe) ? payload[0].universe : [];
  const ctxs = Array.isArray(payload[1]) ? payload[1] : [];
  const merged = [];
  const n = Math.min(universe.length, ctxs.length);
  for (let i = 0; i < n; i++) {
    const sym = universe[i]?.name;
    const ctx = ctxs[i];
    if (!sym || !ctx) continue;
    const vol = Number(ctx.dayNtlVlm || 0);
    if (vol < 250000) continue; // skip illiquid dust markets
    const hourly = Number(ctx.funding || 0);
    const annualizedAprPct = Number((hourly * 24 * 365 * 100).toFixed(2));
    merged.push({
      coin: sym,
      markPx: ctx.markPx,
      hourlyFundingPct: Number((hourly * 100).toFixed(5)),
      annualizedAprPct,
      volume24hUsd: Math.round(vol),
      openInterest: Number(ctx.openInterest || 0)
    });
  }
  merged.sort((a, b) => Math.abs(b.annualizedAprPct) - Math.abs(a.annualizedAprPct));
  return merged.slice(0, limit);
}

async function fetchJsonWithTimeout(url, opts = {}, ms = 5500, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetchImpl(url, { ...opts, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBaseGasGwei(fetchImpl = fetch) {
  for (const rpc of BASE_RPC_LIST) {
    try {
      const data = await fetchJsonWithTimeout(
        rpc,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_gasPrice", params: [] })
        },
        4000,
        fetchImpl
      );
      if (data?.result) {
        return { ok: true, chain: "base", gwei: Number((Number(BigInt(data.result)) / 1e9).toFixed(6)), rpcUsed: rpc };
      }
    } catch {
      // try next
    }
  }
  return { ok: false, chain: "base", gwei: null };
}

async function fetchSolanaPriorityFee(fetchImpl = fetch) {
  for (const rpc of SOLANA_RPC_LIST) {
    try {
      const data = await fetchJsonWithTimeout(
        rpc,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getRecentPrioritizationFees", params: [] })
        },
        4500,
        fetchImpl
      );
      if (Array.isArray(data?.result) && data.result.length) {
        const fees = data.result.map((x) => Number(x.prioritizationFee || 0)).sort((a, b) => a - b);
        const median = fees[Math.floor(fees.length / 2)];
        return { ok: true, chain: "solana", baseFeeLamports: 5000, medianPriorityMicroLamports: median, rpcUsed: rpc };
      }
    } catch {
      // try next
    }
  }
  return { ok: true, chain: "solana", baseFeeLamports: 5000, medianPriorityMicroLamports: 0, note: "base_fee_fallback" };
}

export async function buildAlphaSnapshot({
  apiBase,
  polyAlphaBase = DEFAULT_POLYALPHA_BASE,
  env = {},
  fetchImpl = fetch
}) {
  const [pmRes, hlRes, baseGas, solGas, polyCatRes] = await Promise.allSettled([
    fetchJsonWithTimeout(
      "https://gamma-api.polymarket.com/markets?active=true&closed=false&order=volume24hr&ascending=false&limit=6",
      { headers: { Accept: "application/json", "User-Agent": "chainlens-web-alpha/1.0" } },
      6000,
      fetchImpl
    ),
    fetchJsonWithTimeout(
      "https://api.hyperliquid.xyz/info",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "metaAndAssetCtxs" }) },
      6000,
      fetchImpl
    ),
    fetchBaseGasGwei(fetchImpl),
    fetchSolanaPriorityFee(fetchImpl),
    env.POLYALPHA_API
      ? env.POLYALPHA_API.fetch(`${polyAlphaBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : null))
      : fetchJsonWithTimeout(`${polyAlphaBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } }, 4500, fetchImpl)
  ]);

  const polymarket = pmRes.status === "fulfilled" ? parsePolymarketMarkets(pmRes.value, 6) : [];
  const hyperliquid = hlRes.status === "fulfilled" ? parseHyperliquidFunding(hlRes.value, 8) : [];
  const polyCatalog = polyCatRes.status === "fulfilled" && polyCatRes.value ? polyCatRes.value : null;

  return {
    ok: true,
    timestamp: new Date().toISOString(),
    polymarket,
    hyperliquid,
    gas: {
      base: baseGas.status === "fulfilled" ? baseGas.value : { ok: false },
      solana: solGas.status === "fulfilled" ? solGas.value : { ok: false }
    },
    polyAlphaApi: {
      baseUrl: polyAlphaBase,
      transport: env.POLYALPHA_API ? "service_binding" : "http",
      endpointCount: Array.isArray(polyCatalog?.endpoints) ? polyCatalog.endpoints.length : 0,
      endpoints: Array.isArray(polyCatalog?.endpoints) ? polyCatalog.endpoints : []
    },
    conversions: {
      starterKitUrl: "/store#polymarket-solana-agent-kit",
      starterKitPrice: "$19.00 USDC (Base or Solana)",
      polyAlphaArbEndpoint: `${polyAlphaBase}/api/v1/polymarket/arbitrage`,
      polyAlphaFundingEndpoint: `${polyAlphaBase}/api/v1/crypto/funding-rates`,
      chainlensGasEndpoint: `${apiBase}/api/v1/evm/gas-oracle?chain=base`
    }
  };
}
