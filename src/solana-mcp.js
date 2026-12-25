import { decodeBase58, BASE_USDC_ADDRESS, SOLANA_USDC_MINT } from "./store.js";
import { STORE_CATALOG } from "./kits.js";

const SOL_RPCS = Object.freeze([
  "https://api.mainnet-beta.solana.com",
  "https://api.mainnet.solana.com",
  "https://solana-rpc.publicnode.com"
]);

export const SOLANA_MCP_TOOLS = [
  {
    name: "quick_solana_token_check",
    description: "Run a quick Solana SPL / Token-2022 rug-risk check (Base58 validation, mint/freeze authorities, permanent delegate, transfer fee). For full top-10 holder concentration + DexScreener rug score, upgrade to /api/v1/solana/rug-score ($0.01 Solana or Base USDC).",
    inputSchema: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana SPL token mint address (Base58)" } },
      required: ["mint"]
    }
  },
  {
    name: "check_solana_mint_authorities",
    description: "Fetch exact Solana Mainnet SPL mint authorities, decimals, supply, and Token-2022 extensions via jsonParsed RPC. For full token audit with top holders, use /api/v1/solana/token-audit ($0.01 USDC).",
    inputSchema: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana SPL token mint address (Base58)" } },
      required: ["mint"]
    }
  },
  {
    name: "get_solana_dex_liquidity",
    description: "Fetch live Solana DEX pairs (Raydium, PumpSwap, Orca, Meteora) via DexScreener with liquidity USD, 24h volume, and FDV/liquidity ratio. For deeper multi-chain intel, use /api/v1/crypto/dex-intel ($0.005 USDC).",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Solana token symbol or mint address (e.g. BONK, JUP, EPjFWdd...)" } },
      required: ["query"]
    }
  },
  {
    name: "list_solana_paid_x402_apis",
    description: "List live dual-rail Solana SPL USDC (gas-sponsored via PayAI feePayer) x402 v2 paid API endpoints from ChainLens.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "get_solana_agent_kits",
    description: "List ChainLens non-custodial Solana & Base USDC downloadable developer kits ($9-$19 USDC), including polymarket-solana-agent-kit.",
    inputSchema: { type: "object", properties: {} }
  }
];

