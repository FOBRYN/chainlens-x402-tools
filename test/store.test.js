import test from "node:test";
import assert from "node:assert/strict";
import { buildZip, crc32 } from "../src/zip.js";
import { STORE_CATALOG } from "../src/kits.js";
import {
  BASE_USDC_ADDRESS,
  ERC20_TRANSFER_TOPIC,
  inspectReceiptForUsdcPayment,
  padAddressTopic,
  verifyKitPurchase
} from "../src/store.js";
import worker from "../src/worker.js";

const PAY_TO = "0xA8B6fe1027abf8fa68eB462884015d8a1967e6cA";
const SENDER = "0x1111111111111111111111111111111111111111";
const TX_HASH = "0x" + "ab".repeat(32);

function makeReceipt(amountAtomic, recipient = PAY_TO, status = "0x1", asset = BASE_USDC_ADDRESS) {
  return {
    status,
    blockNumber: "0x4743c00",
    transactionHash: TX_HASH,
    logs: [
      {
        address: asset,
        topics: [ERC20_TRANSFER_TOPIC, padAddressTopic(SENDER), padAddressTopic(recipient)],
        data: "0x" + BigInt(amountAtomic).toString(16).padStart(64, "0")
      }
    ]
  };
}

test("crc32 and buildZip produce valid STORE zip archives", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const files = STORE_CATALOG[0].buildFiles(PAY_TO);
  const zip = buildZip(files);
  assert.equal(zip[0], 0x50); // P
  assert.equal(zip[1], 0x4b); // K
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);
  assert.ok(zip.length > 2000);
});

test("inspectReceiptForUsdcPayment verifies exact transfer and rejects mismatches", () => {
  const ok = inspectReceiptForUsdcPayment(makeReceipt(9000000n), { payTo: PAY_TO, minAmountAtomic: "9000000" });
  assert.equal(ok.paid, true);
  assert.equal(ok.paidAtomic, "9000000");
  assert.equal(ok.from, SENDER);
  assert.equal(ok.blockNumber, 0x4743c00);

  const short = inspectReceiptForUsdcPayment(makeReceipt(8999999n), { payTo: PAY_TO, minAmountAtomic: "9000000" });
  assert.equal(short.paid, false);
  assert.equal(short.reason, "insufficient_amount");

  const wrongTo = inspectReceiptForUsdcPayment(makeReceipt(9000000n, "0xdead00000000000000000000000000000000beef"), { payTo: PAY_TO, minAmountAtomic: "9000000" });
  assert.equal(wrongTo.paid, false);
  assert.equal(wrongTo.reason, "no_usdc_transfer_to_recipient");

  const wrongToken = inspectReceiptForUsdcPayment(makeReceipt(9000000n, PAY_TO, "0x1", "0x0000000000000000000000000000000000000001"), { payTo: PAY_TO, minAmountAtomic: "9000000" });
  assert.equal(wrongToken.paid, false);
  assert.equal(wrongToken.reason, "no_usdc_transfer_to_recipient");

  const reverted = inspectReceiptForUsdcPayment(makeReceipt(9000000n, PAY_TO, "0x0"), { payTo: PAY_TO, minAmountAtomic: "9000000" });
  assert.equal(reverted.paid, false);
  assert.equal(reverted.reason, "tx_reverted");

  const missing = inspectReceiptForUsdcPayment(null, { payTo: PAY_TO, minAmountAtomic: "9000000" });
  assert.equal(missing.paid, false);
  assert.equal(missing.reason, "tx_not_found");
});

test("verifyKitPurchase supports RPC fallback and unlocks download URL", async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    if (calls === 1) return new Response("rate limited", { status: 429 });
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: makeReceipt(9000000n) }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };
  const res = await verifyKitPurchase({
    kitId: "x402-worker-starter-kit",
    txHash: TX_HASH,
    payTo: PAY_TO,
    fetchImpl: mockFetch,
    rpcUrls: ["https://rpc1.example", "https://rpc2.example"]
  });
  assert.equal(calls, 2);
  assert.equal(res.ok, true);
  assert.equal(res.paid, true);
  assert.ok(res.downloadUrl.includes("x402-worker-starter-kit"));
});

test("worker serves /store, /api/store/catalog, /api/store/preview", async () => {
  const html = await worker.fetch(new Request("https://chainlens-web.example/store"));
  assert.equal(html.status, 200);
  assert.ok((await html.text()).includes("ChainLens Store"));

  const cat = await (await worker.fetch(new Request("https://chainlens-web.example/api/store/catalog"))).json();
  assert.equal(cat.ok, true);
  assert.equal(cat.items.length, 2);

  const prev = await (await worker.fetch(new Request("https://chainlens-web.example/api/store/preview?kit=x402-mcp-server-kit"))).json();
  assert.equal(prev.ok, true);
  assert.ok(prev.fileCount >= 6);
  assert.ok(prev.readmePreview.includes("MCP Server Kit"));
});
