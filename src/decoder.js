export const MAX_UINT256 = (1n << 256n) - 1n;
export const UNLIMITED_THRESHOLD = 1n << 200n;

export const KNOWN_SELECTORS = Object.freeze({
  "0x095ea7b3": { name: "approve", sig: "approve(address,uint256)", params: ["address:spender", "uint256:amount"], category: "ERC-20" },
  "0xa9059cbb": { name: "transfer", sig: "transfer(address,uint256)", params: ["address:to", "uint256:amount"], category: "ERC-20" },
  "0x23b872dd": { name: "transferFrom", sig: "transferFrom(address,address,uint256)", params: ["address:from", "address:to", "uint256:amount"], category: "ERC-20" },
  "0x39509351": { name: "increaseAllowance", sig: "increaseAllowance(address,uint256)", params: ["address:spender", "uint256:addedValue"], category: "ERC-20" },
  "0xa457c2d7": { name: "decreaseAllowance", sig: "decreaseAllowance(address,uint256)", params: ["address:spender", "uint256:subtractedValue"], category: "ERC-20" },
  "0x40c10f19": { name: "mint", sig: "mint(address,uint256)", params: ["address:to", "uint256:amount"], category: "Privilege" },
  "0x42966c68": { name: "burn", sig: "burn(uint256)", params: ["uint256:amount"], category: "ERC-20" },
  "0x70a08231": { name: "balanceOf", sig: "balanceOf(address)", params: ["address:account"], category: "Read" },
  "0xdd62ed3e": { name: "allowance", sig: "allowance(address,address)", params: ["address:owner", "address:spender"], category: "Read" },
  "0xd505accf": { name: "permit", sig: "permit(address,address,uint256,uint256,uint8,bytes32,bytes32)", params: ["address:owner", "address:spender", "uint256:value", "uint256:deadline", "uint8:v", "bytes32:r", "bytes32:s"], category: "Permit" },
  "0x87517c45": { name: "approve", sig: "approve(address,address,uint160,uint48)", params: ["address:token", "address:spender", "uint160:amount", "uint48:expiration"], category: "Permit2" },
  "0x2b67b570": { name: "permit", sig: "permit(address,tuple,bytes)", params: ["address:owner", "offset:permitSingle", "offset:signature"], category: "Permit2" },
  "0xa22cb465": { name: "setApprovalForAll", sig: "setApprovalForAll(address,bool)", params: ["address:operator", "bool:approved"], category: "ERC-721/1155" },
  "0x42842e0e": { name: "safeTransferFrom", sig: "safeTransferFrom(address,address,uint256)", params: ["address:from", "address:to", "uint256:tokenId"], category: "ERC-721" },
  "0xb88d4fde": { name: "safeTransferFrom", sig: "safeTransferFrom(address,address,uint256,bytes)", params: ["address:from", "address:to", "uint256:tokenId", "offset:data"], category: "ERC-721" },
  "0xf242432a": { name: "safeTransferFrom", sig: "safeTransferFrom(address,address,uint256,uint256,bytes)", params: ["address:from", "address:to", "uint256:id", "uint256:amount", "offset:data"], category: "ERC-1155" },
  "0x3659cfe6": { name: "upgradeTo", sig: "upgradeTo(address)", params: ["address:newImplementation"], category: "Proxy" },
  "0x4f1ef286": { name: "upgradeToAndCall", sig: "upgradeToAndCall(address,bytes)", params: ["address:newImplementation", "offset:data"], category: "Proxy" },
  "0x8f283970": { name: "changeAdmin", sig: "changeAdmin(address)", params: ["address:newAdmin"], category: "Proxy" },
  "0x99a88ec4": { name: "upgrade", sig: "upgrade(address,address)", params: ["address:proxy", "address:implementation"], category: "Proxy" },
  "0x9623609d": { name: "upgradeAndCall", sig: "upgradeAndCall(address,address,bytes)", params: ["address:proxy", "address:implementation", "offset:data"], category: "Proxy" },
  "0xf2fde38b": { name: "transferOwnership", sig: "transferOwnership(address)", params: ["address:newOwner"], category: "Admin" },
  "0x715018a6": { name: "renounceOwnership", sig: "renounceOwnership()", params: [], category: "Admin" },
  "0x2f2ff15d": { name: "grantRole", sig: "grantRole(bytes32,address)", params: ["bytes32:role", "address:account"], category: "AccessControl" },
  "0xd547741f": { name: "revokeRole", sig: "revokeRole(bytes32,address)", params: ["bytes32:role", "address:account"], category: "AccessControl" },
  "0x36568abe": { name: "renounceRole", sig: "renounceRole(bytes32,address)", params: ["bytes32:role", "address:account"], category: "AccessControl" },
  "0x8456cb59": { name: "pause", sig: "pause()", params: [], category: "Admin" },
  "0x3f4ba83a": { name: "unpause", sig: "unpause()", params: [], category: "Admin" },
  "0x6a761202": { name: "execTransaction", sig: "execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes)", params: ["address:to", "uint256:value", "offset:data", "uint8:operation", "uint256:safeTxGas", "uint256:baseGas", "uint256:gasPrice", "address:gasToken", "address:refundReceiver", "offset:signatures"], category: "Safe" },
  "0x694e80c3": { name: "changeThreshold", sig: "changeThreshold(uint256)", params: ["uint256:threshold"], category: "Safe" },
  "0x0d582f13": { name: "addOwnerWithThreshold", sig: "addOwnerWithThreshold(address,uint256)", params: ["address:owner", "uint256:threshold"], category: "Safe" },
  "0xf8dc5dd9": { name: "removeOwner", sig: "removeOwner(address,address,uint256)", params: ["address:prevOwner", "address:owner", "uint256:threshold"], category: "Safe" },
  "0x3593564c": { name: "execute", sig: "execute(bytes,bytes[],uint256)", params: ["offset:commands", "offset:inputs", "uint256:deadline"], category: "Router" },
  "0x38ed1739": { name: "swapExactTokensForTokens", sig: "swapExactTokensForTokens(uint256,uint256,address[],address,uint256)", params: ["uint256:amountIn", "uint256:amountOutMin", "offset:path", "address:to", "uint256:deadline"], category: "DEX" },
  "0x7ff36ab5": { name: "swapExactETHForTokens", sig: "swapExactETHForTokens(uint256,address[],address,uint256)", params: ["uint256:amountOutMin", "offset:path", "address:to", "uint256:deadline"], category: "DEX" },
  "0x18cbafe5": { name: "swapExactTokensForETH", sig: "swapExactTokensForETH(uint256,uint256,address[],address,uint256)", params: ["uint256:amountIn", "uint256:amountOutMin", "offset:path", "address:to", "uint256:deadline"], category: "DEX" },
  "0x04e45aaf": { name: "exactInputSingle", sig: "exactInputSingle(tuple)", params: ["address:tokenIn", "address:tokenOut", "uint24:fee", "address:recipient", "uint256:amountIn", "uint256:amountOutMinimum", "uint160:sqrtPriceLimitX96"], category: "UniswapV3" },
  "0xac9650d8": { name: "multicall", sig: "multicall(bytes[])", params: ["offset:data"], category: "Multicall" },
  "0x5ae401dc": { name: "multicall", sig: "multicall(uint256,bytes[])", params: ["uint256:deadline", "offset:data"], category: "Multicall" },
  "0x82ad56cb": { name: "aggregate3", sig: "aggregate3(tuple[])", params: ["offset:calls"], category: "Multicall" },
  "0xd0e30db0": { name: "deposit", sig: "deposit()", params: [], category: "WETH" },
  "0x2e1a7d4d": { name: "withdraw", sig: "withdraw(uint256)", params: ["uint256:wad"], category: "WETH" },
  "0x617ba037": { name: "supply", sig: "supply(address,uint256,address,uint16)", params: ["address:asset", "uint256:amount", "address:onBehalfOf", "uint16:referralCode"], category: "Aave" },
  "0x69328dec": { name: "withdraw", sig: "withdraw(address,uint256,address)", params: ["address:asset", "uint256:amount", "address:to"], category: "Aave" },
  "0xa415bcad": { name: "borrow", sig: "borrow(address,uint256,uint256,uint16,address)", params: ["address:asset", "uint256:amount", "uint256:interestRateMode", "uint16:referralCode", "address:onBehalfOf"], category: "Aave" },
  "0x573ade81": { name: "repay", sig: "repay(address,uint256,uint256,address)", params: ["address:asset", "uint256:amount", "uint256:interestRateMode", "address:onBehalfOf"], category: "Aave" },
  "0x00f714ce": { name: "withdraw", sig: "withdraw(uint256,address)", params: ["uint256:amount", "address:to"], category: "Vault" },
  "0xe1c7392a": { name: "initialize", sig: "initialize()", params: [], category: "Proxy" }
});

