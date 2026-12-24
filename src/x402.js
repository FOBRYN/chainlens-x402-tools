export function decodePaymentRequiredHeader(headerValue) {
  if (!headerValue || typeof headerValue !== "string") return null;
  try {
    const jsonStr = atob(headerValue.trim());
    const parsed = JSON.parse(jsonStr);
    const accepts = Array.isArray(parsed.accepts)
      ? parsed.accepts.map((a) => ({
          scheme: a.scheme,
          network: a.network,
          asset: a.asset,
          payTo: a.payTo,
          amountAtomic: a.amount,
          amountUsd: formatUsdcAtomic(a.amount),
          maxTimeoutSeconds: a.maxTimeoutSeconds
        }))
      : [];
    return {
      x402Version: parsed.x402Version ?? null,
      error: parsed.error ?? null,
      resource: parsed.resource ?? null,
      accepts,
      hasBazaar: Boolean(parsed.extensions?.bazaar)
    };
  } catch {
    return null;
  }
}

export function formatUsdcAtomic(amountStr) {
  if (amountStr === undefined || amountStr === null) return null;
  const s = String(amountStr);
  if (!/^\d+$/.test(s)) return null;
  const atomic = BigInt(s);
  const whole = atomic / 1_000_000n;
  const frac = (atomic % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `$${whole}.${frac} USDC` : `$${whole} USDC`;
}

export function isAllowedX402Url(targetUrl, allowedOrigin) {
  try {
    const parsed = new URL(targetUrl);
    const allowed = new URL(allowedOrigin);
    return parsed.origin === allowed.origin && parsed.pathname.startsWith("/api/");
  } catch {
    return false;
  }
}
