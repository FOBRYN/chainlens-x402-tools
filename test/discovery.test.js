import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

test("worker serves /robots.txt, /sitemap.xml, /.well-known/ai-plugin.json, and /llms.txt", async () => {
  const robots = await worker.fetch(new Request("https://chainlens-web.example/robots.txt"));
  assert.equal(robots.status, 200);
  const robotsText = await robots.text();
  assert.ok(robotsText.includes("Sitemap: https://chainlens-web.example/sitemap.xml"));

  const sitemap = await worker.fetch(new Request("https://chainlens-web.example/sitemap.xml"));
  assert.equal(sitemap.status, 200);
  assert.ok((sitemap.headers.get("Content-Type") || "").includes("xml"));
  const xml = await sitemap.text();
  assert.ok(xml.includes("<loc>https://chainlens-web.example/store</loc>"));

  const plugin = await worker.fetch(new Request("https://chainlens-web.example/.well-known/ai-plugin.json"));
  assert.equal(plugin.status, 200);
  const pj = await plugin.json();
  assert.equal(pj.schema_version, "v1");
  assert.ok(pj.api.url.endsWith("/openapi.json"));

  const mockEnv = {
    X402_API: {
      fetch: async () =>
        new Response(
          JSON.stringify({
            endpoints: [
              { method: "GET", url: "https://chainlens-x402-api.dlagdhi.workers.dev/api/v1/evm/audit", price: "$0.01", network: "eip155:8453", description: "Audit contract" }
            ]
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
    }
  };
  const llms = await worker.fetch(new Request("https://chainlens-web.example/llms.txt"), mockEnv);
  assert.equal(llms.status, 200);
  const llmsText = await llms.text();
  assert.ok(llmsText.includes("/api/v1/evm/audit"));
  assert.ok(llmsText.includes("x402-worker-starter-kit"));
  assert.ok(llmsText.includes("github:FOBRYN/chainlens-mcp"));
});

test("root and /store include OpenGraph and valid JSON-LD structured data", async () => {
  for (const path of ["/", "/store"]) {
    const res = await worker.fetch(new Request(`https://chainlens-web.example${path}`));
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('property="og:title"'), `${path} missing og:title`);
    assert.ok(html.includes('name="twitter:card"'), `${path} missing twitter:card`);
    const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
    assert.ok(match, `${path} missing JSON-LD`);
    const parsed = JSON.parse(match[1]);
    assert.equal(parsed["@context"], "https://schema.org");
  }
});
