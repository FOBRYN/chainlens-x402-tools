import { BASE_USDC_ADDRESS } from "./store.js";
import { STORE_CATALOG } from "./kits.js";

export function renderStoreHtml(config) {
  const payTo = config.basePayTo;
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
  <title>ChainLens Store — Non-Custodial Base USDC Developer Kits</title>
  <meta name="description" content="Zero-KYC non-custodial Base Mainnet USDC digital storefront. Instant ZIP delivery verified on-chain via eth_getTransactionReceipt." />
  <link rel="canonical" href="https://chainlens-web.dlagdhi.workers.dev/store" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="ChainLens Store — Non-Custodial Base USDC Developer Kits" />
  <meta property="og:description" content="Downloadable Cloudflare Workers x402 Paid API &amp; Zero-Dep MCP Server starter kits ($9 USDC on Base, instant on-chain delivery)." />
  <meta property="og:url" content="https://chainlens-web.dlagdhi.workers.dev/store" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="ChainLens Store — $9 USDC x402 Starter Kits" />
  <meta name="twitter:description" content="Zero-KYC Base Mainnet USDC checkout with instant ZIP download verified via eth_getTransactionReceipt." />
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Store",
    name: "ChainLens Store",
    url: "https://chainlens-web.dlagdhi.workers.dev/store",
    description: "Non-custodial Base Mainnet USDC digital storefront for x402 developer starter kits.",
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
    .wrap { max-width: 1080px; margin: 0 auto; padding: 24px 20px 64px; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--border); margin-bottom: 22px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--border); background: var(--panel-2); display: grid; place-items: center; font-family: var(--mono); font-weight: 700; color: var(--accent); font-size: 14px; }
    .brand h1 { margin: 0; font-size: 18px; font-weight: 600; }
    .sub { font-size: 12px; color: var(--muted); }
    .nav { display: flex; gap: 10px; align-items: center; }
    .nav a { padding: 7px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--panel); color: var(--text); font-size: 13px; }
    .nav a.active { color: var(--accent); background: var(--accent-dim); border-color: rgba(56,189,248,0.45); }
    .info-bar { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; margin-bottom: 18px; display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
    .card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .card h2 { margin: 0; font-size: 16px; }
    .price { font-family: var(--mono); font-size: 14px; font-weight: 700; color: var(--green); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(34,197,94,0.35); background: rgba(34,197,94,0.08); white-space: nowrap; }
    ul { margin: 0; padding-left: 18px; font-size: 13px; color: #cbd5e1; }
    li { margin-bottom: 4px; }
    label { display: block; font-size: 11.5px; color: var(--muted); font-family: var(--mono); margin-bottom: 5px; }
    input[type="text"] { width: 100%; background: #0e1116; color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 9px 11px; font-family: var(--mono); font-size: 12px; }
    input:focus { outline: none; border-color: var(--accent); }
    .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    button.btn, a.btn { background: var(--accent); color: #06131c; border: none; border-radius: 8px; padding: 8px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; display: inline-block; }
    button.btn.secondary, a.btn.secondary { background: var(--panel-2); color: var(--text); border: 1px solid var(--border); }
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
          <div class="sub">Non-Custodial Base Mainnet USDC Starter Kits · Instant On-Chain Delivery</div>
        </div>
      </div>
      <nav class="nav">
        <a href="/">Inspector</a>
        <a href="/store" class="active">Store</a>
      </nav>
    </header>

    <div class="info-bar">
      <div>
        <div class="sub">Send exact USDC on <strong>Base Mainnet (eip155:8453)</strong> to:</div>
        <div class="mono" style="margin-top:4px;">${payTo}</div>
        <div class="sub" style="margin-top:4px;">USDC Contract: <span class="mono">${BASE_USDC_ADDRESS}</span></div>
      </div>
      <div class="row">
        <button class="btn secondary" id="copyPayTo">Copy Wallet</button>
      </div>
    </div>

    <div class="grid" id="catalog"></div>

    <footer>
      <span>Payments settle directly to self-custody wallet. Downloads verified via Base RPC <code>eth_getTransactionReceipt</code> — zero accounts, zero KYC, zero cookies.</span>
      <a href="https://github.com/FOBRYN/chainlens-x402-tools" target="_blank" rel="noopener">Source on GitHub</a>
    </footer>
  </div>

  <script>
    const ITEMS = ${catalogJson};
    const PAY_TO = ${JSON.stringify(payTo)};

    function esc(s) {
      return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    document.getElementById("copyPayTo").addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(PAY_TO);
      e.target.textContent = "Copied";
      setTimeout(() => (e.target.textContent = "Copy Wallet"), 1200);
    });

    const root = document.getElementById("catalog");
    root.innerHTML = ITEMS.map((item) =>
      '<div class="card">' +
        '<div class="card-head"><div><h2>' + esc(item.title) + '</h2><div class="sub">v' + esc(item.version) + ' · ' + esc(item.filename) + '</div></div>' +
        '<div class="price">$' + esc(item.priceUsd) + ' USDC</div></div>' +
        '<p style="margin:0;font-size:13px;color:var(--muted);">' + esc(item.tagline) + '</p>' +
        '<ul>' + item.highlights.map((h) => '<li>' + esc(h) + '</li>').join("") + '</ul>' +
        '<div class="row"><button class="btn secondary" data-preview="' + esc(item.id) + '">Free Preview (File Tree)</button></div>' +
        '<div id="preview-' + esc(item.id) + '" class="hidden"></div>' +
        '<div style="border-top:1px solid var(--border);padding-top:12px;">' +
          '<label for="tx-' + esc(item.id) + '">Base Mainnet TX Hash (after sending ' + esc(item.priceUsd) + ' USDC)</label>' +
          '<input type="text" id="tx-' + esc(item.id) + '" placeholder="0x..." spellcheck="false" />' +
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
        const tx = document.getElementById("tx-" + id).value.trim();
        const out = document.getElementById("status-" + id);
        out.innerHTML = '<div class="sub">Checking Base RPC eth_getTransactionReceipt...</div>';
        const res = await fetch("/api/store/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kit: id, txHash: tx })
        });
        const data = await res.json();
        if (!data.ok) { out.innerHTML = '<span class="badge err">' + esc(data.error) + '</span>'; return; }
        if (data.paid) {
          out.innerHTML = '<div class="box"><span class="badge ok">VERIFIED ON-CHAIN</span> Block #' + esc(data.blockNumber) +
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