export function normalizeHex(input) {
  if (typeof input !== "string") return null;
  const cleaned = input.trim().replace(/\s+/g, "");
  if (!cleaned) return null;
  const body = cleaned.startsWith("0x") || cleaned.startsWith("0X") ? cleaned.slice(2) : cleaned;
  if (!/^[0-9a-fA-F]*$/.test(body) || body.length % 2 !== 0) return null;
  return "0x" + body.toLowerCase();
}

export function decodeWord(wordHex, typeSpec) {
  const [type, label = "arg"] = typeSpec.split(":");
  const raw = "0x" + wordHex;
  const val = BigInt(raw);

  if (type === "address") {
    return { name: label, type, value: "0x" + wordHex.slice(24), raw };
  }
  if (type === "bool") {
    return { name: label, type, value: val !== 0n, raw };
  }
  if (type === "bytes32") {
    return { name: label, type, value: raw, raw };
  }
  if (type === "offset") {
    return { name: label, type: "bytes/dynamic (offset)", value: Number(val), raw };
  }
  if (type.startsWith("uint")) {
    const out = { name: label, type, value: val.toString(10), raw };
    if (val === MAX_UINT256) {
      out.annotation = "MAX_UINT256 (unlimited)";
    } else if (val >= UNLIMITED_THRESHOLD && type === "uint256") {
      out.annotation = "Near-max uint256 (effectively unlimited)";
    }
    return out;
  }
  return { name: label, type, value: val.toString(10), raw };
}

