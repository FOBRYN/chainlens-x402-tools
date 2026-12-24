import { decodeBase58 } from "./store.js";
import { STORE_CATALOG } from "./kits.js";
import { BASE_USDC_ADDRESS, SOLANA_USDC_MINT } from "./store.js";

const GAS_RPCS = Object.freeze({
  base: ["https://base-rpc.publicnode.com", "https://mainnet.base.org", "https://base.drpc.org"],
  ethereum: ["https://ethereum-rpc.publicnode.com", "https://cloudflare-eth.com"],
  arbitrum: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com"],
  optimism: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com"],
  polygon: ["https://polygon-bor-rpc.publicnode.com", "https://polygon-rpc.com"]
});

const SOL_RPCS = Object.freeze([
  "https://api.mainnet-beta.solana.com",
  "https://api.mainnet.solana.com",
  "https://solana-rpc.publicnode.com"
]);

export const DEFI_REMOTE_TOOLS = [
  {
    name: "get_polymarket_preview",
    description: "Fetch top active high-volume Polymarket markets (free preview). For full multi-outcome mispricing, spread, and closing-soon arb scanner, use paid x402 endpoint /api/v1/crypto/polymarket-arb ($0.01 Base/Solana USDC).",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", minimum: 1, maximum: 10, default: 5, description: "Number of markets to preview (max 10)" }
      }
    }
  },
  {
    name: "get_dexscreener_snapshot",
    description: "Fetch top DexScreener DEX pair snapshot (liquidity, 24h volume, FDV, price) for a token symbol or address (free preview). For rug ratio & multi-pair scoring, use /api/v1/crypto/dex-intel ($0.005 USDC).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Token symbol, name, or contract/mint address (e.g. USDC, WETH, BONK)" }
      },
      required: ["query"]
    }
  },
  {
    name: "get_evm_gas_snapshot",
    description: "Fetch live EIP-1559 baseFeePerGas (gwei) across Base, Ethereum, Arbitrum, Optimism, or Polygon (free preview). For percentile priority fees & congestion score, use /api/v1/evm/gas-oracle ($0.005 USDC).",
    inputSchema: {
      type: "object",
      properties: {
        chain: { type: "string", enum: ["base", "ethereum", "arbitrum", "optimism", "polygon"], default: "base" }
      }
    }
  },
  {
    name: "check_solana_rug_quick",
    description: "Validate a Solana SPL/Token-2022 mint Base58 key and check active mint/freeze authorities via live mainnet RPC (free preview). For full holder concentration + DEX liquidity rug score, use /api/v1/solana/rug-score ($0.01 USDC).",
    inputSchema: {
      type: "object",
      properties: {
        mint: { type: "string", description: "Solana SPL token mint address (Base58)" }
      },
      required: ["mint"]
    }
  },
  {
    name: "list_chainlens_x402_alpha_apis",
    description: "List all live ChainLens dual-rail (Base + Solana SPL USDC) x402 v2 paid endpoints synced live from /.well-known/x402.json.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "get_starter_kit_store",
    description: "Return ChainLens non-custodial dual-rail Base & Solana USDC developer starter kits ($9-$19 USDC, including polymarket-solana-agent-kit).",
    inputSchema: { type: "object", properties: {} }
  }
];

