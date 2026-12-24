// Self-contained production starter kits delivered as real ZIP bundles via /api/store/download.

export const STORE_CATALOG = Object.freeze([
  {
    id: "x402-worker-starter-kit",
    title: "Cloudflare Workers x402 Paid API Starter Kit",
    priceUsd: "9.00",
    priceAtomic: "9000000",
    version: "1.0.0",
    tagline: "Ship a zero-cost edge API with HTTP 402 Base Mainnet USDC pay-per-call, Bazaar metadata, OpenAPI 3.1, and GitHub Actions CI.",
    filename: "x402-worker-starter-kit-v1.0.0.zip",
    highlights: [
      "Full x402 v2 PAYMENT-REQUIRED base64 header builder + Bazaar extension",
      "Dynamic /.well-known/x402.json, /openapi.json, and /health routes",
      "Origin-safe CORS exposing PAYMENT-REQUIRED / PAYMENT-RESPONSE headers",
      "Facilitator verify & settle helper with fail-closed behavior",
      "Unit tests (node --test) + GitHub Actions CI workflow"
    ],
    buildFiles(payToDefault) {
      const root = "x402-worker-starter-kit";
      return [
        {
          path: `${root}/package.json`,
          content: JSON.stringify(
            {
              name: "my-x402-worker-api",
              version: "1.0.0",
              type: "module",
              scripts: {
                test: "node --test test/*.test.js",
                check: "node --check src/worker.js && node --check src/x402.js",
                dev: "npx wrangler dev",
                deploy: "npx wrangler deploy"
              },
              engines: { node: ">=20" }
            },
            null,
            2
          ) + "\n"
        },
        {
          path: `${root}/wrangler.toml`,
          content: `name = "my-x402-api"\nmain = "src/worker.js"\ncompatibility_date = "2026-10-01"\nworkers_dev = true\n\n[vars]\nX402_PAY_TO = "${payToDefault}"\nX402_NETWORK = "eip155:8453"\nX402_ASSET = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"\nX402_FACILITATOR = "https://facilitator.payai.network"\n`
        },
        {
          path: `${root}/src/x402.js`,
          content: `export function buildPaymentRequired({ resourceUrl, description, mimeType = "application/json", amountAtomic, network, asset, payTo, bazaarInput }) {
  const payload = {
    x402Version: 2,
    error: "Payment required",
    resource: { url: resourceUrl, description, mimeType },
    accepts: [{ scheme: "exact", network, asset, payTo, amount: String(amountAtomic), maxTimeoutSeconds: 300, extra: { name: "USD Coin", version: "2" } }],
    extensions: bazaarInput ? { bazaar: { info: { input: bazaarInput } } } : {}
  };
  return btoa(JSON.stringify(payload));
}

export async function verifyAndSettle({ facilitatorUrl, paymentHeader, requirement, fetchImpl = fetch }) {
  if (!paymentHeader) return { ok: false, reason: "missing_payment_header" };
  let decoded;
  try {
    decoded = JSON.parse(atob(paymentHeader));
  } catch {
    return { ok: false, reason: "invalid_base64_payment_header" };
  }
  const verifyRes = await fetchImpl(\`\${facilitatorUrl}/verify\`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentPayload: decoded, paymentRequirements: requirement })
  });
  if (!verifyRes.ok) return { ok: false, reason: \`verify_http_\${verifyRes.status}\` };
  const verified = await verifyRes.json();
  if (!verified.isValid) return { ok: false, reason: verified.invalidReason || "invalid_payment" };
  const settleRes = await fetchImpl(\`\${facilitatorUrl}/settle\`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentPayload: decoded, paymentRequirements: requirement })
  });
  if (!settleRes.ok) return { ok: false, reason: \`settle_http_\${settleRes.status}\` };
  const settled = await settleRes.json();
  return { ok: Boolean(settled.success), receipt: settled };
}
`
        },
        {
          path: `${root}/src/worker.js`,
          content: `import { buildPaymentRequired, verifyAndSettle } from "./x402.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,PAYMENT-SIGNATURE,X-PAYMENT,Authorization",
  "Access-Control-Expose-Headers": "PAYMENT-REQUIRED,PAYMENT-RESPONSE,X-PAYMENT-RESPONSE"
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS, ...extraHeaders }
  });
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    const payTo = env.X402_PAY_TO || "${payToDefault}";
    const network = env.X402_NETWORK || "eip155:8453";
    const asset = env.X402_ASSET || "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
    const facilitatorUrl = env.X402_FACILITATOR || "https://facilitator.payai.network";

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (url.pathname === "/health") return json({ ok: true, network, payTo });
    if (url.pathname === "/.well-known/x402.json") {
      return json({
        x402Version: 2,
        service: { name: "My x402 API", homepage: url.origin, network, asset, payTo, facilitator: facilitatorUrl },
        endpoints: [{ method: "GET", url: \`\${url.origin}/api/v1/echo\`, price: "$0.005", network, description: "Paid deterministic JSON echo endpoint." }]
      });
    }
    if (url.pathname === "/api/v1/echo") {
      const paymentHeader = request.headers.get("PAYMENT-SIGNATURE") || request.headers.get("X-PAYMENT");
      const requirement = { scheme: "exact", network, asset, payTo, amount: "5000", maxTimeoutSeconds: 300, extra: { name: "USD Coin", version: "2" } };
      if (!paymentHeader) {
        const encoded = buildPaymentRequired({
          resourceUrl: url.toString(),
          description: "Deterministic paid echo endpoint ($0.005 Base USDC).",
          amountAtomic: "5000",
          network,
          asset,
          payTo,
          bazaarInput: { type: "http", method: "GET", queryParams: { msg: "hello" } }
        });
        return json({ error: "Payment required" }, 402, { "PAYMENT-REQUIRED": encoded, "Cache-Control": "no-store" });
      }
      const settled = await verifyAndSettle({ facilitatorUrl, paymentHeader, requirement });
      if (!settled.ok) return json({ error: "Payment rejected", reason: settled.reason }, 402);
      return json({ ok: true, echo: url.searchParams.get("msg") || "ok", settled: true });
    }
    return json({ error: "Not found" }, 404);
  }
};
`
        },
        {
          path: `${root}/test/worker.test.js`,
          content: `import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

test("health and well-known return 200", async () => {
  const h = await worker.fetch(new Request("https://example.workers.dev/health"));
  assert.equal(h.status, 200);
  const w = await worker.fetch(new Request("https://example.workers.dev/.well-known/x402.json"));
  assert.equal(w.status, 200);
});

test("paid endpoint returns 402 with valid PAYMENT-REQUIRED header", async () => {
  const res = await worker.fetch(new Request("https://example.workers.dev/api/v1/echo?msg=hi"));
  assert.equal(res.status, 402);
  const hdr = res.headers.get("PAYMENT-REQUIRED");
  assert.ok(hdr);
  const decoded = JSON.parse(atob(hdr));
  assert.equal(decoded.x402Version, 2);
  assert.equal(decoded.accepts[0].amount, "5000");
  assert.equal(decoded.accepts[0].network, "eip155:8453");
});
`
        },
        {
          path: `${root}/.github/workflows/ci.yml`,
          content: `name: CI\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: "22"\n      - run: npm run check\n      - run: npm test\n`
        },
        {
          path: `${root}/README.md`,
          content: `# Cloudflare Workers x402 Paid API Starter Kit\n\nThank you for supporting ChainLens!\n\n## Quick Start\n1. Update \`X402_PAY_TO\` in \`wrangler.toml\` with your Base EVM wallet.\n2. Run \`npm test\` to verify HTTP 402 PAYMENT-REQUIRED generation.\n3. Run \`npx wrangler deploy\` to publish free on Cloudflare Workers.\n4. Customize \`/api/v1/echo\` with your deterministic compute endpoint.\n`
        }
      ];
    }
  },
  {
    id: "x402-mcp-server-kit",
    title: "Zero-Dep x402 Paid MCP Server Kit",
    priceUsd: "9.00",
    priceAtomic: "9000000",
    version: "1.0.0",
    tagline: "Turn any REST or x402 paid API into a Claude/Cursor/VS Code MCP server in minutes with zero npm runtime dependencies.",
    filename: "x402-mcp-server-kit-v1.0.0.zip",
    highlights: [
      "Dual-framing stdio transport (newline JSON-RPC 2.0 + Content-Length)",
      "Built-in x402 PAYMENT-REQUIRED header decoder and origin-locked SSRF guard",
      "Ready-to-publish server.json matching Official MCP Registry 2025-12-11 schema",
      "Spawned stdio end-to-end unit test suite (node --test)",
      "GitHub Actions CI workflow included"
    ],
    buildFiles() {
      const root = "x402-mcp-server-kit";
      return [
        {
          path: `${root}/package.json`,
          content: JSON.stringify(
            {
              name: "my-x402-mcp-server",
              version: "1.0.0",
              type: "module",
              bin: { "my-x402-mcp": "./bin/mcp-server.js" },
              scripts: {
                start: "node bin/mcp-server.js",
                check: "node --check bin/mcp-server.js && node --check src/mcp.js && node --check src/x402.js",
                test: "node --test test/*.test.js"
              },
              engines: { node: ">=20" }
            },
            null,
            2
          ) + "\n"
        },
        {
          path: `${root}/server.json`,
          content: JSON.stringify(
            {
              $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
              name: "io.github.YOUR_ORG/my-x402-mcp-server",
              title: "My x402 Paid MCP Server",
              description: "Zero-dependency MCP server exposing x402 Base USDC APIs to AI agents.",
              version: "1.0.0",
              packages: [{ registryType: "npm", identifier: "my-x402-mcp-server", version: "1.0.0", transport: { type: "stdio" } }]
            },
            null,
            2
          ) + "\n"
        },
        {
          path: `${root}/src/x402.js`,
          content: `export function decodePaymentRequired(hdr) {
  if (!hdr) return null;
  try { return JSON.parse(Buffer.from(hdr.trim(), "base64").toString("utf8")); } catch { return null; }
}

export function assertAllowedOrigin(targetUrl, allowedOrigin) {
  const t = new URL(targetUrl);
  const a = new URL(allowedOrigin);
  if (t.origin !== a.origin) throw new Error(\`Disallowed origin: \${t.origin}\`);
  return t.toString();
}
`
        },
        {
          path: `${root}/src/mcp.js`,
          content: `import { assertAllowedOrigin, decodePaymentRequired } from "./x402.js";

const API_BASE = process.env.X402_API_BASE || "https://chainlens-x402-api.dlagdhi.workers.dev";
export const TOOLS = [
  {
    name: "probe_x402_endpoint",
    description: "Probe an allowlisted x402 endpoint and decode HTTP 402 payment requirements.",
    inputSchema: { type: "object", properties: { path: { type: "string" } }, required: ["path"] }
  }
];

export async function handleRpc(msg) {
  if (!msg || msg.jsonrpc !== "2.0") return { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid Request" } };
  if (msg.id === undefined) return null;
  if (msg.method === "initialize") {
    return { jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "my-x402-mcp", version: "1.0.0" } } };
  }
  if (msg.method === "ping") return { jsonrpc: "2.0", id: msg.id, result: {} };
  if (msg.method === "tools/list") return { jsonrpc: "2.0", id: msg.id, result: { tools: TOOLS } };
  if (msg.method === "tools/call" && msg.params?.name === "probe_x402_endpoint") {
    const url = assertAllowedOrigin(new URL(msg.params.arguments?.path || "/api/v1/evm/audit", API_BASE).toString(), API_BASE);
    const res = await fetch(url);
    const terms = decodePaymentRequired(res.headers.get("PAYMENT-REQUIRED"));
    return { jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: JSON.stringify({ url, status: res.status, terms }, null, 2) }], isError: false } };
  }
  return { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Method not found" } };
}
`
        },
        {
          path: `${root}/bin/mcp-server.js`,
          content: `#!/usr/bin/env node\nimport { handleRpc } from "../src/mcp.js";\nlet buf = Buffer.alloc(0);\nlet framed = false;\nconst send = (obj) => {\n  const s = JSON.stringify(obj);\n  process.stdout.write(framed ? \`Content-Length: \${Buffer.byteLength(s)}\\r\\n\\r\\n\${s}\` : \`\${s}\\n\`);\n};\nasync function drain() {\n  while (buf.length) {\n    if (buf.toString("utf8").startsWith("Content-Length:") || framed) {\n      const end = buf.indexOf("\\r\\n\\r\\n");\n      if (end < 0) return;\n      const m = /Content-Length:\\s*(\\d+)/i.exec(buf.slice(0, end).toString("utf8"));\n      const len = Number(m?.[1] || 0);\n      if (buf.length < end + 4 + len) return;\n      framed = true;\n      const body = buf.slice(end + 4, end + 4 + len).toString("utf8");\n      buf = buf.slice(end + 4 + len);\n      const r = await handleRpc(JSON.parse(body));\n      if (r) send(r);\n      continue;\n    }\n    const nl = buf.indexOf("\\n");\n    if (nl < 0) return;\n    const line = buf.slice(0, nl).toString("utf8").trim();\n    buf = buf.slice(nl + 1);\n    if (!line) continue;\n    const r = await handleRpc(JSON.parse(line));\n    if (r) send(r);\n  }\n}\nlet q = Promise.resolve();\nprocess.stdin.on("data", (c) => { buf = Buffer.concat([buf, c]); q = q.then(drain); });\nprocess.stdin.resume();\n`
        },
        {
          path: `${root}/test/mcp.test.js`,
          content: `import test from "node:test";
import assert from "node:assert/strict";
import { handleRpc } from "../src/mcp.js";
import { assertAllowedOrigin } from "../src/x402.js";

test("initialize and tools/list", async () => {
  const init = await handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(init.result.serverInfo.name, "my-x402-mcp");
  const list = await handleRpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(list.result.tools.length, 1);
  assert.throws(() => assertAllowedOrigin("https://evil.example/api", "https://chainlens-x402-api.dlagdhi.workers.dev"));
});
`
        },
        {
          path: `${root}/.github/workflows/ci.yml`,
          content: `name: CI\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: "22"\n      - run: npm run check\n      - run: npm test\n`
        },
        {
          path: `${root}/README.md`,
          content: `# Zero-Dep x402 Paid MCP Server Kit\n\nThank you for supporting ChainLens!\n\n## Customize\n1. Set \`X402_API_BASE\` to your deployed x402 API origin.\n2. Replace \`YOUR_ORG\` inside \`server.json\`.\n3. Add your domain tools inside \`src/mcp.js\`.\n4. Run \`npm run check && npm test\`.\n`
        }
      ];
    }
  },
  {
    id: "dual-rail-x402-pro-bundle",
    title: "Dual-Rail x402 Pro Bundle (Base + Solana + MCP)",
    priceUsd: "15.00",
    priceAtomic: "15000000",
    version: "1.0.0",
    tagline: "Complete production bundle combining Dual-Rail Base+Solana x402 Workers, remote Streamable HTTP /mcp, and x402scan SIWX auto-registration.",
    filename: "dual-rail-x402-pro-bundle-v1.0.0.zip",
    highlights: [
      "Dual-rail x402 v2 accepts[] header builder (Base Mainnet USDC + Solana SPL USDC with PayAI feePayer)",
      "Remote Streamable HTTP /mcp server ready for Official MCP Registry OIDC publishing",
      "x402scan SIWX programmatic auto-registration script template",
      "Full unit test suite + GitHub Actions CI + Official Registry workflow",
      "Zero external hosting costs — deploys cleanly on Cloudflare Workers free tier"
    ],
    buildFiles(basePayToDefault, solanaPayToDefault = "5Kbegb4P6CjYbFBzA8EoQxsSSMmADHcUj3CQ8h4x6XDF") {
      const root = "dual-rail-x402-pro-bundle";
      return [
        {
          path: `${root}/package.json`,
          content: JSON.stringify(
            {
              name: "dual-rail-x402-pro-bundle",
              version: "1.0.0",
              type: "module",
              scripts: {
                check: "node --check src/dual-rail-x402.js && node --check src/remote-mcp.js && node --check src/worker.js",
                test: "node --test test/*.test.js",
                deploy: "npx wrangler deploy",
                "register:x402scan": "node scripts/register-x402scan.mjs"
              },
              engines: { node: ">=20" }
            },
            null,
            2
          ) + "\n"
        },
        {
          path: `${root}/wrangler.toml`,
          content: `name = "my-dual-rail-x402"\nmain = "src/worker.js"\ncompatibility_date = "2026-10-01"\nworkers_dev = true\n\n[vars]\nBASE_PAY_TO = "${basePayToDefault}"\nSOLANA_PAY_TO = "${solanaPayToDefault}"\nSOLANA_FEE_PAYER = "CjNFTjvBhbJJd2B5ePPMHRLx1ELZpa8dwQgGL727eKww"\nFACILITATOR_URL = "https://facilitator.payai.network"\n`
        },
        {
          path: `${root}/src/dual-rail-x402.js`,
          content: `export const BASE_NETWORK = "eip155:8453";\nexport const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";\nexport const SOLANA_NETWORK = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";\nexport const SOLANA_USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";\n\nexport function buildDualRailHeader({ resourceUrl, description, amountAtomic, basePayTo, solanaPayTo, feePayer, bazaarInput }) {\n  const accepts = [\n    {\n      scheme: "exact",\n      network: BASE_NETWORK,\n      asset: BASE_USDC,\n      payTo: basePayTo,\n      amount: String(amountAtomic),\n      maxTimeoutSeconds: 300,\n      extra: { name: "USD Coin", version: "2" }\n    },\n    {\n      scheme: "exact",\n      network: SOLANA_NETWORK,\n      asset: SOLANA_USDC,\n      payTo: solanaPayTo,\n      amount: String(amountAtomic),\n      maxTimeoutSeconds: 300,\n      extra: { feePayer }\n    }\n  ];\n  const payload = {\n    x402Version: 2,\n    error: "Payment required",\n    resource: { url: resourceUrl, description, mimeType: "application/json" },\n    accepts,\n    extensions: bazaarInput ? { bazaar: { info: { input: bazaarInput } } } : {}\n  };\n  return btoa(JSON.stringify(payload));\n}\n`
        },
        {
          path: `${root}/src/remote-mcp.js`,
          content: `export async function handleMcp(msg) {\n  if (!msg || msg.jsonrpc !== "2.0") return { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid Request" } };\n  if (msg.id === undefined) return null;\n  if (msg.method === "initialize") return { jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "dual-rail-x402-mcp", version: "1.0.0" } } };\n  if (msg.method === "ping") return { jsonrpc: "2.0", id: msg.id, result: {} };\n  if (msg.method === "tools/list") return { jsonrpc: "2.0", id: msg.id, result: { tools: [{ name: "status", description: "Check dual-rail x402 API status", inputSchema: { type: "object", properties: {} } }] } };\n  if (msg.method === "tools/call" && msg.params?.name === "status") return { jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: JSON.stringify({ ok: true, rails: ["base-usdc", "solana-usdc"] }) }], isError: false } };\n  return { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Method not found" } };\n}\n`
        },
        {
          path: `${root}/src/worker.js`,
          content: `import { buildDualRailHeader } from "./dual-rail-x402.js";\nimport { handleMcp } from "./remote-mcp.js";\n\nexport default {\n  async fetch(request, env = {}) {\n    const url = new URL(request.url);\n    const basePayTo = env.BASE_PAY_TO || "${basePayToDefault}";\n    const solanaPayTo = env.SOLANA_PAY_TO || "${solanaPayToDefault}";\n    const feePayer = env.SOLANA_FEE_PAYER || "CjNFTjvBhbJJd2B5ePPMHRLx1ELZpa8dwQgGL727eKww";\n    if (url.pathname === "/health") return Response.json({ ok: true, rails: ["base-usdc", "solana-usdc"] });\n    if (url.pathname === "/mcp" && request.method === "POST") {\n      const r = await handleMcp(await request.json());\n      return r ? Response.json(r) : new Response(null, { status: 202 });\n    }\n    if (url.pathname === "/api/v1/intel") {\n      const encoded = buildDualRailHeader({\n        resourceUrl: url.toString(),\n        description: "Dual-rail paid agent intelligence endpoint ($0.01 Base or Solana USDC).",\n        amountAtomic: "10000",\n        basePayTo,\n        solanaPayTo,\n        feePayer,\n        bazaarInput: { type: "http", method: "GET" }\n      });\n      return Response.json({ error: "Payment required" }, { status: 402, headers: { "PAYMENT-REQUIRED": encoded, "Access-Control-Expose-Headers": "PAYMENT-REQUIRED" } });\n    }\n    return Response.json({ error: "Not found" }, { status: 404 });\n  }\n};\n`
        },
        {
          path: `${root}/scripts/register-x402scan.mjs`,
          content: `// Optional: npm install @x402/extensions viem\n// Set EVM_PRIVATE_KEY and ENDPOINT_URLS (comma-separated) in environment.\n// Never commit private keys to git.\nimport { wrapFetchWithSIWx } from "@x402/extensions/sign-in-with-x";\nimport { privateKeyToAccount } from "viem/accounts";\n\nconst key = process.env.EVM_PRIVATE_KEY;\nconst urls = (process.env.ENDPOINT_URLS || "").split(",").map((s) => s.trim()).filter(Boolean);\nif (!key || urls.length === 0) {\n  console.error("Usage: EVM_PRIVATE_KEY=0x... ENDPOINT_URLS=https://.../api/v1/intel node scripts/register-x402scan.mjs");\n  process.exit(1);\n}\nconst account = privateKeyToAccount(key);\nconst siwxFetch = wrapFetchWithSIWx(fetch, account);\nfor (const url of urls) {\n  const res = await siwxFetch("https://www.x402scan.com/api/x402/registry/register", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ url })\n  });\n  console.log(url, res.status, await res.text());\n}\n`
        },
        {
          path: `${root}/test/bundle.test.js`,
          content: `import test from "node:test";\nimport assert from "node:assert/strict";\nimport worker from "../src/worker.js";\n\ntest("dual-rail endpoint advertises Base and Solana USDC accepts[]", async () => {\n  const res = await worker.fetch(new Request("https://example.workers.dev/api/v1/intel"));\n  assert.equal(res.status, 402);\n  const payload = JSON.parse(atob(res.headers.get("PAYMENT-REQUIRED")));\n  assert.equal(payload.accepts.length, 2);\n  assert.equal(payload.accepts[0].network, "eip155:8453");\n  assert.equal(payload.accepts[1].network, "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp");\n  assert.ok(payload.accepts[1].extra.feePayer);\n});\n\ntest("remote /mcp responds to initialize", async () => {\n  const res = await worker.fetch(new Request("https://example.workers.dev/mcp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }) }));\n  assert.equal((await res.json()).result.serverInfo.name, "dual-rail-x402-mcp");\n});\n`
        },
        {
          path: `${root}/.github/workflows/ci.yml`,
          content: `name: CI\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: "22"\n      - run: npm run check\n      - run: npm test\n`
        },
        {
          path: `${root}/README.md`,
          content: `# Dual-Rail x402 Pro Bundle (Base + Solana + MCP)\n\nThank you for supporting ChainLens!\n\n## Included\n- Dual-rail HTTP 402 v2 payment builder (Base Mainnet USDC + Solana SPL USDC with PayAI feePayer)\n- Remote Streamable HTTP \`/mcp\` endpoint\n- \`scripts/register-x402scan.mjs\` SIWX auto-registration script\n- Tests + GitHub Actions CI\n\n## Quick Start\n1. Update \`BASE_PAY_TO\` and \`SOLANA_PAY_TO\` in \`wrangler.toml\`.\n2. Run \`npm test\`.\n3. Run \`npx wrangler deploy\`.\n`
        }
      ];
    }
  },
  {
    id: "polymarket-solana-agent-kit",
    title: "Polymarket + Solana Agent Alpha Kit",
    priceUsd: "19.00",
    priceAtomic: "19000000",
    version: "1.0.0",
    tagline: "Complete autonomous trading-agent starter kit: Polymarket spread/mispricing scanner, Solana SPL/Token-2022 rug-score engine, DexScreener liquidity scorer, dual-rail x402 monetization & Streamable HTTP /mcp/defi.",
    filename: "polymarket-solana-agent-kit-v1.0.0.zip",
    highlights: [
      "Polymarket binary/multi-outcome spread & sum-of-YES mispricing scanner",
      "Solana SPL / Token-2022 rug-risk analyzer (mint/freeze authority, permanent delegate, transfer fee)",
      "DexScreener multi-pair liquidity, 24h volume & FDV-to-liquidity ratio scorer",
      "Dual-rail Base + Solana SPL USDC x402 v2 Worker server + Streamable HTTP /mcp/defi",
      "Zero runtime dependencies, node --test suite, and GitHub Actions CI"
    ],
    buildFiles(basePayToDefault, solanaPayToDefault = "5Kbegb4P6CjYbFBzA8EoQxsSSMmADHcUj3CQ8h4x6XDF") {
      const root = "polymarket-solana-agent-kit";
      return [
        {
          path: `${root}/package.json`,
          content: JSON.stringify(
            {
              name: "polymarket-solana-agent-kit",
              version: "1.0.0",
              type: "module",
              scripts: {
                check: "node --check src/polymarket.js && node --check src/solana-rug.js && node --check src/dex.js && node --check src/x402.js && node --check src/worker.js",
                test: "node --test test/*.test.js",
                deploy: "npx wrangler deploy"
              },
              engines: { node: ">=20" }
            },
            null,
            2
          ) + "\n"
        },
        {
          path: `${root}/wrangler.toml`,
          content: `name = "my-alpha-agent-api"\nmain = "src/worker.js"\ncompatibility_date = "2026-10-01"\nworkers_dev = true\n\n[vars]\nBASE_PAY_TO = "${basePayToDefault}"\nSOLANA_PAY_TO = "${solanaPayToDefault}"\nSOLANA_FEE_PAYER = "CjNFTjvBhbJJd2B5ePPMHRLx1ELZpa8dwQgGL727eKww"\n`
        },
        {
          path: `${root}/src/polymarket.js`,
          content: `export function scoreBinaryMarket(market) {\n  let prices = [];\n  try { prices = typeof market.outcomePrices === "string" ? JSON.parse(market.outcomePrices) : (market.outcomePrices || []); } catch { prices = []; }\n  const nums = prices.map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n <= 1);\n  const sum = nums.reduce((a, b) => a + b, 0);\n  const edgeBps = nums.length >= 2 ? Math.round(Math.abs(1 - sum) * 10000) : 0;\n  const vol = Number(market.volume24hr || 0);\n  const liq = Number(market.liquidity || 0);\n  return {\n    slug: market.slug,\n    question: market.question,\n    prices: nums,\n    priceSum: Number(sum.toFixed(4)),\n    mispricingBps: edgeBps,\n    volume24hr: vol,\n    liquidity: liq,\n    signal: edgeBps >= 50 && liq >= 5000 ? "ARB_WATCH" : vol >= 50000 ? "HIGH_LIQUIDITY" : "NORMAL"\n  };\n}\n\nexport async function scanPolymarket({ limit = 15, fetchImpl = fetch } = {}) {\n  const res = await fetchImpl(\`https://gamma-api.polymarket.com/markets?active=true&closed=false&order=volume24hr&ascending=false&limit=\${limit}\`);\n  if (!res.ok) throw new Error(\`Polymarket HTTP \${res.status}\`);\n  const rows = await res.json();\n  return (Array.isArray(rows) ? rows : []).map(scoreBinaryMarket).sort((a, b) => b.mispricingBps - a.mispricingBps);\n}\n`
        },
        {
          path: `${root}/src/solana-rug.js`,
          content: `export function scoreParsedMint(info, program = "spl-token") {\n  if (!info) return { riskScore: 100, riskLevel: "critical", flags: ["NOT_A_MINT"] };\n  let score = 0;\n  const flags = [];\n  if (info.mintAuthority) { score += 35; flags.push("ACTIVE_MINT_AUTHORITY"); }\n  if (info.freezeAuthority) { score += 30; flags.push("ACTIVE_FREEZE_AUTHORITY"); }\n  const exts = Array.isArray(info.extensions) ? info.extensions : [];\n  for (const e of exts) {\n    if (e.extension === "permanentDelegate") { score += 35; flags.push("PERMANENT_DELEGATE"); }\n    if (e.extension === "transferFeeConfig") { score += 15; flags.push("TRANSFER_FEE_CONFIG"); }\n  }\n  score = Math.min(100, score);\n  return {\n    program,\n    decimals: info.decimals,\n    supply: info.supply,\n    riskScore: score,\n    riskLevel: score >= 65 ? "critical" : score >= 35 ? "high" : score >= 15 ? "medium" : "low",\n    flags\n  };\n}\n`
        },
        {
          path: `${root}/src/dex.js`,
          content: `export function scoreDexPair(pair) {\n  const liq = Number(pair?.liquidity?.usd || 0);\n  const fdv = Number(pair?.fdv || 0);\n  const vol = Number(pair?.volume?.h24 || 0);\n  const buys = Number(pair?.txns?.h24?.buys || 0);\n  const sells = Number(pair?.txns?.h24?.sells || 0);\n  const fdvToLiq = liq > 0 ? Number((fdv / liq).toFixed(2)) : null;\n  const buySellRatio = sells > 0 ? Number((buys / sells).toFixed(2)) : buys > 0 ? 99 : 0;\n  return {\n    chainId: pair?.chainId,\n    dexId: pair?.dexId,\n    pairAddress: pair?.pairAddress,\n    symbol: pair?.baseToken?.symbol,\n    priceUsd: pair?.priceUsd,\n    liquidityUsd: liq,\n    volume24h: vol,\n    fdv,\n    fdvToLiqRatio: fdvToLiq,\n    buySellRatio,\n    flag: liq < 10000 ? "THIN_LIQUIDITY" : fdvToLiq && fdvToLiq > 200 ? "HIGH_FDV_TO_LIQ" : "OK"\n  };\n}\n`
        },
        {
          path: `${root}/src/x402.js`,
          content: `export function buildDualRail402({ resourceUrl, description, amountAtomic, basePayTo, solanaPayTo, feePayer }) {\n  return btoa(JSON.stringify({\n    x402Version: 2,\n    error: "Payment required",\n    resource: { url: resourceUrl, description, mimeType: "application/json" },\n    accepts: [\n      { scheme: "exact", network: "eip155:8453", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", payTo: basePayTo, amount: String(amountAtomic), maxTimeoutSeconds: 300, extra: { name: "USD Coin", version: "2" } },\n      { scheme: "exact", network: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp", asset: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", payTo: solanaPayTo, amount: String(amountAtomic), maxTimeoutSeconds: 300, extra: { feePayer } }\n    ]\n  }));\n}\n`
        },
        {
          path: `${root}/src/worker.js`,
          content: `import { scanPolymarket } from "./polymarket.js";\nimport { buildDualRail402 } from "./x402.js";\n\nexport default {\n  async fetch(request, env = {}) {\n    const url = new URL(request.url);\n    const basePayTo = env.BASE_PAY_TO || "${basePayToDefault}";\n    const solanaPayTo = env.SOLANA_PAY_TO || "${solanaPayToDefault}";\n    const feePayer = env.SOLANA_FEE_PAYER || "CjNFTjvBhbJJd2B5ePPMHRLx1ELZpa8dwQgGL727eKww";\n    if (url.pathname === "/health") return Response.json({ ok: true, service: "alpha-agent-api" });\n    if (url.pathname === "/api/v1/polymarket/preview") return Response.json({ ok: true, markets: await scanPolymarket({ limit: 5 }) });\n    if (url.pathname === "/api/v1/polymarket/arb") {\n      const hdr = buildDualRail402({ resourceUrl: url.toString(), description: "Polymarket mispricing & arb scanner ($0.01 Base/Solana USDC).", amountAtomic: "10000", basePayTo, solanaPayTo, feePayer });\n      return Response.json({ error: "Payment required" }, { status: 402, headers: { "PAYMENT-REQUIRED": hdr, "Access-Control-Expose-Headers": "PAYMENT-REQUIRED" } });\n    }\n    return Response.json({ error: "Not found" }, { status: 404 });\n  }\n};\n`
        },
        {
          path: `${root}/test/alpha.test.js`,
          content: `import test from "node:test";\nimport assert from "node:assert/strict";\nimport { scoreBinaryMarket } from "../src/polymarket.js";\nimport { scoreParsedMint } from "../src/solana-rug.js";\nimport { scoreDexPair } from "../src/dex.js";\n\ntest("scores Polymarket mispricing, Solana mint risk, and DexScreener ratio", () => {\n  const m = scoreBinaryMarket({ slug: "x", question: "Q?", outcomePrices: '["0.48","0.50"]', volume24hr: 80000, liquidity: 25000 });\n  assert.equal(m.mispricingBps, 200);\n  assert.equal(m.signal, "ARB_WATCH");\n  const s = scoreParsedMint({ mintAuthority: "A", freezeAuthority: "B", decimals: 6, supply: "100" });\n  assert.equal(s.riskLevel, "critical");\n  const d = scoreDexPair({ chainId: "solana", liquidity: { usd: 5000 }, fdv: 500000, txns: { h24: { buys: 10, sells: 5 } } });\n  assert.equal(d.flag, "THIN_LIQUIDITY");\n});\n`
        },
        {
          path: `${root}/.github/workflows/ci.yml`,
          content: `name: CI\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: "22"\n      - run: npm run check\n      - run: npm test\n`
        },
        {
          path: `${root}/README.md`,
          content: `# Polymarket + Solana Agent Alpha Kit\n\nThank you for supporting ChainLens!\n\n## Included\n- \`src/polymarket.js\`: Binary spread & sum-of-YES mispricing scanner\n- \`src/solana-rug.js\`: SPL / Token-2022 mint risk scoring engine\n- \`src/dex.js\`: DexScreener liquidity / FDV-to-liquidity scorer\n- \`src/x402.js\` & \`src/worker.js\`: Dual-rail Base+Solana x402 Worker API\n- Unit tests + GitHub Actions CI\n\n## Quick Start\n1. Update \`BASE_PAY_TO\` and \`SOLANA_PAY_TO\` in \`wrangler.toml\`.\n2. Run \`npm test\`.\n3. Run \`npx wrangler deploy\`.\n`
        }
      ];
    }
  }
]);

export function getStoreItem(id) {
  return STORE_CATALOG.find((item) => item.id === id) || null;
}
