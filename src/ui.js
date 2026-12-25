export function renderAppHtml(config) {
  const apiBase = config.apiBase;
  const basePayTo = config.basePayTo;
  const solPayTo = config.solanaPayTo;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>ChainLens Web — EVM Calldata Decoder, Bytecode Risk &amp; x402 Console</title>
  <meta name="description" content="Free deterministic EVM calldata decoder, contract bytecode risk inspector, and live x402 Base USDC API console for developers and AI agents." />
  <link rel="canonical" href="https://chainlens-web.dlagdhi.workers.dev/" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="ChainLens Web — EVM Calldata Decoder, Bytecode Risk &amp; x402 Console" />
  <meta property="og:description" content="Free EVM calldata decoder &amp; bytecode inspector, $9 USDC starter kits, MCP server, and live x402 Base USDC security/intel APIs." />
  <meta property="og:url" content="https://chainlens-web.dlagdhi.workers.dev/" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="ChainLens Web — EVM Security &amp; x402 Console" />
  <meta name="twitter:description" content="Decode EVM calldata, inspect contract bytecode across 6 chains, and probe live x402 Base USDC APIs." />
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "ChainLens Web",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    url: "https://chainlens-web.dlagdhi.workers.dev/",
    description: "Free interactive EVM calldata decoder, PUSH-aware bytecode risk inspector, and live x402 Base USDC API console.",
    offers: [
      { "@type": "Offer", price: "0", priceCurrency: "USD", name: "Free Calldata Decoder & Bytecode Inspector" },
      { "@type": "Offer", price: "9.00", priceCurrency: "USD", name: "Cloudflare Workers x402 Paid API Starter Kit", url: "https://chainlens-web.dlagdhi.workers.dev/store" }
    ]
  })}</script>
  <style>
    :root {
      --bg: #0b0d10;
      --panel: #12161c;
      --panel-2: #171c24;
      --border: #232a35;
      --text: #e6ecf2;
      --muted: #8b97a8;
      --accent: #38bdf8;
      --accent-dim: rgba(56, 189, 248, 0.14);
      --amber: #f59e0b;
      --red: #ef4444;
      --green: #22c55e;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--sans);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1120px; margin: 0 auto; padding: 24px 20px 64px; }
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 20px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo {
      width: 34px; height: 34px; border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--panel-2);
      display: grid; place-items: center;
      font-family: var(--mono); font-weight: 700; color: var(--accent); font-size: 14px;
    }
    .brand h1 { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -0.01em; }
    .brand .sub { font-size: 12px; color: var(--muted); }
    .status-pill {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 12px; border: 1px solid var(--border); border-radius: 999px;
      background: var(--panel); font-size: 12px; color: var(--muted); font-family: var(--mono);
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--amber); }
    .dot.ok { background: var(--green); }
    .dot.err { background: var(--red); }
    .tabs {
      display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px;
    }
    .tab {
      background: var(--panel); color: var(--muted);
      border: 1px solid var(--border); border-radius: 8px;
      padding: 8px 14px; font-size: 13px; font-weight: 500; cursor: pointer;
    }
    .tab:hover { color: var(--text); border-color: #364152; }
    .tab.active {
      background: var(--accent-dim); color: var(--accent); border-color: rgba(56,189,248,0.45);
    }
    .panel {
      background: var(--panel); border: 1px solid var(--border);
      border-radius: 10px; padding: 18px; margin-bottom: 16px;
    }
    .panel h2 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
    .panel p.desc { margin: 0 0 14px; font-size: 13px; color: var(--muted); }
    .hidden { display: none; }
    label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; font-family: var(--mono); }
    textarea, input[type="text"], select {
      width: 100%; background: #0e1116; color: var(--text);
      border: 1px solid var(--border); border-radius: 8px;
      padding: 10px 12px; font-family: var(--mono); font-size: 12.5px;
    }
    textarea { min-height: 98px; resize: vertical; }
    textarea:focus, input:focus, select:focus { outline: none; border-color: var(--accent); }
    .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 12px; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
    button.btn {
      background: var(--accent); color: #06131c; border: none; border-radius: 8px;
      padding: 9px 16px; font-size: 13px; font-weight: 600; cursor: pointer;
    }
    button.btn:hover { filter: brightness(1.08); }
    button.btn.secondary {
      background: var(--panel-2); color: var(--text); border: 1px solid var(--border);
    }
    button.btn.small { padding: 5px 10px; font-size: 12px; }
    .badge {
      display: inline-block; padding: 2px 8px; border-radius: 6px;
      font-family: var(--mono); font-size: 11px; font-weight: 600;
      border: 1px solid var(--border); background: var(--panel-2); color: var(--muted);
    }
    .badge.low { color: var(--green); border-color: rgba(34,197,94,0.35); background: rgba(34,197,94,0.08); }
    .badge.medium { color: var(--amber); border-color: rgba(245,158,11,0.35); background: rgba(245,158,11,0.08); }
    .badge.high, .badge.critical { color: var(--red); border-color: rgba(239,68,68,0.4); background: rgba(239,68,68,0.1); }
    .badge.info { color: var(--accent); border-color: rgba(56,189,248,0.35); background: var(--accent-dim); }
    .result-box {
      margin-top: 14px; border-top: 1px solid var(--border); padding-top: 14px;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12.5px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-family: var(--mono); font-weight: 500; font-size: 11.5px; }
    td.mono { font-family: var(--mono); word-break: break-all; }
    pre {
      background: #0b0e13; border: 1px solid var(--border); border-radius: 8px;
      padding: 12px; overflow-x: auto; font-family: var(--mono); font-size: 12px;
      color: #cbd5e1; margin: 10px 0 0;
    }
    .ep-card {
      background: #0e1116; border: 1px solid var(--border); border-radius: 8px;
      padding: 12px; margin-top: 10px;
    }
    .ep-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
    .wallet-box {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 10px; background: #0e1116; border: 1px solid var(--border);
      border-radius: 8px; padding: 10px 12px; margin-top: 8px; font-family: var(--mono); font-size: 12px;
    }
    .wallet-box span.addr { word-break: break-all; color: var(--text); }
    .notice {
      font-size: 12px; color: var(--muted); margin-top: 10px;
      padding: 10px 12px; border-left: 2px solid var(--accent); background: #0e1116; border-radius: 4px;
    }
    footer {
      margin-top: 32px; padding-top: 16px; border-top: 1px solid var(--border);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <div class="logo">CL</div>
        <div>
          <h1>ChainLens Web</h1>
          <div class="sub">Free EVM Calldata Decoder, Bytecode Risk Inspector &amp; Live x402 Base USDC Console</div>
        </div>
      </div>
      <div class="row" style="margin:0;">
        <a class="status-pill" href="/alpha" style="color:var(--green);border-color:rgba(34,197,94,0.4);">Live Alpha</a>
        <a class="status-pill" href="/store" style="color:var(--accent);border-color:rgba(56,189,248,0.4);">Store · $9–$19 Kits</a>
        <div class="status-pill" id="apiStatus"><span class="dot" id="apiDot"></span><span id="apiStatusText">checking x402 api...</span></div>
      </div>
    </header>

    <div class="tabs" role="tablist">
      <button class="tab active" data-tab="decoder">Calldata Decoder</button>
      <button class="tab" data-tab="bytecode">Contract Risk Inspector</button>
      <button class="tab" data-tab="x402">Live x402 Pro API</button>
      <button class="tab" data-tab="mcp">MCP Server &amp; Support</button>
    </div>

    <!-- TAB 1: CALLDATA DECODER -->
    <section id="tab-decoder">
      <div class="panel">
        <h2>Interactive EVM Calldata Decoder</h2>
        <p class="desc">Decodes 4-byte selectors, ABI static words, and high-risk flags (unlimited approvals, Permit2, proxy upgrades, ownership transfers, Safe delegatecalls). Free tier runs with zero API keys; unknown selectors optionally query 4byte.directory.</p>
        <label for="calldataInput">Raw Hex Calldata</label>
        <textarea id="calldataInput" spellcheck="false">0x095ea7b30000000000000000000000001111111254eeb25477b68fb85ed929f73a960582ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff</textarea>
        <div class="row">
          <button class="btn" id="btnDecode">Decode Calldata</button>
          <button class="btn secondary small" data-sample="approve">ERC-20 Max Approve</button>
          <button class="btn secondary small" data-sample="upgrade">UUPS Upgrade</button>
          <button class="btn secondary small" data-sample="operator">NFT setApprovalForAll</button>
          <button class="btn secondary small" data-sample="owner">transferOwnership</button>
          <label style="display:inline-flex;align-items:center;gap:6px;margin:0 0 0 auto;cursor:pointer;">
            <input type="checkbox" id="chk4byte" checked /> 4byte lookup for unknown selectors
          </label>
        </div>
        <div id="decodeOut" class="result-box hidden"></div>
      </div>
    </section>

    <!-- TAB 2: CONTRACT RISK INSPECTOR -->
    <section id="tab-bytecode" class="hidden">
      <div class="panel">
        <h2>EVM Contract Bytecode &amp; On-Chain Risk Inspector</h2>
        <p class="desc">Inspect live contract bytecode directly from public RPCs (Base, Ethereum, Arbitrum, Optimism, Polygon, BSC) or paste pre-deployment hex bytecode. Walks EVM opcodes skipping PUSH data to avoid false positives.</p>
        <div class="grid-2">
          <div>
            <label for="chainSelect">Network (for live address fetch)</label>
            <select id="chainSelect">
              <option value="base">Base Mainnet (eip155:8453)</option>
              <option value="ethereum">Ethereum Mainnet (eip155:1)</option>
              <option value="arbitrum">Arbitrum One (eip155:42161)</option>
              <option value="optimism">OP Mainnet (eip155:10)</option>
              <option value="polygon">Polygon PoS (eip155:137)</option>
              <option value="bsc">BNB Smart Chain (eip155:56)</option>
            </select>
          </div>
          <div>
            <label for="addrInput">Contract Address (e.g. Base USDC)</label>
            <input type="text" id="addrInput" value="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" spellcheck="false" />
          </div>
        </div>
        <div class="row">
          <button class="btn" id="btnFetchBytecode">Fetch &amp; Inspect On-Chain</button>
        </div>
        <div style="margin-top:14px;">
          <label for="bytecodeInput">Or Paste Raw Runtime Bytecode Hex</label>
          <textarea id="bytecodeInput" spellcheck="false" placeholder="0x6080604052..."></textarea>
          <div class="row">
            <button class="btn secondary" id="btnInspectBytecode">Inspect Pasted Bytecode</button>
            <button class="btn secondary small" id="btnSampleClone">Load EIP-1167 Minimal Proxy Sample</button>
          </div>
        </div>
        <div id="bytecodeOut" class="result-box hidden"></div>
        <div class="notice">
          Need Sourcify verification + full machine-readable agent report? Use the paid x402 Pro endpoint:
          <code>GET ${apiBase}/api/v1/evm/audit?address=&lt;addr&gt;&amp;chain=base</code> ($0.01 Base USDC, zero API keys).
        </div>
      </div>
    </section>

    <!-- TAB 3: LIVE x402 PRO API CONSOLE -->
    <section id="tab-x402" class="hidden">
      <div class="panel">
        <h2>Live x402 Base USDC Pro API Catalog</h2>
        <p class="desc">Synced live from <code>${apiBase}/.well-known/x402.json</code>. Autonomous AI agents pay per request in USDC on Base Mainnet (<code>eip155:8453</code>) using the HTTP <code>402 Payment Required</code> protocol — no accounts, no API keys, no subscriptions.</p>
        <div class="row">
          <button class="btn" id="btnRefreshCatalog">Refresh Live Catalog</button>
          <span class="badge info" id="epCountBadge">loading...</span>
          <a class="badge" href="${apiBase}/openapi.json" target="_blank" rel="noopener">OpenAPI 3.1</a>
          <a class="badge" href="${apiBase}/.well-known/x402.json" target="_blank" rel="noopener">x402.json</a>
        </div>
        <div id="catalogList"></div>
        <div id="probeOut" class="result-box hidden"></div>
      </div>
    </section>

    <!-- TAB 4: MCP SERVER & SUPPORT -->
    <section id="tab-mcp" class="hidden">
      <div class="panel">
        <h2>One-Command MCP Server for Claude, Cursor &amp; Antigravity</h2>
        <p class="desc">Install <code>chainlens-mcp</code> in your MCP client to get 7 tools: local EVM calldata decoding, bytecode heuristics, Solana SPL mint validation, and live x402 Base USDC API probing &amp; calling.</p>
        <label>Claude Desktop / Cursor / Antigravity MCP Config</label>
        <pre id="mcpSnippet">{
  "mcpServers": {
    "chainlens": {
      "command": "npx",
      "args": ["-y", "github:FOBRYN/chainlens-mcp"]
    }
  }
}</pre>
        <div class="row">
          <button class="btn secondary small" id="btnCopyMcp">Copy MCP Config</button>
          <a class="btn secondary small" href="https://github.com/FOBRYN/chainlens-mcp" target="_blank" rel="noopener">View chainlens-mcp on GitHub</a>
          <a class="btn secondary small" href="https://github.com/FOBRYN/chainlens-x402-tools" target="_blank" rel="noopener">View chainlens-x402-tools Source</a>
        </div>
      </div>
      <div class="panel">
        <h2>Direct Support / Open-Source Tips</h2>
        <p class="desc">ChainLens Web and <code>chainlens-mcp</code> are free and MIT-licensed. Optional tips fund public RPC capacity and new security analyzers — zero middlemen, zero tracking.</p>
        <label>Base / EVM USDC (eip155:8453)</label>
        <div class="wallet-box">
          <span class="addr">${basePayTo}</span>
          <button class="btn secondary small" data-copy="${basePayTo}">Copy</button>
        </div>
        <label style="margin-top:12px;">Solana USDC</label>
        <div class="wallet-box">
          <span class="addr">${solPayTo}</span>
          <button class="btn secondary small" data-copy="${solPayTo}">Copy</button>
        </div>
      </div>
    </section>

    <footer>
      <span>ChainLens Web — deterministic security tooling for EVM &amp; x402 agents.</span>
      <span>MIT Source: <a href="https://github.com/FOBRYN/chainlens-x402-tools" target="_blank" rel="noopener">FOBRYN/chainlens-x402-tools</a> · <a href="https://github.com/FOBRYN/chainlens-mcp" target="_blank" rel="noopener">FOBRYN/chainlens-mcp</a></span>
    </footer>
  </div>

  <script>
    const API_BASE = ${JSON.stringify(apiBase)};
    const SAMPLES = {
      approve: "0x095ea7b30000000000000000000000001111111254eeb25477b68fb85ed929f73a960582ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff",
      upgrade: "0x3659cfe6000000000000000000000000a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
      operator: "0xa22cb4650000000000000000000000001e0049783f008a0085193e00003d00cd54003c710000000000000000000000000000000000000000000000000000000000000001",
      owner: "0xf2fde38b000000000000000000000000dead00000000000000000000000000000000beef",
      clone: "0x363d3d373d3d3d363d73bebebebebebebebebebebebebebebebebebebebe5af43d82803e903d91602b57fd5bf3"
    };

    function esc(s) {
      return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.dataset.tab;
        ["decoder", "bytecode", "x402", "mcp"].forEach((id) => {
          document.getElementById("tab-" + id).classList.toggle("hidden", id !== target);
        });
        if (target === "x402" && !window._catalogLoaded) loadCatalog();
      });
    });

    document.querySelectorAll("[data-sample]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("calldataInput").value = SAMPLES[btn.dataset.sample];
        runDecode();
      });
    });

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const orig = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => (btn.textContent = orig), 1200);
      });
    });

    document.getElementById("btnCopyMcp").addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(document.getElementById("mcpSnippet").textContent);
      e.target.textContent = "Copied";
      setTimeout(() => (e.target.textContent = "Copy MCP Config"), 1200);
    });

    async function runDecode() {
      const out = document.getElementById("decodeOut");
      const calldata = document.getElementById("calldataInput").value.trim();
      const lookup4byte = document.getElementById("chk4byte").checked;
      out.classList.remove("hidden");
      out.innerHTML = "<span class='sub'>Decoding...</span>";
      try {
        const res = await fetch("/api/free/decode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ calldata, lookup4byte })
        });
        const data = await res.json();
        if (!data.ok) {
          out.innerHTML = "<span class='badge critical'>ERROR</span> " + esc(data.error);
          return;
        }
        let html = '<div class="row" style="margin-top:0;">' +
          '<span class="badge ' + esc(data.riskLevel) + '">RISK: ' + esc(data.riskLevel.toUpperCase()) + '</span>' +
          '<span class="badge info">' + esc(data.byteLength) + ' bytes</span>' +
          (data.selector ? '<span class="badge">selector ' + esc(data.selector) + '</span>' : '<span class="badge">native transfer</span>') +
          (data.match ? '<span class="badge">' + esc(data.match.category) + '</span>' : '') +
          '</div>';

        if (data.match) {
          html += '<pre>' + esc(data.match.sig) + '</pre>';
        } else if (data.fourByteMatches && data.fourByteMatches.length) {
          html += '<div style="margin-top:10px;font-size:12px;color:var(--muted);">4byte.directory candidates:</div><pre>' +
            esc(data.fourByteMatches.join("\\n")) + '</pre>';
        }

        if (data.riskFlags && data.riskFlags.length) {
          html += '<table><thead><tr><th>Severity</th><th>Flag</th><th>Detail</th></tr></thead><tbody>' +
            data.riskFlags.map((f) =>
              '<tr><td><span class="badge ' + esc(f.severity) + '">' + esc(f.severity) + '</span></td>' +
              '<td class="mono">' + esc(f.code) + '</td><td>' + esc(f.detail) + '</td></tr>'
            ).join("") + '</tbody></table>';
        }

        if (data.params && data.params.length) {
          html += '<table><thead><tr><th>Param</th><th>Type</th><th>Decoded Value</th></tr></thead><tbody>' +
            data.params.map((p) =>
              '<tr><td class="mono">' + esc(p.name) + '</td><td class="mono">' + esc(p.type) + '</td>' +
              '<td class="mono">' + esc(p.value) + (p.annotation ? ' <span class="badge high">' + esc(p.annotation) + '</span>' : '') + '</td></tr>'
            ).join("") + '</tbody></table>';
        } else if (data.words && data.words.length) {
          html += '<table><thead><tr><th>Word</th><th>Raw 32-byte Hex</th></tr></thead><tbody>' +
            data.words.map((w) => '<tr><td class="mono">#' + w.index + '</td><td class="mono">' + esc(w.hex) + '</td></tr>').join("") +
            '</tbody></table>';
        }
        out.innerHTML = html;
      } catch (err) {
        out.innerHTML = "<span class='badge critical'>ERROR</span> " + esc(err.message);
      }
    }
    document.getElementById("btnDecode").addEventListener("click", runDecode);

    function renderBytecodeReport(data, sourceLabel) {
      const out = document.getElementById("bytecodeOut");
      out.classList.remove("hidden");
      if (!data.ok) {
        out.innerHTML = "<span class='badge critical'>ERROR</span> " + esc(data.error);
        return;
      }
      let html = '<div class="row" style="margin-top:0;">' +
        '<span class="badge ' + esc(data.riskLevel === "none" ? "low" : data.riskLevel) + '">RISK ' + esc(data.riskScore) + '/100 (' + esc(data.riskLevel.toUpperCase()) + ')</span>' +
        '<span class="badge info">' + esc(data.byteLength) + ' bytes</span>' +
        (sourceLabel ? '<span class="badge">' + esc(sourceLabel) + '</span>' : '') +
        (data.hasSolidityMetadata ? '<span class="badge low">Solidity CBOR metadata</span>' : '') +
        (data.proxy?.isMinimalProxy ? '<span class="badge medium">EIP-1167 Proxy</span>' : '') +
        '</div>';
      if (data.summary) html += '<p class="desc" style="margin-top:10px;">' + esc(data.summary) + '</p>';
      if (data.findings && data.findings.length) {
        html += '<table><thead><tr><th>Severity</th><th>Code</th><th>Detail</th></tr></thead><tbody>' +
          data.findings.map((f) => '<tr><td><span class="badge ' + esc(f.severity) + '">' + esc(f.severity) + '</span></td><td class="mono">' + esc(f.code) + '</td><td>' + esc(f.detail) + '</td></tr>').join("") +
          '</tbody></table>';
      }
      if (data.opcodes) {
        html += '<pre>' + esc(JSON.stringify({ proxy: data.proxy, opcodes: data.opcodes, privilegeSelectors: data.privilegeSelectors }, null, 2)) + '</pre>';
      }
      out.innerHTML = html;
    }

    document.getElementById("btnFetchBytecode").addEventListener("click", async () => {
      const chain = document.getElementById("chainSelect").value;
      const address = document.getElementById("addrInput").value.trim();
      const out = document.getElementById("bytecodeOut");
      out.classList.remove("hidden");
      out.innerHTML = "Fetching on-chain bytecode from " + esc(chain) + " RPC...";
      try {
        const res = await fetch("/api/free/bytecode?chain=" + encodeURIComponent(chain) + "&address=" + encodeURIComponent(address));
        const data = await res.json();
        renderBytecodeReport(data, chain + ":" + address.slice(0, 10) + "...");
      } catch (err) {
        out.innerHTML = "<span class='badge critical'>ERROR</span> " + esc(err.message);
      }
    });

    document.getElementById("btnInspectBytecode").addEventListener("click", async () => {
      const bytecode = document.getElementById("bytecodeInput").value.trim();
      const res = await fetch("/api/free/inspect-bytecode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bytecode })
      });
      renderBytecodeReport(await res.json(), "raw bytecode");
    });

    document.getElementById("btnSampleClone").addEventListener("click", () => {
      document.getElementById("bytecodeInput").value = SAMPLES.clone;
      document.getElementById("btnInspectBytecode").click();
    });

    async function loadCatalog() {
      const list = document.getElementById("catalogList");
      const badge = document.getElementById("epCountBadge");
      const dot = document.getElementById("apiDot");
      const txt = document.getElementById("apiStatusText");
      try {
        const res = await fetch("/api/live-catalog");
        const data = await res.json();
        window._catalogLoaded = true;
        if (!data.ok) throw new Error(data.error || "Upstream unreachable");
        const eps = data.catalog?.endpoints || [];
        dot.classList.add("ok");
        txt.textContent = "x402 live · " + eps.length + " paid routes";
        badge.textContent = eps.length + " live endpoints";
        list.innerHTML = eps.map((ep, idx) =>
          '<div class="ep-card">' +
            '<div class="ep-head">' +
              '<div><span class="badge info">' + esc(ep.method) + '</span> <span class="mono" style="font-size:12.5px;">' + esc(ep.url) + '</span></div>' +
              '<div><span class="badge low">' + esc(ep.price) + ' USDC</span> <button class="btn secondary small" data-probe-idx="' + idx + '">Probe 402</button></div>' +
            '</div>' +
            '<div style="font-size:12.5px;color:var(--muted);margin-top:6px;">' + esc(ep.description) + '</div>' +
          '</div>'
        ).join("");
        window._liveEndpoints = eps;
        list.querySelectorAll("[data-probe-idx]").forEach((btn) => {
          btn.addEventListener("click", () => probeEndpoint(window._liveEndpoints[Number(btn.dataset.probeIdx)]));
        });
      } catch (err) {
        dot.classList.add("err");
        txt.textContent = "x402 api offline";
        badge.textContent = "error";
        list.innerHTML = '<div class="notice">' + esc(err.message) + '</div>';
      }
    }

    async function probeEndpoint(ep) {
      const out = document.getElementById("probeOut");
      out.classList.remove("hidden");
      out.innerHTML = "Probing HTTP 402 terms for <code>" + esc(ep.url) + "</code>...";
      const targetUrl = ep.example || ep.url;
      const body = ep.method === "POST" ? { calldata: SAMPLES.approve } : undefined;
      const res = await fetch("/api/live-probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl, method: ep.method, body })
      });
      const data = await res.json();
      out.innerHTML =
        '<div class="row" style="margin-top:0;">' +
          '<span class="badge ' + (data.status === 402 ? "low" : "medium") + '">HTTP ' + esc(data.status) + '</span>' +
          '<span class="badge info">payTo verified: ' + esc(data.paymentRequired?.accepts?.[0]?.payTo || "n/a") + '</span>' +
        '</div>' +
        '<pre>' + esc(JSON.stringify(data, null, 2)) + '</pre>';
    }

    document.getElementById("btnRefreshCatalog").addEventListener("click", loadCatalog);
    loadCatalog();
    runDecode();
  </script>
</body>
</html>`;
}
