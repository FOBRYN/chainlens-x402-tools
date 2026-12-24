import { normalizeHex } from "./decoder.js";

const EIP1967_SLOTS = [
  { name: "EIP-1967 Implementation", slot: "360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc" },
  { name: "EIP-1967 Admin", slot: "b53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103" },
  { name: "EIP-1967 Beacon", slot: "a3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50" }
];

const PRIVILEGE_SELECTORS = [
  { selector: "3659cfe6", label: "upgradeTo(address)", weight: 18 },
  { selector: "4f1ef286", label: "upgradeToAndCall(address,bytes)", weight: 18 },
  { selector: "f2fde38b", label: "transferOwnership(address)", weight: 10 },
  { selector: "2f2ff15d", label: "grantRole(bytes32,address)", weight: 8 },
  { selector: "40c10f19", label: "mint(address,uint256)", weight: 12 },
  { selector: "8456cb59", label: "pause()", weight: 6 },
  { selector: "8f283970", label: "changeAdmin(address)", weight: 15 }
];

export function inspectBytecode(rawInput) {
  const hex = normalizeHex(rawInput);
  if (!hex) {
    return { ok: false, error: "Invalid hex bytecode." };
  }
  const body = hex.slice(2);
  const byteLength = body.length / 2;
  if (byteLength === 0) {
    return {
      ok: true,
      isContract: false,
      byteLength: 0,
      riskScore: 0,
      riskLevel: "none",
      summary: "Empty bytecode (EOA or self-destructed / undeployed address).",
      proxy: { isMinimalProxy: false, implementation: null, eip1967Slots: [] },
      opcodes: { selfdestruct: 0, delegatecall: 0, callcode: 0, create: 0, create2: 0, sstore: 0, sload: 0, extcodecopy: 0, staticcall: 0 },
      privilegeSelectors: [],
      hasSolidityMetadata: false,
      findings: []
    };
  }

  const minimalProxyMatch = /^363d3d373d3d3d363d73([0-9a-f]{40})5af43d82803e903d91602b57fd5bf3$/.exec(body);
  const isMinimalProxy = Boolean(minimalProxyMatch);
  const implementation = minimalProxyMatch ? "0x" + minimalProxyMatch[1] : null;

  const opcodes = {
    selfdestruct: 0,
    delegatecall: 0,
    callcode: 0,
    create: 0,
    create2: 0,
    sstore: 0,
    sload: 0,
    extcodecopy: 0,
    staticcall: 0
  };

  // Walk instructions while skipping PUSH1..PUSH32 immediate bytes.
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = parseInt(body.slice(i * 2, i * 2 + 2), 16);
  }
  let ip = 0;
  while (ip < bytes.length) {
    const op = bytes[ip];
    if (op >= 0x60 && op <= 0x7f) {
      ip += 1 + (op - 0x5f);
      continue;
    }
    if (op === 0xff) opcodes.selfdestruct++;
    else if (op === 0xf4) opcodes.delegatecall++;
    else if (op === 0xf2) opcodes.callcode++;
    else if (op === 0xf0) opcodes.create++;
    else if (op === 0xf5) opcodes.create2++;
    else if (op === 0x55) opcodes.sstore++;
    else if (op === 0x54) opcodes.sload++;
    else if (op === 0x3c) opcodes.extcodecopy++;
    else if (op === 0xfa) opcodes.staticcall++;
    ip++;
  }

  const eip1967Slots = EIP1967_SLOTS.filter((entry) => body.includes(entry.slot)).map((entry) => entry.name);
  const privilegeSelectors = PRIVILEGE_SELECTORS.filter((entry) => body.includes("63" + entry.selector));
  const hasSolidityMetadata = /a264697066735822[0-9a-f]{68}64736f6c6343[0-9a-f]{6}0033$/.test(body);

  let riskScore = 0;
  const findings = [];

  if (opcodes.selfdestruct > 0) {
    riskScore += 35;
    findings.push({ severity: "critical", code: "SELFDESTRUCT_OPCODE", detail: `Found ${opcodes.selfdestruct} SELFDESTRUCT (0xff) instruction(s).` });
  }
  if (opcodes.callcode > 0) {
    riskScore += 30;
    findings.push({ severity: "high", code: "CALLCODE_OPCODE", detail: `Found ${opcodes.callcode} deprecated CALLCODE (0xf2) instruction(s).` });
  }
  if (isMinimalProxy) {
    riskScore += 15;
    findings.push({ severity: "medium", code: "EIP1167_MINIMAL_PROXY", detail: `Minimal proxy forwarding all calls to ${implementation}. Audit implementation too.` });
  } else if (opcodes.delegatecall > 0) {
    riskScore += 20;
    findings.push({ severity: "medium", code: "DELEGATECALL_OPCODE", detail: `Found ${opcodes.delegatecall} DELEGATECALL (0xf4) instruction(s).` });
  }
  if (eip1967Slots.length > 0) {
    riskScore += 18;
    findings.push({ severity: "medium", code: "EIP1967_PROXY_SLOTS", detail: `References ${eip1967Slots.join(", ")}.` });
  }
  if (opcodes.create2 > 0) {
    riskScore += 10;
    findings.push({ severity: "low", code: "CREATE2_OPCODE", detail: `Found ${opcodes.create2} CREATE2 (0xf5) instruction(s).` });
  }
  for (const hit of privilegeSelectors) {
    riskScore += hit.weight;
    findings.push({ severity: hit.weight >= 15 ? "medium" : "low", code: "PRIVILEGE_SELECTOR", detail: `Dispatch table likely contains ${hit.label}.` });
  }

  riskScore = Math.min(100, riskScore);
  let riskLevel = "low";
  if (riskScore >= 65) riskLevel = "critical";
  else if (riskScore >= 40) riskLevel = "high";
  else if (riskScore >= 20) riskLevel = "medium";

  return {
    ok: true,
    isContract: true,
    byteLength,
    riskScore,
    riskLevel,
    proxy: { isMinimalProxy, implementation, eip1967Slots },
    opcodes,
    privilegeSelectors: privilegeSelectors.map((s) => s.label),
    hasSolidityMetadata,
    findings
  };
}
