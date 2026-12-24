import test from "node:test";
import assert from "node:assert/strict";
import { buildZip, crc32 } from "../src/zip.js";
import { STORE_CATALOG } from "../src/kits.js";
import {
  BASE_USDC_ADDRESS,
  ERC20_TRANSFER_TOPIC,
  SOLANA_USDC_MINT,
  inspectReceiptForUsdcPayment,
  inspectSolanaTxForUsdcPayment,
  normalizeSolanaSignature,
  padAddressTopic,
  verifyKitPurchase
} from "../src/store.js";
import worker from "../src/worker.js";

const PAY_TO = "0xA8B6fe1027abf8fa68eB462884015d8a1967e6cA";
const SOL_PAY_TO = "5Kbegb4P6CjYbFBzA8EoQxsSSMmADHcUj3CQ8h4x6XDF";
const SENDER = "0x1111111111111111111111111111111111111111";
const TX_HASH = "0x" + "ab".repeat(32);
// Valid 64-byte all-zero signature encoded in Base58 (64 '1's)
const DUMMY_SOL_SIG = "1".repeat(64);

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

function makeSolTx({ pre = null, post = "15000000", owner = SOL_PAY_TO, mint = SOLANA_USDC_MINT, err = null }) {
  return {
    slot: 485500000,
    blockTime: 1798130000,
    meta: {
      err,
      preTokenBalances: pre === null ? [] : [{ accountIndex: 1, mint, owner, uiTokenAmount: { amount: String(pre) } }],
      postTokenBalances: [{ accountIndex: 1, mint, owner, uiTokenAmount: { amount: String(post) } }]
    }
  };
}

test("crc32 and buildZip produce valid STORE zip archives for all 3 kits", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  assert.equal(STORE_CATALOG.length, 3);
  for (const item of STORE_CATALOG) {
    const zip = buildZip(item.buildFiles(PAY_TO, SOL_PAY_TO));
    assert.equal(zip[0], 0x50);
    assert.equal(zip[1], 0x4b);
    assert.equal(zip[2], 0x03);
    assert.equal(zip[3], 0x04);
    assert.ok(zip.length > 2000);
  }
});

test("inspectReceiptForUsdcPayment verifies exact Base transfer and rejects mismatches", () => {
  const ok = inspectReceiptForUsdcPayment(makeReceipt(9000000n), { payTo: PAY_TO, minAmountAtomic: "9000000" });
  assert.equal(ok.paid, true);
  assert.equal(ok.paidAtomic, "9000000");
  assert.equal(ok.from, SENDER);

  assert.equal(inspectReceiptForUsdcPayment(makeReceipt(8999999n), { payTo: PAY_TO, minAmountAtomic: "9000000" }).reason, "insufficient_amount");
  assert.equal(inspectReceiptForUsdcPayment(makeReceipt(9000000n, "0xdead00000000000000000000000000000000beef"), { payTo: PAY_TO, minAmountAtomic: "9000000" }).reason, "no_usdc_transfer_to_recipient");
  assert.equal(inspectReceiptForUsdcPayment(makeReceipt(9000000n, PAY_TO, "0x1", "0x0000000000000000000000000000000000000001"), { payTo: PAY_TO, minAmountAtomic: "9000000" }).reason, "no_usdc_transfer_to_recipient");
  assert.equal(inspectReceiptForUsdcPayment(makeReceipt(9000000n, PAY_TO, "0x0"), { payTo: PAY_TO, minAmountAtomic: "9000000" }).reason, "tx_reverted");
  assert.equal(inspectReceiptForUsdcPayment(null, { payTo: PAY_TO, minAmountAtomic: "9000000" }).reason, "tx_not_found");
});

