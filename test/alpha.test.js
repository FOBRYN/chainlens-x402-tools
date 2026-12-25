import test from "node:test";
import assert from "node:assert/strict";
import { parseHyperliquidFunding, parsePolymarketMarkets } from "../src/alpha.js";
import worker from "../src/worker.js";

test("parsePolymarketMarkets and parseHyperliquidFunding compute clean metrics", () => {
  const pm = parsePolymarketMarkets([
    { question: "Will BTC hit 150k?", slug: "btc-150k", outcomePrices: '["0.62","0.39"]', volume24hr: "125000.4", liquidity: "45000.8" }
  ]);
  assert.equal(pm.length, 1);
  assert.equal(pm[0].yesPct, 62);
  assert.equal(pm[0].sumPrices, 1.01);
  assert.equal(pm[0].volume24hrUsd, 125000);

  const hl = parseHyperliquidFunding([
    { universe: [{ name: "BTC" }, { name: "ILLIQ" }] },
    [
      { markPx: "105000", funding: "0.0001", dayNtlVlm: "500000000", openInterest: "1000" },
      { markPx: "0.01", funding: "0.005", dayNtlVlm: "100", openInterest: "10" }
    ]
  ]);
  assert.equal(hl.length, 1);
  assert.equal(hl[0].coin, "BTC");
  assert.equal(hl[0].annualizedAprPct, 87.6);
});

test("worker serves /alpha with OG + JSON-LD, and includes /alpha & polyalpha in /sitemap.xml and /llms.txt", async () => {
  const res = await worker.fetch(new Request("https://chainlens-web.example/alpha"));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes("ChainLens Alpha"));
  assert.ok(html.includes('property="og:title"'));
  const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(ld);
  assert.equal(JSON.parse(ld[1])["@type"], "DataFeed");

  const sm = await (await worker.fetch(new Request("https://chainlens-web.example/sitemap.xml"))).text();
  assert.ok(sm.includes("<loc>https://chainlens-web.example/alpha</loc>"));

  const llms = await (await worker.fetch(new Request("https://chainlens-web.example/llms.txt"))).text();
  assert.ok(llms.includes("polyalpha-x402-api.dlagdhi.workers.dev"));
  assert.ok(llms.includes("/alpha"));
});
