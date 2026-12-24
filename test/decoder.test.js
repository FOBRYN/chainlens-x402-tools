import test from "node:test";
import assert from "node:assert/strict";
import { decodeCalldata } from "../src/decoder.js";
import { inspectBytecode } from "../src/bytecode.js";
import { decodePaymentRequiredHeader, formatUsdcAtomic, isAllowedX402Url } from "../src/x402.js";
import worker from "../src/worker.js";

test("decodeCalldata flags ERC-20 unlimited approval", () => {
  const calldata =
    "0x095ea7b3" +
    "0000000000000000000000001111111254eeb25477b68fb85ed929f73a960582" +
    "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";
  const res = decodeCalldata(calldata);
  assert.equal(res.ok, true);
  assert.equal(res.selector, "0x095ea7b3");
  assert.equal(res.match.name, "approve");
  assert.equal(res.params[0].value, "0x1111111254eeb25477b68fb85ed929f73a960582");
  assert.equal(res.riskLevel, "high");
  assert.equal(res.riskFlags[0].code, "UNLIMITED_APPROVAL");
});

test("decodeCalldata flags UUPS proxy upgrade as critical", () => {
  const calldata = "0x3659cfe6000000000000000000000000a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
  const res = decodeCalldata(calldata);
  assert.equal(res.ok, true);
  assert.equal(res.riskLevel, "critical");
  assert.equal(res.riskFlags[0].code, "PROXY_UPGRADE");
});

test("decodeCalldata rejects short or invalid hex", () => {
  assert.equal(decodeCalldata("0x1234").ok, false);
  assert.equal(decodeCalldata("0xzzzz").ok, false);
  assert.equal(decodeCalldata("0x").kind, "native_transfer");
});

test("inspectBytecode detects EIP-1167 minimal proxy clone", () => {
  const clone = "0x363d3d373d3d3d363d73bebebebebebebebebebebebebebebebebebebebe5af43d82803e903d91602b57fd5bf3";
  const res = inspectBytecode(clone);
  assert.equal(res.ok, true);
  assert.equal(res.proxy.isMinimalProxy, true);
  assert.equal(res.proxy.implementation, "0xbebebebebebebebebebebebebebebebebebebebe");
  assert.equal(res.opcodes.delegatecall, 1);
});

test("inspectBytecode skips PUSH data bytes to prevent false SELFDESTRUCT", () => {
  // PUSH1 0xff STOP => 0xff is literal data, NOT SELFDESTRUCT
  const res = inspectBytecode("0x60ff00");
  assert.equal(res.ok, true);
  assert.equal(res.opcodes.selfdestruct, 0);
  assert.equal(res.riskScore, 0);
});

test("inspectBytecode counts real SELFDESTRUCT and EIP-1967 slot", () => {
  const code = "0x7f360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbcff";
  const res = inspectBytecode(code);
  assert.equal(res.opcodes.selfdestruct, 1);
  assert.deepEqual(res.proxy.eip1967Slots, ["EIP-1967 Implementation"]);
  assert.ok(res.riskScore >= 50);
});

test("x402 helpers format USDC and block SSRF probes", () => {
  assert.equal(formatUsdcAtomic("5000"), "$0.005 USDC");
  assert.equal(formatUsdcAtomic("10000"), "$0.01 USDC");
  const sample = btoa(
    JSON.stringify({
      x402Version: 2,
      error: "Payment required",
      accepts: [{ scheme: "exact", network: "eip155:8453", amount: "10000", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", payTo: "0xA8B6fe1027abf8fa68eB462884015d8a1967e6cA" }],
      extensions: { bazaar: {} }
    })
  );
  const parsed = decodePaymentRequiredHeader(sample);
  assert.equal(parsed.x402Version, 2);
  assert.equal(parsed.accepts[0].amountUsd, "$0.01 USDC");
  assert.equal(parsed.hasBazaar, true);
  assert.equal(isAllowedX402Url("https://chainlens-x402-api.dlagdhi.workers.dev/api/v1/evm/audit", "https://chainlens-x402-api.dlagdhi.workers.dev"), true);
  assert.equal(isAllowedX402Url("http://169.254.169.254/latest/meta-data", "https://chainlens-x402-api.dlagdhi.workers.dev"), false);
});

test("worker serves HTML, health, decode, and blocks SSRF on /api/live-probe", async () => {
  const htmlRes = await worker.fetch(new Request("https://chainlens-web.example/"));
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes("ChainLens Web"));

  const healthRes = await worker.fetch(new Request("https://chainlens-web.example/health"));
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);

  const probeRes = await worker.fetch(
    new Request("https://chainlens-web.example/api/live-probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://evil.example/api/test", method: "GET" })
    })
  );
  assert.equal(probeRes.status, 403);
});