test("Solana SPL USDC verification handles new ATA, delta, wrong mint/owner, failed tx", () => {
  assert.equal(normalizeSolanaSignature(DUMMY_SOL_SIG), DUMMY_SOL_SIG);
  assert.equal(normalizeSolanaSignature("bad-sig!"), null);

  // Newly created ATA (no preTokenBalances entry) receiving $15 USDC
  const newAta = inspectSolanaTxForUsdcPayment(makeSolTx({ pre: null, post: "15000000" }), { payTo: SOL_PAY_TO, minAmountAtomic: "15000000" });
  assert.equal(newAta.paid, true);
  assert.equal(newAta.chain, "solana");
  assert.equal(newAta.paidAtomic, "15000000");

  // Existing ATA delta = 20 - 5 = 15 USDC
  const deltaOk = inspectSolanaTxForUsdcPayment(makeSolTx({ pre: "5000000", post: "20000000" }), { payTo: SOL_PAY_TO, minAmountAtomic: "15000000" });
  assert.equal(deltaOk.paid, true);

  // Insufficient delta (10 - 5 = 5 USDC < 15 USDC)
  assert.equal(inspectSolanaTxForUsdcPayment(makeSolTx({ pre: "5000000", post: "10000000" }), { payTo: SOL_PAY_TO, minAmountAtomic: "15000000" }).reason, "insufficient_amount");
  assert.equal(inspectSolanaTxForUsdcPayment(makeSolTx({ owner: "OtherOwner111111111111111111111111111111111" }), { payTo: SOL_PAY_TO, minAmountAtomic: "15000000" }).reason, "no_usdc_transfer_to_recipient");
  assert.equal(inspectSolanaTxForUsdcPayment(makeSolTx({ mint: "So11111111111111111111111111111111111111112" }), { payTo: SOL_PAY_TO, minAmountAtomic: "15000000" }).reason, "no_usdc_transfer_to_recipient");
  assert.equal(inspectSolanaTxForUsdcPayment(makeSolTx({ err: { InstructionError: [0, "Custom"] } }), { payTo: SOL_PAY_TO, minAmountAtomic: "15000000" }).reason, "tx_failed");
  assert.equal(inspectSolanaTxForUsdcPayment(null, { payTo: SOL_PAY_TO, minAmountAtomic: "15000000" }).reason, "tx_not_found");
});

test("verifyKitPurchase supports RPC fallback on both Base and Solana", async () => {
  let baseCalls = 0;
  const baseRes = await verifyKitPurchase({
    kitId: "x402-worker-starter-kit",
    chain: "base",
    txHash: TX_HASH,
    payTo: PAY_TO,
    fetchImpl: async () => (++baseCalls === 1 ? new Response("429", { status: 429 }) : Response.json({ jsonrpc: "2.0", id: 1, result: makeReceipt(9000000n) })),
    rpcUrls: ["https://b1.example", "https://b2.example"]
  });
  assert.equal(baseCalls, 2);
  assert.equal(baseRes.paid, true);
  assert.ok(baseRes.downloadUrl.includes("chain=base"));

  let solCalls = 0;
  const solRes = await verifyKitPurchase({
    kitId: "dual-rail-x402-pro-bundle",
    chain: "solana",
    txHash: DUMMY_SOL_SIG,
    solanaPayTo: SOL_PAY_TO,
    fetchImpl: async () => (++solCalls === 1 ? new Response("429", { status: 429 }) : Response.json({ jsonrpc: "2.0", id: 1, result: makeSolTx({ pre: "0", post: "15000000" }) })),
    rpcUrls: ["https://s1.example", "https://s2.example"]
  });
  assert.equal(solCalls, 2);
  assert.equal(solRes.paid, true);
  assert.ok(solRes.downloadUrl.includes("chain=solana"));
});

test("worker serves dual-rail /store catalog and previews all 3 kits", async () => {
  const html = await worker.fetch(new Request("https://chainlens-web.example/store"));
  assert.equal(html.status, 200);
  const body = await html.text();
  assert.ok(body.includes("Solana SPL USDC"));

  const cat = await (await worker.fetch(new Request("https://chainlens-web.example/api/store/catalog"))).json();
  assert.equal(cat.ok, true);
  assert.equal(cat.paymentRails.length, 2);
  assert.equal(cat.items.length, 3);

  const prev = await (await worker.fetch(new Request("https://chainlens-web.example/api/store/preview?kit=dual-rail-x402-pro-bundle"))).json();
  assert.equal(prev.ok, true);
  assert.equal(prev.fileCount, 9);
  assert.equal(prev.priceUsd, "15.00");
});