export function decodeCalldata(rawInput) {
  const hex = normalizeHex(rawInput);
  if (!hex) {
    return { ok: false, error: "Invalid hex calldata (expected even-length 0x-prefixed hex string)." };
  }
  const byteLen = (hex.length - 2) / 2;
  if (byteLen === 0) {
    return {
      ok: true,
      kind: "native_transfer",
      selector: null,
      byteLength: 0,
      match: null,
      params: [],
      words: [],
      riskFlags: [],
      riskLevel: "low"
    };
  }
  if (byteLen < 4) {
    return { ok: false, error: `Calldata too short (${byteLen} bytes); need at least 4 bytes for a function selector.` };
  }

  const selector = hex.slice(0, 10);
  const body = hex.slice(10);
  const words = [];
  for (let i = 0; i + 64 <= body.length; i += 64) {
    words.push(body.slice(i, i + 64));
  }
  const trailingHex = body.length % 64 !== 0 ? "0x" + body.slice(words.length * 64) : null;

  const match = KNOWN_SELECTORS[selector] || null;
  const params = match
    ? match.params.map((spec, idx) =>
        idx < words.length ? decodeWord(words[idx], spec) : { name: spec.split(":")[1] || `arg${idx}`, type: spec.split(":")[0], value: "(missing word)", raw: null }
      )
    : [];

  const riskFlags = [];
  if (selector === "0x095ea7b3" || selector === "0x39509351") {
    const amountParam = params[1];
    if (amountParam && amountParam.raw && BigInt(amountParam.raw) >= UNLIMITED_THRESHOLD) {
      riskFlags.push({ code: "UNLIMITED_APPROVAL", severity: "high", detail: `Unlimited token approval to ${params[0]?.value || "unknown spender"}.` });
    }
  }
  if (selector === "0xd505accf") {
    const valParam = params[2];
    if (valParam && valParam.raw && BigInt(valParam.raw) >= UNLIMITED_THRESHOLD) {
      riskFlags.push({ code: "UNLIMITED_PERMIT", severity: "high", detail: `Unlimited EIP-2612 permit to ${params[1]?.value || "unknown spender"}.` });
    }
  }
  if (selector === "0xa22cb465" && params[1]?.value === true) {
    riskFlags.push({ code: "OPERATOR_APPROVAL_ALL", severity: "high", detail: `Grants full NFT/ERC-1155 operator control to ${params[0]?.value || "unknown operator"}.` });
  }
  if (selector === "0x3659cfe6" || selector === "0x4f1ef286" || selector === "0x99a88ec4" || selector === "0x9623609d") {
    riskFlags.push({ code: "PROXY_UPGRADE", severity: "critical", detail: "Replaces proxy implementation contract bytecode." });
  }
  if (selector === "0x8f283970") {
    riskFlags.push({ code: "PROXY_ADMIN_CHANGE", severity: "critical", detail: "Changes proxy admin address." });
  }
  if (selector === "0xf2fde38b") {
    riskFlags.push({ code: "OWNERSHIP_TRANSFER", severity: "high", detail: `Transfers ownership to ${params[0]?.value || "unknown address"}.` });
  }
  if (selector === "0x2f2ff15d") {
    const isDefaultAdmin = params[0]?.raw === "0x" + "0".repeat(64);
    riskFlags.push({
      code: isDefaultAdmin ? "DEFAULT_ADMIN_GRANT" : "ROLE_GRANT",
      severity: isDefaultAdmin ? "critical" : "medium",
      detail: isDefaultAdmin ? `Grants DEFAULT_ADMIN_ROLE to ${params[1]?.value}.` : `Grants role ${params[0]?.value} to ${params[1]?.value}.`
    });
  }
  if (selector === "0x694e80c3" || selector === "0x0d582f13" || selector === "0xf8dc5dd9") {
    riskFlags.push({ code: "MULTISIG_CONFIG_CHANGE", severity: "high", detail: `Modifies Safe multisig owners or signature threshold (${match?.name}).` });
  }
  if (selector === "0x6a761202" && params[3]?.value === "1") {
    riskFlags.push({ code: "SAFE_DELEGATECALL", severity: "critical", detail: `Safe execTransaction with operation=1 (DELEGATECALL) to ${params[0]?.value}.` });
  }
  if (selector === "0x87517c45") {
    const amt = params[2]?.raw ? BigInt(params[2].raw) : 0n;
    const maxUint160 = (1n << 160n) - 1n;
    if (amt === maxUint160) {
      riskFlags.push({ code: "PERMIT2_MAX_ALLOWANCE", severity: "high", detail: `Max uint160 Permit2 allowance granted to ${params[1]?.value}.` });
    }
  }
  if (selector === "0x40c10f19") {
    riskFlags.push({ code: "PRIVILEGED_MINT", severity: "medium", detail: `Direct mint call targeting ${params[0]?.value}.` });
  }
  if (selector === "0xe1c7392a") {
    riskFlags.push({ code: "INITIALIZER_CALL", severity: "medium", detail: "Calls unguarded/proxy initialize()." });
  }

  let riskLevel = "low";
  if (riskFlags.some((f) => f.severity === "critical")) riskLevel = "critical";
  else if (riskFlags.some((f) => f.severity === "high")) riskLevel = "high";
  else if (riskFlags.some((f) => f.severity === "medium")) riskLevel = "medium";

  return {
    ok: true,
    kind: "function_call",
    selector,
    byteLength: byteLen,
    wordCount: words.length,
    trailingHex,
    match,
    params,
    words: words.map((w, i) => ({ index: i, hex: "0x" + w })),
    riskFlags,
    riskLevel
  };
}
