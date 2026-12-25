import { decodeCalldata, normalizeHex } from "./decoder.js";
import { inspectBytecode } from "./bytecode.js";
import { decodePaymentRequiredHeader, isAllowedX402Url } from "./x402.js";
import { renderAppHtml } from "./ui.js";
import { renderStoreHtml } from "./store-ui.js";
import { STORE_CATALOG, getStoreItem } from "./kits.js";
import { BASE_RPC_LIST, BASE_USDC_ADDRESS, SOLANA_NETWORK, SOLANA_USDC_MINT, verifyKitPurchase } from "./store.js";
import { buildZip } from "./zip.js";
import { renderAiPluginJson, renderLlmsTxt, renderRobotsTxt, renderSitemapXml } from "./discovery.js";
import { handleRemoteMcp } from "./remote-mcp.js";
import { handleDefiRemoteMcp } from "./defi-mcp.js";
import { handleSolanaRemoteMcp } from "./solana-mcp.js";
import { DEFAULT_POLYALPHA_BASE, buildAlphaSnapshot } from "./alpha.js";
import { renderAlphaHtml } from "./alpha-ui.js";

const DEFAULT_API_BASE = "https://chainlens-x402-api.dlagdhi.workers.dev";
const DEFAULT_BASE_PAYTO = "0xA8B6fe1027abf8fa68eB462884015d8a1967e6cA";
const DEFAULT_SOL_PAYTO = "5Kbegb4P6CjYbFBzA8EoQxsSSMmADHcUj3CQ8h4x6XDF";

