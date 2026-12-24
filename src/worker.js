import { decodeCalldata, normalizeHex } from "./decoder.js";
import { inspectBytecode } from "./bytecode.js";
import { decodePaymentRequiredHeader, isAllowedX402Url } from "./x402.js";
import { renderAppHtml } from "./ui.js";

const DEFAULT_API_BASE = "https://chainlens-x402-api.dlagdhi.workers.dev";
const DEFAULT_BASE_PAYTO = "0xA8B6fe1027abf8fa68eB462884015d8a1967e6cA";
const DEFAULT_SOL_PAYTO = "5Kbegb4P6CjYbFBzA8EoQxsSSMmADHcUj3CQ8h4x6XDF";

const PUBLIC_RPCS = Object.freeze({
  base: "https://mainnet.base.org",
  ethereum: "https://cloudflare-eth.com",
  arbitrum: "https://arb1.arbitrum.io/rpc",
  optimism: "https://mainnet.optimism.io",
  polygon: "https://polygon-rpc.com",
  bsc: "https://bsc-dataseed.binance.org"
});

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      ...SECURITY_HEADERS
    }
  });
}

async function fetch4Byte(selector) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`https://www.4byte.directory/api/v1/signatures/?hex_signature=${encodeURIComponent(selector)}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.results) ? data.results.slice(0, 5).map((r) => r.text_signature) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    const apiBase = env.X402_API_BASE || DEFAULT_API_BASE;
    const basePayTo = env.BASE_USDC_PAYTO || DEFAULT_BASE_PAYTO;
    const solanaPayTo = env.SOLANA_USDC_PAYTO || DEFAULT_SOL_PAYTO;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(renderAppHtml({ apiBase, basePayTo, solanaPayTo }), {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=300",
          ...SECURITY_HEADERS
        }
      });
    }

    if (url.pathname === "/health") {
      return json({
        ok: true,
        service: "chainlens-web",
        upstreamX402Api: apiBase,
        payToBaseUsdc: basePayTo,
        payToSolanaUsdc: solanaPayTo,
        timestamp: new Date().toISOString()
      });
    }

    if (url.pathname === "/api/free/decode" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ ok: false, error: "Invalid JSON body." }, 400);
      }
      if (typeof body?.calldata !== "string" || body.calldata.length > 65536) {
        return json({ ok: false, error: "Field 'calldata' must be a hex string <= 65536 chars." }, 400);
      }
      const decoded = decodeCalldata(body.calldata);
      if (!decoded.ok) return json(decoded, 400);
      if (!decoded.match && decoded.selector && body.lookup4byte) {
        decoded.fourByteMatches = await fetch4Byte(decoded.selector);
      }
      return json(decoded);
    }

    if (url.pathname === "/api/free/inspect-bytecode" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ ok: false, error: "Invalid JSON body." }, 400);
      }
      if (typeof body?.bytecode !== "string" || body.bytecode.length > 131072) {
        return json({ ok: false, error: "Field 'bytecode' must be a hex string <= 131072 chars." }, 400);
      }
      const report = inspectBytecode(body.bytecode);
      return json(report, report.ok ? 200 : 400);
    }

    if (url.pathname === "/api/free/bytecode" && request.method === "GET") {
      const chain = (url.searchParams.get("chain") || "base").toLowerCase();
      const address = (url.searchParams.get("address") || "").trim();
      const rpcUrl = PUBLIC_RPCS[chain];
      if (!rpcUrl) return json({ ok: false, error: `Unsupported chain '${chain}'.` }, 400);
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return json({ ok: false, error: "Invalid EVM address." }, 400);

      try {
        const rpcRes = await fetch(rpcUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getCode", params: [address, "latest"] })
        });
        if (!rpcRes.ok) return json({ ok: false, error: `RPC returned HTTP ${rpcRes.status}.` }, 502);
        const rpcJson = await rpcRes.json();
        if (rpcJson.error) return json({ ok: false, error: rpcJson.error.message || "RPC error." }, 502);
        const bytecode = normalizeHex(rpcJson.result || "0x");
        const report = inspectBytecode(bytecode || "0x");
        return json({ ...report, chain, address, upgradeToX402: `${apiBase}/api/v1/evm/audit?address=${address}&chain=${chain}` });
      } catch (err) {
        return json({ ok: false, error: `RPC fetch failed: ${err.message}` }, 502);
      }
    }

    if (url.pathname === "/api/live-catalog" && request.method === "GET") {
      try {
        const upstreamFetch = (path) =>
          env.X402_API
            ? env.X402_API.fetch(`${apiBase}${path}`, { headers: { Accept: "application/json" } })
            : fetch(`${apiBase}${path}`, { headers: { Accept: "application/json" } });
        const [catRes, healthRes] = await Promise.all([
          upstreamFetch("/.well-known/x402.json"),
          upstreamFetch("/health")
        ]);
        if (!catRes.ok) return json({ ok: false, error: `Upstream catalog returned HTTP ${catRes.status}.` }, 502);
        const catalog = await catRes.json();
        const health = healthRes.ok ? await healthRes.json() : null;
        return json({ ok: true, transport: env.X402_API ? "service_binding" : "http", catalog, health });
      } catch (err) {
        return json({ ok: false, error: `Upstream unreachable: ${err.message}` }, 502);
      }
    }

    if (url.pathname === "/api/live-probe" && request.method === "POST") {
      let reqBody;
      try {
        reqBody = await request.json();
      } catch {
        return json({ ok: false, error: "Invalid JSON body." }, 400);
      }
      const targetUrl = String(reqBody?.url || "");
      const method = reqBody?.method === "POST" ? "POST" : "GET";
      if (!isAllowedX402Url(targetUrl, apiBase)) {
        return json({ ok: false, error: "Only ChainLens x402 API routes (/api/*) may be probed." }, 403);
      }
      try {
        const fetcher = env.X402_API ? env.X402_API.fetch.bind(env.X402_API) : fetch;
        const upstreamRes = await fetcher(targetUrl, {
          method,
          headers: method === "POST" ? { "Content-Type": "application/json" } : {},
          body: method === "POST" ? JSON.stringify(reqBody?.body || {}) : undefined
        });
        const paymentHeader = upstreamRes.headers.get("PAYMENT-REQUIRED") || upstreamRes.headers.get("payment-required");
        const decodedHeader = decodePaymentRequiredHeader(paymentHeader);
        const text = await upstreamRes.text();
        return json({
          ok: true,
          transport: env.X402_API ? "service_binding" : "http",
          url: targetUrl,
          method,
          status: upstreamRes.status,
          paymentRequired: decodedHeader,
          responsePreview: text.slice(0, 400)
        });
      } catch (err) {
        return json({ ok: false, error: `Probe failed: ${err.message}` }, 502);
      }
    }

    return json({ ok: false, error: "Not found" }, 404);
  }
};