async function fetchJson(url, opts = {}, ms = 5500, fetchImpl = fetch) {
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

async function fetchSolanaMintParsed(mint, fetchImpl = fetch) {
  const decoded = decodeBase58(mint);
  if (!decoded || decoded.length !== 32) {
    return { ok: false, mint, validBase58Pubkey: false, error: "Invalid Solana Base58 mint (expected 32 decoded bytes)." };
  }
  let lastErr = "Solana RPC unavailable";
  for (const rpc of SOL_RPCS) {
    try {
      const data = await fetchJson(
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
      if (!val?.data?.parsed?.info) {
        return { ok: false, mint, validBase58Pubkey: true, error: "Account not found or not a parsed SPL Mint." };
      }
      return { ok: true, rpcUsed: rpc, program: val.data.program, owner: val.owner, info: val.data.parsed.info };
    } catch (err) {
      lastErr = err.message;
    }
  }
  return { ok: false, mint, validBase58Pubkey: true, error: lastErr };
}

export async function executeSolanaMcpTool(name, args = {}, { apiBase, basePayTo, solanaPayTo, env = {}, fetchImpl = fetch }) {
  if (name === "quick_solana_token_check") {
    const mint = String(args.mint || "").trim();
    const res = await fetchSolanaMintParsed(mint, fetchImpl);
    if (!res.ok) return res;
    const { info, program } = res;
    let riskScore = 0;
    const flags = [];
    if (info.mintAuthority) { riskScore += 35; flags.push("ACTIVE_MINT_AUTHORITY"); }
    if (info.freezeAuthority) { riskScore += 30; flags.push("ACTIVE_FREEZE_AUTHORITY"); }
    const exts = (Array.isArray(info.extensions) ? info.extensions : []).map((e) => e.extension);
    if (exts.includes("permanentDelegate")) { riskScore += 35; flags.push("PERMANENT_DELEGATE"); }
    if (exts.includes("transferFeeConfig")) { riskScore += 15; flags.push("TRANSFER_FEE_CONFIG"); }
    if (exts.includes("mintCloseAuthority")) { riskScore += 10; flags.push("MINT_CLOSE_AUTHORITY"); }
    riskScore = Math.min(100, riskScore);
    const riskLevel = riskScore >= 65 ? "critical" : riskScore >= 35 ? "high" : riskScore >= 15 ? "medium" : "low";
    return {
      ok: true,
      mint,
      program,
      decimals: info.decimals,
      supply: info.supply,
      mintAuthority: info.mintAuthority || null,
      freezeAuthority: info.freezeAuthority || null,
      extensions: exts,
      riskScore,
      riskLevel,
      flags,
      upgradeX402: {
        endpoint: `${apiBase}/api/v1/solana/rug-score?mint=${encodeURIComponent(mint)}`,
        price: "$0.01 USDC (Solana SPL or Base)",
        solanaPayTo
      }
    };
  }

  if (name === "check_solana_mint_authorities") {
    const mint = String(args.mint || "").trim();
    const res = await fetchSolanaMintParsed(mint, fetchImpl);
    if (!res.ok) return res;
    return {
      ok: true,
      mint,
      program: res.program,
      owner: res.owner,
      decimals: res.info.decimals,
      supply: res.info.supply,
      isInitialized: Boolean(res.info.isInitialized),
      mintAuthority: res.info.mintAuthority || null,
      freezeAuthority: res.info.freezeAuthority || null,
      extensions: (Array.isArray(res.info.extensions) ? res.info.extensions : []).map((e) => e.extension),
      rpcUsed: res.rpcUsed,
      upgradeX402: {
        endpoint: `${apiBase}/api/v1/solana/token-audit?mint=${encodeURIComponent(mint)}`,
        price: "$0.01 USDC (Solana SPL or Base)"
      }
    };
  }

  if (name === "get_solana_dex_liquidity") {
    const q = String(args.query || "").trim();
    if (!q || q.length > 80) return { ok: false, error: "Query must be 1-80 characters." };
    const data = await fetchJson(
      `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(q)}`,
      { headers: { Accept: "application/json" } },
      6000,
      fetchImpl
    );
    const pairs = (Array.isArray(data.pairs) ? data.pairs : [])
      .filter((p) => p?.chainId === "solana")
      .slice(0, 6)
      .map((p) => {
        const liq = Number(p.liquidity?.usd || 0);
        const fdv = Number(p.fdv || 0);
        return {
          dexId: p.dexId,
          pairAddress: p.pairAddress,
          baseSymbol: p.baseToken?.symbol,
          baseMint: p.baseToken?.address,
          priceUsd: p.priceUsd,
          liquidityUsd: liq,
          volume24h: Number(p.volume?.h24 || 0),
          fdv: fdv || null,
          fdvToLiqRatio: liq > 0 && fdv > 0 ? Number((fdv / liq).toFixed(2)) : null
        };
      });
    return {
      ok: true,
      chain: "solana",
      query: q,
      pairCount: pairs.length,
      pairs,
      upgradeX402: {
        endpoint: `${apiBase}/api/v1/crypto/dex-intel?query=${encodeURIComponent(q)}`,
        price: "$0.005 USDC (Solana SPL or Base)"
      }
    };
  }

  if (name === "list_solana_paid_x402_apis") {
    const res = env.X402_API
      ? await env.X402_API.fetch(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } })
      : await fetchImpl(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } });
    if (!res.ok) return { ok: false, error: `Upstream HTTP ${res.status}` };
    const cat = await res.json();
    const endpoints = Array.isArray(cat.endpoints) ? cat.endpoints : [];
    return {
      ok: true,
      solanaNetwork: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
      solanaUsdcMint: SOLANA_USDC_MINT,
      solanaPayTo,
      basePayTo,
      totalEndpoints: endpoints.length,
      solanaFocused: endpoints.filter((e) => /solana|dex|rug|wallet|tx/i.test(String(e.url || "") + String(e.description || ""))),
      allEndpoints: endpoints
    };
  }

  if (name === "get_solana_agent_kits") {
    return {
      ok: true,
      storeUrl: "https://chainlens-web.dlagdhi.workers.dev/store",
      acceptedRails: [
        { chain: "solana", asset: SOLANA_USDC_MINT, payTo: solanaPayTo },
        { chain: "base", asset: BASE_USDC_ADDRESS, payTo: basePayTo }
      ],
      items: STORE_CATALOG.map(({ id, title, priceUsd, priceAtomic, filename }) => ({ id, title, priceUsd, priceAtomic, filename }))
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export async function handleSolanaRemoteMcp(msg, ctx) {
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
        serverInfo: { name: "solana-rugcheck-mcp", version: "1.0.0" }
      }
    };
  }
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: SOLANA_MCP_TOOLS } };
  if (method === "tools/call") {
    try {
      const data = await executeSolanaMcpTool(params.name, params.arguments || {}, ctx);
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
