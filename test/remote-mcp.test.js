import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

test("POST /mcp handles initialize, tools/list, and tools/call over Streamable HTTP", async () => {
  const initRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } })
    })
  );
  assert.equal(initRes.status, 200);
  const init = await initRes.json();
  assert.equal(init.result.serverInfo.name, "chainlens-remote-mcp");

  const listRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })
    })
  );
  const list = await listRes.json();
  assert.equal(list.result.tools.length, 5);

  const callRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "decode_evm_calldata",
          arguments: { calldata: "0x3659cfe6000000000000000000000000a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" }
        }
      })
    })
  );
  const call = await callRes.json();
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.riskLevel, "critical");

  const notifRes = await worker.fetch(
    new Request("https://chainlens-web.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })
    })
  );
  assert.equal(notifRes.status, 202);
});
