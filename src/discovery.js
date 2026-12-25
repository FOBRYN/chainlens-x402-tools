import { STORE_CATALOG } from "./kits.js";
import { BASE_USDC_ADDRESS } from "./store.js";

export function renderRobotsTxt({ webOrigin }) {
  return `User-agent: *\nAllow: /\nSitemap: ${webOrigin}/sitemap.xml\n`;
}

export function renderSitemapXml({ webOrigin, lastmod = "2026-12-25" }) {
  const urls = [
    { loc: `${webOrigin}/`, priority: "1.0", changefreq: "weekly" },
    { loc: `${webOrigin}/alpha`, priority: "0.95", changefreq: "hourly" },
    { loc: `${webOrigin}/store`, priority: "0.9", changefreq: "weekly" },
    { loc: `${webOrigin}/llms.txt`, priority: "0.8", changefreq: "daily" },
    { loc: `${webOrigin}/.well-known/ai-plugin.json`, priority: "0.6", changefreq: "weekly" }
  ];
  const entries = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export function renderAiPluginJson({ webOrigin, apiBase }) {
  return {
    schema_version: "v1",
    name_for_human: "ChainLens Web & x402 API",
    name_for_model: "chainlens_x402",
    description_for_human: "Free EVM calldata decoder & bytecode inspector, $9 USDC starter kits, and 10 pay-per-call x402 Base USDC security/intel APIs.",
    description_for_model:
      "Deterministic EVM smart contract auditor, calldata decoder, Solana SPL/Token-2022 risk auditor, GitHub repo auditor, DNS security recon, approval classifier, DeFi/Polymarket intel feed, OSV CVE feed, web-to-markdown extractor, and structured text extractor. Pay-per-call via x402 v2 on Base Mainnet (eip155:8453) USDC with zero API keys.",
    auth: { type: "none" },
    api: { type: "openapi", url: `${apiBase}/openapi.json` },
    logo_url: `${webOrigin}/`,
    contact_email: "noreply@github.com",
    legal_info_url: "https://github.com/FOBRYN/chainlens-x402-tools/blob/main/LICENSE"
  };
}

export function renderLlmsTxt({
  webOrigin,
  apiBase,
  polyAlphaBase = "https://polyalpha-x402-api.dlagdhi.workers.dev",
  basePayTo,
  solanaPayTo,
  endpoints = [],
  polyEndpoints = []
}) {
  const endpointLines = endpoints.length
    ? endpoints
        .map((ep) => `- \`${ep.method} ${ep.url}\` (${ep.price} USDC, ${ep.network || "eip155:8453"}) — ${ep.description}`)
        .join("\n")
    : `- Live catalog: ${apiBase}/.well-known/x402.json\n- OpenAPI 3.1: ${apiBase}/openapi.json`;

  const polyLines = polyEndpoints.length
    ? polyEndpoints
        .map((ep) => `- \`${ep.method} ${ep.url}\` (${ep.price} USDC, dual-rail Base & Solana) — ${ep.description}`)
        .join("\n")
    : `- Live catalog: ${polyAlphaBase}/.well-known/x402.json\n- OpenAPI 3.1: ${polyAlphaBase}/openapi.json`;

  const storeLines = STORE_CATALOG.map(
    (k) => `- **${k.title}** — $${k.priceUsd} USDC (\`${k.priceAtomic}\` atomic Base or Solana USDC) | Preview: ${webOrigin}/api/store/preview?kit=${k.id}`
  ).join("\n");

  return `# ChainLens — EVM, Solana & x402 Security Tooling

> Free browser-based EVM calldata decoder & bytecode risk inspector, non-custodial Base USDC developer starter kits, zero-dependency MCP server, and pay-per-call x402 v2 Base Mainnet USDC APIs for autonomous AI agents. Zero accounts, zero API keys, zero tracking.

## Free Web Tools
- [ChainLens Web Inspector](${webOrigin}/): Interactive EVM calldata decoder (48+ selectors + 4byte lookup), PUSH-aware bytecode risk inspector (Base, Ethereum, Arbitrum, Optimism, Polygon, BSC with multi-RPC fallback), and live x402 HTTP 402 header prober.
- [ChainLens Alpha Live Pulse](${webOrigin}/alpha): Free live snapshots of Polymarket high-volume markets, Hyperliquid perpetual funding carry APR, Base & Solana gas, and PolyAlpha x402 feeds.
- [Free Calldata Decode API](${webOrigin}/api/free/decode): POST \`{"calldata":"0x...","lookup4byte":true}\`
- [Free On-Chain Bytecode Inspector](${webOrigin}/api/free/bytecode): GET \`?chain=base&address=0x...\`

## Non-Custodial Digital Storefront (Dual-Rail Base & Solana USDC, Instant Delivery)
- [ChainLens Store](${webOrigin}/store): Self-custody Base Mainnet USDC (${BASE_USDC_ADDRESS} -> \`${basePayTo}\`) or Solana SPL USDC (\`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v\` -> \`${solanaPayTo}\`) verified on-chain via \`eth_getTransactionReceipt\` / \`getTransaction\`.
${storeLines}

## MCP Servers (Official MCP Registry)
- **Security MCP** (\`io.github.FOBRYN/chainlens-mcp\`): https://registry.modelcontextprotocol.io/v0/servers?search=io.github.FOBRYN/chainlens-mcp · Remote: \`${webOrigin}/mcp\`
- **DeFi & Alpha MCP** (\`io.github.FOBRYN/chainlens-defi-mcp\`): https://registry.modelcontextprotocol.io/v0/servers?search=io.github.FOBRYN/chainlens-defi-mcp · Remote: \`${webOrigin}/mcp/defi\` (Polymarket, DexScreener, EVM Gas, Solana Rug Check)
- **Solana RugCheck MCP** (\`io.github.FOBRYN/solana-rugcheck-mcp\`): https://registry.modelcontextprotocol.io/v0/servers?search=io.github.FOBRYN/solana-rugcheck-mcp · Remote: \`${webOrigin}/mcp/solana\` (SPL/Token-2022 rug check, mint authorities, Solana DEX liquidity)
- Local Stdio Repo: https://github.com/FOBRYN/chainlens-mcp
- Install: \`npx -y github:FOBRYN/chainlens-mcp\`
- 7 tools: \`decode_evm_calldata\`, \`inspect_evm_bytecode\`, \`validate_solana_mint\`, \`x402_list_endpoints\`, \`x402_probe_payment\`, \`x402_call_paid_endpoint\`, \`format_x402_client_snippet\`

## Live x402 v2 Paid API Endpoints (Base Mainnet USDC, eip155:8453)
- API Base: ${apiBase}
- Discovery Manifest: ${apiBase}/.well-known/x402.json
- OpenAPI 3.1 Spec: ${apiBase}/openapi.json
- x402scan Listing: https://www.x402scan.com/server/chainlens-x402-api.dlagdhi.workers.dev
- PayTo (Base USDC): \`${basePayTo}\`
${endpointLines}

## Live PolyAlpha x402 v2 Paid API Endpoints (Polymarket, DeFi Yields & Crypto Carry)
- API Base: ${polyAlphaBase}
- Discovery Manifest: ${polyAlphaBase}/.well-known/x402.json
- OpenAPI 3.1 Spec: ${polyAlphaBase}/openapi.json
- x402scan Listing: https://www.x402scan.com/server/polyalpha-x402-api.dlagdhi.workers.dev
${polyLines}

## Open Source & Support
- Web & Store Source (MIT): https://github.com/FOBRYN/chainlens-x402-tools
- MCP Server Source (MIT): https://github.com/FOBRYN/chainlens-mcp
- Base / EVM USDC Tips: \`${basePayTo}\`
- Solana USDC Tips: \`${solanaPayTo}\`
`;
}
