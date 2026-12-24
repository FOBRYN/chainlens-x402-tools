import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { executeDefiTool } from "../src/defi-mcp.js";

test("POST /mcp/defi handles initialize, tools/list, and get_starter_kit_store", async () => {
  const initRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp/defi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" })
    })
  );
  assert.equal(initRes.status, 200);
  assert.equal((await initRes.json()).result.serverInfo.name, "chainlens-defi-mcp");

  const listRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp/defi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })
    })
  );
  const tools = (await listRes.json()).result.tools;
  assert.equal(tools.length, 6);

  const storeRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp/defi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_starter_kit_store", arguments: {} } })
    })
  );
  const storePayload = JSON.parse((await storeRes.json()).result.content[0].text);
  assert.equal(storePayload.items.length, 4);
  assert.ok(storePayload.items.some((i) => i.id === "polymarket-solana-agent-kit" && i.priceUsd === "19.00"));
});

test("executeDefiTool parses Polymarket, DexScreener, and EVM gas previews", async () => {
  const pm = await executeDefiTool(
    "get_polymarket_preview",
    { limit: 2 },
    {
      apiBase: "https://chainlens-x402-api.dlagdhi.workers.dev",
      fetchImpl: async () => Response.json([{ question: "Test?", slug: "test", volume24hr: "50000", liquidity: "10000", outcomePrices: '["0.6","0.4"]' }])
    }
  );
  assert.equal(pm.ok, true);
  assert.equal(pm.previewCount, 1);
  assert.ok(pm.upgradeX402.endpoint.includes("/polymarket-arb"));

  const dex = await executeDefiTool(
    "get_dexscreener_snapshot",
    { query: "BONK" },
    {
      apiBase: "https://chainlens-x402-api.dlagdhi.workers.dev",
      fetchImpl: async () => Response.json({ pairs: [{ chainId: "solana", dexId: "raydium", pairAddress: "abc", baseToken: { symbol: "BONK" }, quoteToken: { symbol: "SOL" }, priceUsd: "0.00002", liquidity: { usd: 500000 }, volume: { h24: 1000000 }, fdv: 2000000000 }] })
    }
  );
  assert.equal(dex.ok, true);
  assert.equal(dex.pairs[0].baseSymbol, "BONK");

  const gas = await executeDefiTool(
    "get_evm_gas_snapshot",
    { chain: "base" },
    {
      apiBase: "https://chainlens-x402-api.dlagdhi.workers.dev",
      fetchImpl: async () => Response.json({ jsonrpc: "2.0", id: 1, result: "0x5f5e100" })
    }
  );
  assert.equal(gas.ok, true);
  assert.equal(gas.gasPriceGwei, 0.1);
});
