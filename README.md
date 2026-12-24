# ChainLens Web (`chainlens-x402-tools`)

Interactive EVM Calldata Decoder, Contract Bytecode Risk Inspector, and Live x402 Base USDC API Console — deployed at zero cost on Cloudflare Workers.

- **Live Web App:** `https://chainlens-web.dlagdhi.workers.dev`
- **Non-Custodial USDC Storefront:** `https://chainlens-web.dlagdhi.workers.dev/store`
- **Live x402 Pro API Backend:** `https://chainlens-x402-api.dlagdhi.workers.dev`
- **Companion MCP Server:** [`FOBRYN/chainlens-mcp`](https://github.com/FOBRYN/chainlens-mcp)

## Features

- **EVM Calldata Decoder** — 48+ high-signal selectors (ERC-20, Permit2, EIP-2612, ERC-721/1155, UUPS/EIP-1967 proxy upgrades, Ownable, AccessControl, Gnosis Safe, Uniswap, Multicall, Aave) with automatic risk flags and optional `4byte.directory` fallback.
- **Bytecode Risk Inspector** — PUSH-aware opcode walker detecting `SELFDESTRUCT`, `CALLCODE`, `DELEGATECALL`, `CREATE2`, EIP-1167 minimal proxies, EIP-1967 proxy storage slots, Solidity CBOR metadata, and privilege selectors. Works offline on raw hex or fetches live bytecode via public RPCs with multi-RPC fallback (`base`, `ethereum`, `arbitrum`, `optimism`, `polygon`, `bsc`).
- **Live x402 Pro API Console** — dynamically pulls `/.well-known/x402.json` and `/health` from the live ChainLens x402 API via Cloudflare Service Binding, probes HTTP `402 Payment Required` responses, and decodes base64 `PAYMENT-REQUIRED` headers.
- **Non-Custodial Base USDC Store (`/store`)** — sells 2 downloadable developer starter kits (`x402-worker-starter-kit` and `x402-mcp-server-kit`, $9 USDC each) delivered as deterministic ZIP archives verified on-chain via Base RPC `eth_getTransactionReceipt` (`Transfer` log matching Base USDC contract, recipient wallet, and amount). Includes free file-tree & README preview routes.
- **Direct Open-Source Support** — zero cookies, zero tracking, MIT-licensed.
  - Base / EVM USDC (`eip155:8453`): `0xA8B6fe1027abf8fa68eB462884015d8a1967e6cA`
  - Solana USDC: `5Kbegb4P6CjYbFBzA8EoQxsSSMmADHcUj3CQ8h4x6XDF`

## Local Development & Tests

```bash
npm run check
npm test
npm run dev
```

## Deploy to Cloudflare Workers

```bash
npx wrangler deploy
```

## License

MIT