async function fetchJsonTimeout(url, opts = {}, ms = 5000, fetchImpl = fetch) {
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

export async function executeDefiTool(name, args = {}, { apiBase, basePayTo, solanaPayTo, env = {}, fetchImpl = fetch }) {
  if (name === "get_polymarket_preview") {
    const limit = Math.max(1, Math.min(10, Number(args.limit) || 5));
    const data = await fetchJsonTimeout(
      `https://gamma-api.polymarket.com/markets?active=true&closed=false&order=volume24hr&ascending=false&limit=${limit}`,
      { headers: { Accept: "application/json", "User-Agent": "chainlens-defi-mcp/1.0" } },
      6000,
      fetchImpl
    );
    const markets = (Array.isArray(data) ? data : []).slice(0, limit).map((m) => ({
      question: m.question,
      slug: m.slug,
      volume24hr: Number(m.volume24hr || 0),
      liquidity: Number(m.liquidity || 0),
      outcomePrices: m.outcomePrices,
      endDate: m.endDate
    }));
    return {
      ok: true,
      previewCount: markets.length,
      markets,
      upgradeX402: {
        endpoint: `${apiBase}/api/v1/crypto/polymarket-arb?limit=15`,
        price: "$0.01 USDC (Base or Solana)",
        kit: "https://chainlens-web.dlagdhi.workers.dev/store#polymarket-solana-agent-kit"
      }
    };
  }

  if (name === "get_dexscreener_snapshot") {
    const q = String(args.query || "").trim();
    if (!q || q.length > 80) return { ok: false, error: "Query must be 1-80 characters." };
    const data = await fetchJsonTimeout(
      `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(q)}`,
      { headers: { Accept: "application/json" } },
      6000,
      fetchImpl
    );
    const pairs = (Array.isArray(data.pairs) ? data.pairs : []).slice(0, 5).map((p) => ({
      chainId: p.chainId,
      dexId: p.dexId,
      pairAddress: p.pairAddress,
      baseSymbol: p.baseToken?.symbol,
      quoteSymbol: p.quoteToken?.symbol,
      priceUsd: p.priceUsd,
      liquidityUsd: p.liquidity?.usd ?? 0,
      volume24h: p.volume?.h24 ?? 0,
      fdv: p.fdv ?? null
    }));
    return {
      ok: true,
      query: q,
      pairs,
      upgradeX402: {
        endpoint: `${apiBase}/api/v1/crypto/dex-intel?query=${encodeURIComponent(q)}`,
        price: "$0.005 USDC (Base or Solana)"
      }
    };
  }

  if (name === "get_evm_gas_snapshot") {
    const chain = String(args.chain || "base").toLowerCase();
    const rpcs = GAS_RPCS[chain];
    if (!rpcs) return { ok: false, error: `Unsupported chain '${chain}'.` };
    let lastErr = "RPC unavailable";
    for (const rpc of rpcs) {
      try {
        const res = await fetchJsonTimeout(
          rpc,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_gasPrice", params: [] })
          },
          4500,
          fetchImpl
        );
        if (res.result) {
          const wei = BigInt(res.result);
          const gwei = Number(wei) / 1e9;
          return {
            ok: true,
            chain,
            gasPriceWei: wei.toString(10),
            gasPriceGwei: Number(gwei.toFixed(6)),
            rpcUsed: rpc,
            upgradeX402: {
              endpoint: `${apiBase}/api/v1/evm/gas-oracle?chain=${chain}`,
              price: "$0.005 USDC (Base or Solana)"
            }
          };
        }
      } catch (err) {
        lastErr = err.message;
      }
    }
    return { ok: false, error: lastErr };
  }

  if (name === "check_solana_rug_quick") {
    const mint = String(args.mint || "").trim();
    const decoded = decodeBase58(mint);
    if (!decoded || decoded.length !== 32) {
      return { ok: false, mint, validBase58Pubkey: false, error: "Invalid Solana Base58 mint (must decode to 32 bytes)." };
    }
    let lastErr = "Solana RPC unavailable";
    for (const rpc of SOL_RPCS) {
      try {
        const data = await fetchJsonTimeout(
          rpc,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getAccountInfo", params: [mint, { encoding: "jsonParsed" }] })
          },
          5500,
          fetchImpl
        );
        if (data.error) { lastErr = data.error.message; continue; }
        const val = data.result?.value;
        if (!val?.data?.parsed?.info) return { ok: false, mint, validBase58Pubkey: true, error: "Account is not a parsed SPL Mint." };
        const info = val.data.parsed.info;
        const flags = [];
        if (info.mintAuthority) flags.push("ACTIVE_MINT_AUTHORITY");
        if (info.freezeAuthority) flags.push("ACTIVE_FREEZE_AUTHORITY");
        const exts = (Array.isArray(info.extensions) ? info.extensions : []).map((e) => e.extension);
        if (exts.includes("permanentDelegate")) flags.push("PERMANENT_DELEGATE");
        if (exts.includes("transferFeeConfig")) flags.push("TRANSFER_FEE_CONFIG");
        return {
          ok: true,
          mint,
          program: val.data.program,
          decimals: info.decimals,
          supply: info.supply,
          mintAuthority: info.mintAuthority || null,
          freezeAuthority: info.freezeAuthority || null,
          extensions: exts,
          flags,
          riskLevel: flags.includes("PERMANENT_DELEGATE") ? "critical" : flags.length ? "high" : "low",
          upgradeX402: {
            endpoint: `${apiBase}/api/v1/solana/rug-score?mint=${encodeURIComponent(mint)}`,
            price: "$0.01 USDC (Base or Solana)"
          }
        };
      } catch (err) {
        lastErr = err.message;
      }
    }
    return { ok: false, mint, validBase58Pubkey: true, error: lastErr };
  }

  if (name === "list_chainlens_x402_alpha_apis") {
    const res = env.X402_API
      ? await env.X402_API.fetch(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } })
      : await fetchImpl(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } });
    return res.ok ? await res.json() : { ok: false, error: `Upstream HTTP ${res.status}` };
  }

  if (name === "get_starter_kit_store") {
    return {
      ok: true,
      storeUrl: "https://chainlens-web.dlagdhi.workers.dev/store",
      paymentRails: [
        { chain: "base", asset: BASE_USDC_ADDRESS, payTo: basePayTo },
        { chain: "solana", asset: SOLANA_USDC_MINT, payTo: solanaPayTo }
      ],
      items: STORE_CATALOG.map(({ id, title, priceUsd, priceAtomic, filename }) => ({ id, title, priceUsd, priceAtomic, filename }))
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export async function handleDefiRemoteMcp(msg, ctx) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
    return { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid JSON-RPC 2.0 Request" } };
  }
  if (msg.id === undefined) return null;
  const { id, method, params = {} } = msg;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params.protocolVersion || "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "chainlens-defi-mcp", version: "1.0.0" }
      }
    };
  }
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: DEFI_REMOTE_TOOLS } };
  if (method === "tools/call") {
    try {
      const data = await executeDefiTool(params.name, params.arguments || {}, ctx);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], isError: data?.ok === false }
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify({ ok: false, error: err.message }) }], isError: true }
      };
    }
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}
