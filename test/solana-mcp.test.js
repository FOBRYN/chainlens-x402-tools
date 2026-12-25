import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { executeSolanaMcpTool } from "../src/solana-mcp.js";

test("POST /mcp/solana handles initialize, tools/list, and get_solana_agent_kits", async () => {
  const initRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp/solana", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" })
    })
  );
  assert.equal(initRes.status, 200);
  assert.equal((await initRes.json()).result.serverInfo.name, "solana-rugcheck-mcp");

  const listRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp/solana", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })
    })
  );
  assert.equal((await listRes.json()).result.tools.length, 5);

  const kitsRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp/solana", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_solana_agent_kits", arguments: {} } })
    })
  );
  const kits = JSON.parse((await kitsRes.json()).result.content[0].text);
  assert.equal(kits.ok, true);
  assert.equal(kits.items.length, 4);
});

test("executeSolanaMcpTool scores risky Token-2022 mint and filters Solana DEX pairs", async () => {
  const rug = await executeSolanaMcpTool(
    "quick_solana_token_check",
    { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    {
      apiBase: "https://chainlens-x402-api.dlagdhi.workers.dev",
      solanaPayTo: "5Kbegb4P6CjYbFBzA8EoQxsSSMmADHcUj3CQ8h4x6XDF",
      fetchImpl: async () =>
        Response.json({
          jsonrpc: "2.0",
          id: 1,
          result: {
            value: {
              owner: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
              data: {
                program: "spl-token-2022",
                parsed: {
                  info: {
                    decimals: 6,
                    supply: "1000000",
                    isInitialized: true,
                    mintAuthority: "Auth111111111111111111111111111111111111111",
                    freezeAuthority: "Frz1111111111111111111111111111111111111111",
                    extensions: [{ extension: "permanentDelegate" }]
                  }
                }
              }
            }
          }
        })
    }
  );
  assert.equal(rug.ok, true);
  assert.equal(rug.riskLevel, "critical");
  assert.ok(rug.flags.includes("PERMANENT_DELEGATE"));

  const dex = await executeSolanaMcpTool(
    "get_solana_dex_liquidity",
    { query: "BONK" },
    {
      apiBase: "https://chainlens-x402-api.dlagdhi.workers.dev",
      fetchImpl: async () =>
        Response.json({
          pairs: [
            { chainId: "ethereum", dexId: "uniswap", pairAddress: "0x1", baseToken: { symbol: "BONK" }, liquidity: { usd: 100 } },
            { chainId: "solana", dexId: "raydium", pairAddress: "sol1", baseToken: { symbol: "BONK", address: "DezX" }, liquidity: { usd: 500000 }, volume: { h24: 1200000 }, fdv: 1000000000 }
          ]
        })
    }
  );
  assert.equal(dex.pairCount, 1);
  assert.equal(dex.pairs[0].dexId, "raydium");
  assert.equal(dex.pairs[0].fdvToLiqRatio, 2000);
});
