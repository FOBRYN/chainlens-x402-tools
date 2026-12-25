import { BASE_USDC_ADDRESS, SOLANA_USDC_MINT } from "./store.js";
import { STORE_CATALOG } from "./kits.js";

export function renderStoreHtml(config) {
  const payTo = config.basePayTo;
  const solPayTo = config.solanaPayTo;
  const catalogJson = JSON.stringify(
    STORE_CATALOG.map(({ id, title, priceUsd, priceAtomic, version, tagline, filename, highlights }) => ({
      id,
      title,
      priceUsd,
      priceAtomic,
      version,
      tagline,
      filename,
      highlights
    }))
  );

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>ChainLens Store — Dual-Rail Base &amp; Solana USDC Developer Kits</title>
  <meta name="description" content="Zero-KYC non-custodial Base &amp; Solana USDC digital storefront. Instant ZIP delivery verified on-chain via Base or Solana RPC." />
  <link rel="canonical" href="https://chainlens-web.dlagdhi.workers.dev/store" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="ChainLens Store — Dual-Rail Base &amp; Solana USDC Developer Kits" />
  <meta property="og:description" content="Downloadable Cloudflare Workers x402 Paid API, Zero-Dep MCP Server, Dual-Rail Pro Bundle, and Polymarket+Solana Agent Alpha Kit ($9–$19 USDC on Base or Solana)." />
  <meta property="og:url" content="https://chainlens-web.dlagdhi.workers.dev/store" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="ChainLens Store — Base &amp; Solana USDC x402 Kits" />
  <meta name="twitter:description" content="Zero-KYC Base or Solana SPL USDC checkout with instant ZIP download verified on-chain." />
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Store",
    name: "ChainLens Store",
    url: "https://chainlens-web.dlagdhi.workers.dev/store",
    description: "Non-custodial dual-rail Base & Solana Mainnet USDC digital storefront for x402 developer starter kits.",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "x402 Developer Starter Kits",
      itemListElement: STORE_CATALOG.map((k) => ({
        "@type": "Offer",
        name: k.title,
        price: k.priceUsd,
        priceCurrency: "USD",
        url: `https://chainlens-web.dlagdhi.workers.dev/store#${k.id}`
      }))
    }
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
    .wrap { max-width: 1120px; margin: 0 auto; padding: 24px 20px 64px; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--border); margin-bottom: 22px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--border); background: var(--panel-2); display: grid; place-items: center; font-family: var(--mono); font-weight: 700; color: var(--accent); font-size: 14px; }
    .brand h1 { margin: 0; font-size: 18px; font-weight: 600; }
    .sub { font-size: 12px; color: var(--muted); }
    .nav { display: flex; gap: 10px; align-items: center; }
    .nav a { padding: 7px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--panel); color: var(--text); font-size: 13px; }
    .nav a.active { color: var(--accent); background: var(--accent-dim); border-color: rgba(56,189,248,0.45); }
    .rails { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; margin-bottom: 20px; }
    .rail-box { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
    .card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .card h2 { margin: 0; font-size: 16px; }
    .price { font-family: var(--mono); font-size: 14px; font-weight: 700; color: var(--green); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(34,197,94,0.35); background: rgba(34,197,94,0.08); white-space: nowrap; }
    ul { margin: 0; padding-left: 18px; font-size: 13px; color: #cbd5e1; }
    li { margin-bottom: 4px; }
    label { display: block; font-size: 11.5px; color: var(--muted); font-family: var(--mono); margin-bottom: 5px; }
    input[type="text"], select { width: 100%; background: #0e1116; color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 9px 11px; font-family: var(--mono); font-size: 12px; }
    input:focus, select:focus { outline: none; border-color: var(--accent); }
    .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    button.btn, a.btn { background: var(--accent); color: #06131c; border: none; border-radius: 8px; padding: 8px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-block; }
    button.btn.secondary, a.btn.secondary { background: var(--panel-2); color: var(--text); border: 1px solid var(--border); }
    button.btn.small { padding: 5px 10px; font-size: 11.5px; }
    .mono { font-family: var(--mono); word-break: break-all; font-size: 12px; }
    .box { background: #0e1116; border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; font-size: 12.5px; }
    pre { margin: 8px 0 0; background: #0b0e13; border: 1px solid var(--border); border-radius: 8px; padding: 10px; overflow-x: auto; font-family: var(--mono); font-size: 11.5px; color: #cbd5e1; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 5px; font-family: var(--mono); font-size: 11px; border: 1px solid var(--border); }
    .badge.ok { color: var(--green); border-color: rgba(34,197,94,0.4); }
    .badge.err { color: var(--red); border-color: rgba(239,68,68,0.4); }
    .hidden { display: none; }
    footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid var(--border); font-size: 12px; color: var(--muted); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <div class="logo">CL</div>
        <div>
          <h1>ChainLens Store</h1>
          <div class="sub">Dual-Rail Base &amp; Solana USDC Starter Kits · Instant On-Chain Delivery</div>
        </div>
      </div>
      <nav class="nav">
        <a href="/">Inspector</a>
        <a href="/alpha">Alpha</a>
        <a href="/store" class="active">Store</a>
      </nav>
    </header>

    <div class="rails">
      <div class="rail-box">
        <div class="row" style="justify-content:space-between;">
          <span class="sub"><strong>Rail 1: Base Mainnet USDC</strong> (<code>eip155:8453</code>)</span>
          <button class="btn secondary small" data-copy="${payTo}">Copy</button>
        </div>
        <div class="mono" style="margin-top:6px;">${payTo}</div>
        <div class="sub" style="margin-top:4px;">USDC: <span class="mono">${BASE_USDC_ADDRESS}</span></div>
      </div>
      <div class="rail-box">
        <div class="row" style="justify-content:space-between;">
          <span class="sub"><strong>Rail 2: Solana SPL USDC</strong> (Mainnet)</span>
          <button class="btn secondary small" data-copy="${solPayTo}">Copy</button>
        </div>
        <div class="mono" style="margin-top:6px;">${solPayTo}</div>
        <div class="sub" style="margin-top:4px;">Mint: <span class="mono">${SOLANA_USDC_MINT}</span></div>
      </div>
    </div>

    <div class="grid" id="catalog"></div>

    <footer>
      <span>Non-custodial settlement directly to self-custody wallets. Verified via Base <code>eth_getTransactionReceipt</code> or Solana <code>getTransaction</code> — zero accounts, zero KYC.</span>
      <a href="https://github.com/FOBRYN/chainlens-x402-tools" target="_blank" rel="noopener">Source on GitHub</a>
    </footer>
  </div>

  <script>
    const ITEMS = ${catalogJson};

    function esc(s) {
      return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const orig = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = orig), 1200);
      });
    });

    const root = document.getElementById("catalog");
    root.innerHTML = ITEMS.map((item) =>
      '<div class="card" id="' + esc(item.id) + '">' +
        '<div class="card-head"><div><h2>' + esc(item.title) + '</h2><div class="sub">v' + esc(item.version) + ' · ' + esc(item.filename) + '</div></div>' +
        '<div class="price">$' + esc(item.priceUsd) + ' USDC</div></div>' +
        '<p style="margin:0;font-size:13px;color:var(--muted);">' + esc(item.tagline) + '</p>' +
        '<ul>' + item.highlights.map((h) => '<li>' + esc(h) + '</li>').join("") + '</ul>' +
        '<div class="row"><button class="btn secondary small" data-preview="' + esc(item.id) + '">Free Preview (File Tree)</button></div>' +
        '<div id="preview-' + esc(item.id) + '" class="hidden"></div>' +
        '<div style="border-top:1px solid var(--border);padding-top:12px;">' +
          '<label for="chain-' + esc(item.id) + '">Payment Network</label>' +
          '<select id="chain-' + esc(item.id) + '" style="margin-bottom:8px;">' +
            '<option value="base">Base Mainnet USDC (0x... tx hash)</option>' +
            '<option value="solana">Solana SPL USDC (Base58 signature)</option>' +
          '</select>' +
          '<label for="tx-' + esc(item.id) + '">Transaction Hash / Solana Signature</label>' +
          '<input type="text" id="tx-' + esc(item.id) + '" placeholder="0x... or Solana Base58 sig" spellcheck="false" />' +
          '<div class="row" style="margin-top:8px;"><button class="btn" data-verify="' + esc(item.id) + '">Verify On-Chain &amp; Unlock ZIP</button></div>' +
          '<div id="status-' + esc(item.id) + '" style="margin-top:8px;"></div>' +
        '</div>' +
      '</div>'
    ).join("");

    root.querySelectorAll("[data-preview]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.preview;
        const box = document.getElementById("preview-" + id);
        box.classList.remove("hidden");
        box.innerHTML = '<div class="sub">Loading preview...</div>';
        const res = await fetch("/api/store/preview?kit=" + encodeURIComponent(id));
        const data = await res.json();
        if (!data.ok) { box.innerHTML = '<span class="badge err">' + esc(data.error) + '</span>'; return; }
        box.innerHTML = '<div class="box"><div class="sub">Archive files (' + data.fileCount + ' files, ' + data.totalBytes + ' bytes):</div><pre>' +
          esc(data.files.map((f) => f.path + " (" + f.bytes + "B)").join("\\n")) + '</pre>' +
          '<div class="sub" style="margin-top:8px;">README.md preview:</div><pre>' + esc(data.readmePreview) + '</pre></div>';
      });
    });

    root.querySelectorAll("[data-verify]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.verify;
        const chain = document.getElementById("chain-" + id).value;
        const tx = document.getElementById("tx-" + id).value.trim();
        const out = document.getElementById("status-" + id);
        out.innerHTML = '<div class="sub">Checking ' + esc(chain) + ' RPC...</div>';
        const res = await fetch("/api/store/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kit: id, chain, txHash: tx })
        });
        const data = await res.json();
        if (!data.ok) { out.innerHTML = '<span class="badge err">' + esc(data.error) + '</span>'; return; }
        if (data.paid) {
          out.innerHTML = '<div class="box"><span class="badge ok">VERIFIED ON ' + esc(String(data.chain || chain).toUpperCase()) + '</span>' +
            ' · Paid ' + esc((Number(data.paidAtomic) / 1e6).toFixed(2)) + ' USDC' +
            '<div style="margin-top:8px;"><a class="btn" href="' + esc(data.downloadUrl) + '">Download ' + esc(data.kit.filename) + '</a></div></div>';
        } else {
          out.innerHTML = '<div class="box"><span class="badge err">NOT VERIFIED</span> Reason: <code>' + esc(data.reason) + '</code></div>';
        }
      });
    });
  </script>
</body>
</html>`;
}
