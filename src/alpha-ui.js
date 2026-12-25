export function renderAlphaHtml({ apiBase, polyAlphaBase, basePayTo, solanaPayTo }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>ChainLens Alpha — Live Polymarket Odds, Hyperliquid Funding &amp; Gas Pulse</title>
  <meta name="description" content="Free live snapshots of Polymarket high-volume markets, Hyperliquid perpetual funding carry APR, Base &amp; Solana gas, and dual-rail x402 agent APIs." />
  <link rel="canonical" href="https://chainlens-web.dlagdhi.workers.dev/alpha" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="ChainLens Alpha — Live Polymarket, Hyperliquid Funding &amp; x402 Feeds" />
  <meta property="og:description" content="Live prediction market odds, perp funding carry APR, Base/Solana gas pulse, $19 USDC Agent Alpha Kit, and pay-per-call x402 APIs." />
  <meta property="og:url" content="https://chainlens-web.dlagdhi.workers.dev/alpha" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="ChainLens Alpha — Polymarket, Hyperliquid &amp; x402 Feeds" />
  <meta name="twitter:description" content="Real-time free market snapshots + pay-per-call dual-rail Base &amp; Solana USDC x402 agent feeds." />
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "DataFeed",
    name: "ChainLens Alpha Live Market Pulse",
    url: "https://chainlens-web.dlagdhi.workers.dev/alpha",
    description: "Real-time Polymarket odds, Hyperliquid perpetual funding rates, Base & Solana gas snapshots, and dual-rail x402 paid agent APIs.",
    provider: { "@type": "Organization", name: "ChainLens", url: "https://chainlens-web.dlagdhi.workers.dev/" }
  })}</script>
  <style>
    :root {
      --bg: #0b0d10; --panel: #12161c; --panel-2: #171c24; --border: #232a35;
      --text: #e6ecf2; --muted: #8b97a8; --accent: #38bdf8; --accent-dim: rgba(56,189,248,0.14);
      --green: #22c55e; --amber: #f59e0b; --red: #ef4444;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--sans); line-height: 1.5; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1140px; margin: 0 auto; padding: 24px 20px 64px; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--border); background: var(--panel-2); display: grid; place-items: center; font-family: var(--mono); font-weight: 700; color: var(--accent); font-size: 14px; }
    .brand h1 { margin: 0; font-size: 18px; font-weight: 600; }
    .sub { font-size: 12px; color: var(--muted); }
    .nav { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .nav a { padding: 7px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--panel); color: var(--text); font-size: 13px; }
    .nav a.active { color: var(--accent); background: var(--accent-dim); border-color: rgba(56,189,248,0.45); }
    .cta-hero {
      background: var(--panel); border: 1px solid rgba(56,189,248,0.38); border-radius: 10px;
      padding: 16px 18px; margin-bottom: 18px; display: flex; flex-wrap: wrap; gap: 14px;
      align-items: center; justify-content: space-between;
    }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .stat { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
    .stat .val { font-family: var(--mono); font-size: 19px; font-weight: 700; margin-top: 4px; color: var(--text); }
    .panel { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 18px; margin-bottom: 16px; }
    .panel-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; }
    .panel h2 { margin: 0; font-size: 15px; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-family: var(--mono); font-size: 11.5px; font-weight: 500; }
    td.mono { font-family: var(--mono); }
    .btn { background: var(--accent); color: #06131c; border: none; border-radius: 8px; padding: 8px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-block; }
    .btn.secondary { background: var(--panel-2); color: var(--text); border: 1px solid var(--border); }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-family: var(--mono); font-size: 11px; border: 1px solid var(--border); background: var(--panel-2); }
    .pos { color: var(--green); }
    .neg { color: var(--red); }
    footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid var(--border); font-size: 12px; color: var(--muted); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <div class="logo">CL</div>
        <div>
          <h1>ChainLens Alpha</h1>
          <div class="sub">Live Polymarket Odds · Hyperliquid Funding Carry · Base &amp; Solana Gas · Dual-Rail x402 Feeds</div>
        </div>
      </div>
      <nav class="nav">
        <a href="/">Inspector</a>
        <a href="/alpha" class="active">Alpha</a>
        <a href="/store">Store ($9–$19)</a>
      </nav>
    </header>

    <div class="cta-hero">
      <div>
        <div style="font-weight:600;font-size:14.5px;">Build Your Own Polymarket + Solana x402 Agent Tonight</div>
        <div class="sub" style="margin-top:2px;">Download the zero-dep <strong>Polymarket + Solana Agent Alpha Kit ($19.00 USDC)</strong> or call our live dual-rail <strong>PolyAlpha x402 API</strong> ($0.005–$0.01 Base/Solana USDC per call, zero API keys).</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn" href="/store#polymarket-solana-agent-kit">Get $19 Agent Alpha Kit</a>
        <a class="btn secondary" href="${polyAlphaBase}/.well-known/x402.json" target="_blank" rel="noopener">PolyAlpha x402 Manifest</a>
        <button class="btn secondary" id="btnRefresh">Refresh Pulse</button>
      </div>
    </div>

    <div class="stats">
      <div class="stat">
        <div class="sub">Base Mainnet Gas</div>
        <div class="val" id="statBaseGas">loading...</div>
      </div>
      <div class="stat">
        <div class="sub">Solana Median Priority Fee</div>
        <div class="val" id="statSolGas">loading...</div>
      </div>
      <div class="stat">
        <div class="sub">PolyAlpha Paid Routes</div>
        <div class="val" id="statPolyCount">loading...</div>
      </div>
      <div class="stat">
        <div class="sub">Official MCP Servers</div>
        <div class="val">3 active</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>Polymarket High-Volume Active Markets (Live Snapshot)</h2>
        <a class="badge" href="${polyAlphaBase}/api/v1/polymarket/arbitrage" target="_blank" rel="noopener">Full Arb Feed: $0.01 x402 USDC →</a>
      </div>
      <div id="pmTable"><div class="sub">Fetching live Polymarket markets...</div></div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>Hyperliquid Top Perpetual Funding Carry (Annualized APR)</h2>
        <a class="badge" href="${polyAlphaBase}/api/v1/crypto/funding-rates" target="_blank" rel="noopener">Full Carry Feed: $0.005 x402 USDC →</a>
      </div>
      <div id="hlTable"><div class="sub">Fetching live Hyperliquid metaAndAssetCtxs...</div></div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>PolyAlpha Dual-Rail x402 API Endpoints (Base + Gas-Sponsored Solana USDC)</h2>
        <span class="badge">${polyAlphaBase}</span>
      </div>
      <div id="epTable"><div class="sub">Syncing /.well-known/x402.json...</div></div>
    </div>

    <footer>
      <span>Dual-Rail Settlement: Base USDC <code>${basePayTo}</code> · Solana USDC <code>${solanaPayTo}</code></span>
      <span><a href="/llms.txt">/llms.txt</a> · <a href="${apiBase}/.well-known/x402.json">ChainLens Security x402</a> · <a href="https://github.com/FOBRYN/chainlens-x402-tools">GitHub</a></span>
    </footer>
  </div>

  <script>
    function esc(s) {
      return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }
    function usd(n) {
      return "$" + Number(n || 0).toLocaleString("en-US");
    }

    async function loadPulse() {
      try {
        const res = await fetch("/api/alpha/snapshot");
        const d = await res.json();
        document.getElementById("statBaseGas").textContent = d.gas?.base?.gwei != null ? d.gas.base.gwei + " gwei" : "n/a";
        document.getElementById("statSolGas").textContent = d.gas?.solana?.medianPriorityMicroLamports != null ? d.gas.solana.medianPriorityMicroLamports + " µ-lamports" : "5000 lamports";
        document.getElementById("statPolyCount").textContent = (d.polyAlphaApi?.endpointCount || 0) + " dual-rail";

        const pm = d.polymarket || [];
        document.getElementById("pmTable").innerHTML = pm.length
          ? '<table><thead><tr><th>Market</th><th>YES</th><th>NO</th><th>Sum</th><th>24h Vol</th><th>Liquidity</th></tr></thead><tbody>' +
            pm.map((m) =>
              '<tr><td>' + esc(m.question) + '</td><td class="mono pos">' + esc(m.yesPct) + '%</td><td class="mono">' + esc(m.noPct) + '%</td>' +
              '<td class="mono">' + esc(m.sumPrices) + '</td><td class="mono">' + esc(usd(m.volume24hrUsd)) + '</td><td class="mono">' + esc(usd(m.liquidityUsd)) + '</td></tr>'
            ).join("") + '</tbody></table>'
          : '<div class="sub">Polymarket upstream temporarily unavailable.</div>';

        const hl = d.hyperliquid || [];
        document.getElementById("hlTable").innerHTML = hl.length
          ? '<table><thead><tr><th>Perp</th><th>Mark Price</th><th>1h Funding</th><th>Annualized APR</th><th>24h Volume</th></tr></thead><tbody>' +
            hl.map((h) =>
              '<tr><td class="mono"><strong>' + esc(h.coin) + '</strong></td><td class="mono">$' + esc(h.markPx) + '</td>' +
              '<td class="mono">' + esc(h.hourlyFundingPct) + '%</td>' +
              '<td class="mono ' + (h.annualizedAprPct >= 0 ? "pos" : "neg") + '">' + (h.annualizedAprPct >= 0 ? "+" : "") + esc(h.annualizedAprPct) + '%</td>' +
              '<td class="mono">' + esc(usd(h.volume24hUsd)) + '</td></tr>'
            ).join("") + '</tbody></table>'
          : '<div class="sub">Hyperliquid upstream temporarily unavailable.</div>';

        const eps = d.polyAlphaApi?.endpoints || [];
        document.getElementById("epTable").innerHTML = eps.length
          ? '<table><thead><tr><th>Method</th><th>Endpoint</th><th>Price</th><th>Description</th></tr></thead><tbody>' +
            eps.map((e) =>
              '<tr><td class="mono"><span class="badge">' + esc(e.method) + '</span></td><td class="mono">' + esc(e.url) + '</td>' +
              '<td class="mono pos">' + esc(e.price) + '</td><td>' + esc(e.description) + '</td></tr>'
            ).join("") + '</tbody></table>'
          : '<div class="sub">Syncing PolyAlpha catalog...</div>';
      } catch (err) {
        document.getElementById("pmTable").innerHTML = '<div class="sub">Error: ' + esc(err.message) + '</div>';
      }
    }
    document.getElementById("btnRefresh").addEventListener("click", loadPulse);
    loadPulse();
  </script>
</body>
</html>`;
}
