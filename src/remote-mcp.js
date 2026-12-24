import { decodeCalldata } from "./decoder.js";
import { inspectBytecode } from "./bytecode.js";
import { decodePaymentRequiredHeader, isAllowedX402Url } from "./x402.js";
import { STORE_CATALOG } from "./kits.js";
import { BASE_USDC_ADDRESS } from "./store.js";

const REMOTE_TOOLS = [
  {
    name: "decode_evm_calldata",
    description: "Decode raw 0x-prefixed EVM calldata and flag unlimited approvals, Permit2, proxy upgrades, ownership transfers, and Safe delegatecalls.",
    inputSchema: {
      type: "object",
      properties: { calldata: { type: "string", description: "0x-prefixed hex calldata" } },
      required: ["calldata"]
    }
  },
  {
    name: "inspect_evm_bytecode",
    description: "Run PUSH-aware static security analysis on raw EVM runtime bytecode (SELFDESTRUCT, DELEGATECALL, EIP-1167, EIP-1967, privilege selectors).",
    inputSchema: {
      type: "object",
      properties: { bytecode: { type: "string", description: "0x-prefixed hex runtime bytecode" } },
      required: ["bytecode"]
    }
  },
  {
    name: "list_x402_endpoints",
    description: "Return live ChainLens x402 v2 Base Mainnet USDC paid API endpoints and pricing.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "probe_x402_payment",
    description: "Probe a ChainLens x402 endpoint without payment and decode the live HTTP 402 PAYMENT-REQUIRED header.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Full ChainLens x402 API URL (/api/...)" },
        method: { type: "string", enum: ["GET", "POST"], default: "GET" }
      },
      required: ["url"]
    }
  },
  {
    name: "get_store_catalog",
    description: "List ChainLens non-custodial Base USDC downloadable developer starter kits ($9 USDC each).",
    inputSchema: { type: "object", properties: {} }
  }
];

export async function handleRemoteMcp(msg, { apiBase, basePayTo, env = {} }) {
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
        serverInfo: { name: "chainlens-remote-mcp", version: "1.0.0" }
      }
    };
  }
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: REMOTE_TOOLS } };
  if (method === "tools/call") {
    const name = params.name;
    const args = params.arguments || {};
    try {
      let data;
      if (name === "decode_evm_calldata") {
        data = decodeCalldata(args.calldata);
      } else if (name === "inspect_evm_bytecode") {
        data = inspectBytecode(args.bytecode);
      } else if (name === "get_store_catalog") {
        data = {
          ok: true,
          network: "eip155:8453",
          asset: BASE_USDC_ADDRESS,
          payTo: basePayTo,
          items: STORE_CATALOG.map(({ id: kId, title, priceUsd, priceAtomic, version, filename }) => ({
            id: kId,
            title,
            priceUsd,
            priceAtomic,
            version,
            filename
          }))
        };
      } else if (name === "list_x402_endpoints") {
        const res = env.X402_API
          ? await env.X402_API.fetch(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } })
          : await fetch(`${apiBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } });
        data = res.ok ? await res.json() : { ok: false, error: `HTTP ${res.status}` };
      } else if (name === "probe_x402_payment") {
        const targetUrl = String(args.url || "");
        if (!isAllowedX402Url(targetUrl, apiBase)) {
          data = { ok: false, error: "Only ChainLens x402 API routes (/api/*) may be probed." };
        } else {
          const m = args.method === "POST" ? "POST" : "GET";
          const fetcher = env.X402_API ? env.X402_API.fetch.bind(env.X402_API) : fetch;
          const res = await fetcher(targetUrl, {
            method: m,
            headers: m === "POST" ? { "Content-Type": "application/json" } : {},
            body: m === "POST" ? JSON.stringify(args.body || {}) : undefined
          });
          const hdr = res.headers.get("PAYMENT-REQUIRED") || res.headers.get("payment-required");
          data = { ok: true, url: targetUrl, status: res.status, paymentRequired: decodePaymentRequiredHeader(hdr) };
        }
      } else {
        return {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify({ ok: false, error: `Unknown tool: ${name}` }) }], isError: true }
        };
      }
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