const PUBLIC_RPCS = Object.freeze({
  base: BASE_RPC_LIST,
  ethereum: ["https://cloudflare-eth.com", "https://ethereum-rpc.publicnode.com"],
  arbitrum: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com"],
  optimism: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com"],
  polygon: ["https://polygon-rpc.com", "https://polygon-bor-rpc.publicnode.com"],
  bsc: ["https://bsc-dataseed.binance.org", "https://bsc-rpc.publicnode.com"]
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
    const polyAlphaBase = env.POLYALPHA_API_BASE || DEFAULT_POLYALPHA_BASE;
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

    if (url.pathname === "/alpha" || url.pathname === "/alpha/") {
      return new Response(renderAlphaHtml({ apiBase, polyAlphaBase, basePayTo, solanaPayTo }), {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=60",
          ...SECURITY_HEADERS
        }
      });
    }

    if (url.pathname === "/api/alpha/snapshot" && request.method === "GET") {
      const snapshot = await buildAlphaSnapshot({ apiBase, polyAlphaBase, env });
      return json(snapshot, 200);
    }

    if (url.pathname === "/store" || url.pathname === "/store/") {
      return new Response(renderStoreHtml({ apiBase, basePayTo, solanaPayTo }), {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=120",
          ...SECURITY_HEADERS
        }
      });
    }

    if (url.pathname === "/api/store/catalog" && request.method === "GET") {
      return json({
        ok: true,
        paymentRails: [
          { chain: "base", network: "eip155:8453", asset: BASE_USDC_ADDRESS, payTo: basePayTo },
          { chain: "solana", network: SOLANA_NETWORK, asset: SOLANA_USDC_MINT, payTo: solanaPayTo }
        ],
        items: STORE_CATALOG.map(({ id, title, priceUsd, priceAtomic, version, tagline, filename, highlights }) => ({
          id,
          title,
          priceUsd,
          priceAtomic,
          version,
          tagline,
          filename,
          highlights,
          previewUrl: `/api/store/preview?kit=${encodeURIComponent(id)}`
        }))
      });
    }

    if (url.pathname === "/api/store/preview" && request.method === "GET") {
      const kitId = url.searchParams.get("kit") || "";
      const item = getStoreItem(kitId);
      if (!item) return json({ ok: false, error: `Unknown kit '${kitId}'.` }, 404);
      const files = item.buildFiles(basePayTo, solanaPayTo);
      const encoder = new TextEncoder();
      const summary = files.map((f) => ({ path: f.path, bytes: encoder.encode(f.content).length }));
      const readme = files.find((f) => f.path.endsWith("README.md"));
      return json({
        ok: true,
        id: item.id,
        title: item.title,
        priceUsd: item.priceUsd,
        priceAtomic: item.priceAtomic,
        fileCount: summary.length,
        totalBytes: summary.reduce((a, b) => a + b.bytes, 0),
        files: summary,
        readmePreview: readme ? readme.content : ""
      });
    }

    if (url.pathname === "/api/store/verify" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ ok: false, error: "Invalid JSON body." }, 400);
      }
      const result = await verifyKitPurchase({
        kitId: String(body?.kit || ""),
        chain: String(body?.chain || "base"),
        txHash: String(body?.txHash || body?.signature || ""),
        payTo: basePayTo,
        solanaPayTo
      });
      return json(result, result.ok ? 200 : result.status || 400);
    }

    if (url.pathname === "/api/store/download" && request.method === "GET") {
      const kitId = url.searchParams.get("kit") || "";
      const chain = url.searchParams.get("chain") || "base";
      const txHash = url.searchParams.get("tx") || "";
      const result = await verifyKitPurchase({ kitId, chain, txHash, payTo: basePayTo, solanaPayTo });
      if (!result.ok) return json(result, result.status || 400);
      if (!result.paid) return json({ ok: false, error: `Payment not verified on ${chain}.`, reason: result.reason }, 402);
      const item = getStoreItem(kitId);
      const zipBytes = buildZip(item.buildFiles(basePayTo, solanaPayTo));
      return new Response(zipBytes, {
        status: 200,
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="${item.filename}"`,
          "Cache-Control": "no-store",
          ...SECURITY_HEADERS
        }
      });
    }

    if (url.pathname === "/robots.txt") {
      return new Response(renderRobotsTxt({ webOrigin: url.origin }), {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600", ...SECURITY_HEADERS }
      });
    }

    if (url.pathname === "/sitemap.xml") {
      return new Response(renderSitemapXml({ webOrigin: url.origin }), {
        status: 200,
        headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600", ...SECURITY_HEADERS }
      });
    }

    if (url.pathname === "/.well-known/ai-plugin.json") {
      return new Response(JSON.stringify(renderAiPluginJson({ webOrigin: url.origin, apiBase }), null, 2), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=1800", ...SECURITY_HEADERS }
      });
    }

    if (url.pathname === "/llms.txt") {
      let endpoints = [];
      let polyEndpoints = [];
      try {
        const [upstream, polyUp] = await Promise.all([
          env.X402_API
            ? env.X402_API.fetch(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } })
            : fetch(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } }),
          env.POLYALPHA_API
            ? env.POLYALPHA_API.fetch(`${polyAlphaBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } })
            : fetch(`${polyAlphaBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } }).catch(() => null)
        ]);
        if (upstream && upstream.ok) {
          const cat = await upstream.json();
          if (Array.isArray(cat.endpoints)) endpoints = cat.endpoints;
        }
        if (polyUp && polyUp.ok) {
          const pcat = await polyUp.json();
          if (Array.isArray(pcat.endpoints)) polyEndpoints = pcat.endpoints;
        }
      } catch {
        // Fallback to static catalog reference inside renderLlmsTxt
      }
      return new Response(renderLlmsTxt({ webOrigin: url.origin, apiBase, polyAlphaBase, basePayTo, solanaPayTo, endpoints, polyEndpoints }), {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300", ...SECURITY_HEADERS }
      });
    }

    if (url.pathname === "/mcp/solana" && request.method === "POST") {
      let rpcBody;
      try {
        rpcBody = await request.json();
      } catch {
        return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
      }
      const response = await handleSolanaRemoteMcp(rpcBody, { apiBase, basePayTo, solanaPayTo, env });
      if (response === null) return new Response(null, { status: 202, headers: { "Access-Control-Allow-Origin": "*", ...SECURITY_HEADERS } });
      return json(response, 200);
    }

    if (url.pathname === "/mcp/defi" && request.method === "POST") {
      let rpcBody;
      try {
        rpcBody = await request.json();
      } catch {
        return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
      }
      const response = await handleDefiRemoteMcp(rpcBody, { apiBase, basePayTo, solanaPayTo, env });
      if (response === null) return new Response(null, { status: 202, headers: { "Access-Control-Allow-Origin": "*", ...SECURITY_HEADERS } });
      return json(response, 200);
    }

    if (url.pathname === "/mcp" && request.method === "POST") {
      let rpcBody;
      try {
        rpcBody = await request.json();
      } catch {
        return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
      }
      const response = await handleRemoteMcp(rpcBody, { apiBase, basePayTo, env });
      if (response === null) return new Response(null, { status: 202, headers: { "Access-Control-Allow-Origin": "*", ...SECURITY_HEADERS } });
      return json(response, 200);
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
      const rpcList = PUBLIC_RPCS[chain];
      if (!rpcList) return json({ ok: false, error: `Unsupported chain '${chain}'.` }, 400);
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return json({ ok: false, error: "Invalid EVM address." }, 400);

      let lastErr = "RPC fetch failed";
      for (const rpcUrl of rpcList) {
        try {
          const rpcRes = await fetch(rpcUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getCode", params: [address, "latest"] })
          });
          if (!rpcRes.ok) {
            lastErr = `RPC ${rpcUrl} returned HTTP ${rpcRes.status}.`;
            continue;
          }
          const rpcJson = await rpcRes.json();
          if (rpcJson.error) {
            lastErr = rpcJson.error.message || "RPC error.";
            continue;
          }
          const bytecode = normalizeHex(rpcJson.result || "0x");
          const report = inspectBytecode(bytecode || "0x");
          return json({ ...report, chain, address, rpcUsed: rpcUrl, upgradeToX402: `${apiBase}/api/v1/evm/audit?address=${address}&chain=${chain}` });
        } catch (err) {
          lastErr = `RPC fetch failed: ${err.message}`;
        }
      }
      return json({ ok: false, error: lastErr }, 502);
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
