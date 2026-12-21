import { e as normalizeGuardianId, c as getGuardianConfig } from "./index-CdmhU4g6.js";
function hexToNumber(hex) {
  const clean = hex.replace("#", "").trim();
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 1920728;
}
function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}
function hexToRgb(hex) {
  const n = hexToNumber(hex);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function rgbToHex(r, g, b) {
  const toHex = (v) => clampByte(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
function mixHex(a, b, ratio) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const t = Math.max(0, Math.min(1, ratio));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
const GUARDIAN_HOME_VARIANTS = {
  "chrono-scarab": {
    primary: "#b8831f",
    secondary: "#2563eb",
    glow: "#fde047"
  },
  "void-leviathan": {
    primary: "#0d9488",
    secondary: "#0284c7",
    glow: "#7dd3fc"
  },
  "solar-phoenix": {
    primary: "#c2410c",
    secondary: "#d97706",
    glow: "#fb923c"
  },
  "shadow-oni": {
    primary: "#7c3aed",
    secondary: "#16a34a",
    glow: "#e9d5ff"
  },
  "astral-golem": {
    primary: "#9333ea",
    secondary: "#64748b",
    glow: "#f3e8ff"
  },
  "venomous-wyrm": {
    primary: "#4d7c0f",
    secondary: "#15803d",
    glow: "#a3e635"
  }
};
function getGuardianHomePalette(styleOrGuardian) {
  const gid = normalizeGuardianId(styleOrGuardian);
  const variant = GUARDIAN_HOME_VARIANTS[gid];
  const cfg = getGuardianConfig(gid);
  const primary = (variant == null ? void 0 : variant.primary) || cfg.corPrimaria;
  const accent = (variant == null ? void 0 : variant.glow) || cfg.corVfx || cfg.corPrimaria;
  const deep = mixHex(primary, "#070b14", 0.62);
  const inner = mixHex(primary, accent, 0.24);
  const light = mixHex(accent, "#fff7e6", 0.45);
  const triangle = mixHex(primary, "#090d18", 0.36);
  const triangleLight = mixHex(primary, accent, 0.16);
  const border = mixHex(primary, accent, 0.48);
  return {
    guardianId: gid,
    primary,
    accent,
    deep,
    light,
    primaryHex: hexToNumber(primary),
    innerHex: hexToNumber(inner),
    accentHex: hexToNumber(accent),
    lightHex: hexToNumber(light),
    darkHex: hexToNumber(deep),
    triangleHex: hexToNumber(triangle),
    triangleLightHex: hexToNumber(triangleLight),
    borderHex: hexToNumber(border)
  };
}
const BOT_ARENA_ROOT_NAMES = [
  "Kael",
  "Lyra",
  "Orion",
  "Zara",
  "Dante",
  "Nyx",
  "Vex",
  "Sora",
  "Kira",
  "Milo",
  "Yuki",
  "Freya",
  "Talia",
  "Drako",
  "Cassian",
  "Maya",
  "Luna",
  "Thor"
];
const SECONDARY_HUMAN_NAMES = [
  "Sofia",
  "Lucas",
  "Helena",
  "Mateus",
  "Clara",
  "Rafael",
  "Laura",
  "Gabriel",
  "Beatriz",
  "Thiago",
  "Camila",
  "Bruno",
  "Lara",
  "Daniel",
  "Maya",
  "Leo"
];
function shuffleCopy(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function containsBotWord(name) {
  return /\bbot\b/i.test(name.trim());
}
function stripBotWord(name) {
  return name.replace(/\bbot\b[\s:_-]*/gi, " ").replace(/\s+/g, " ").trim();
}
function pickRandomBotNames(count, excludedNames = [], rng = Math.random) {
  const used = new Set(Array.from(excludedNames, (n) => n.trim().toLowerCase()));
  const shuffled = shuffleCopy(BOT_ARENA_ROOT_NAMES, rng);
  const picked = [];
  for (const root of shuffled) {
    if (picked.length >= count) break;
    const candidate = `Bot ${root}`;
    if (!used.has(candidate.toLowerCase()) && !used.has(root.toLowerCase())) {
      used.add(candidate.toLowerCase());
      picked.push(candidate);
    }
  }
  let extra = 2;
  while (picked.length < count) {
    const fallback = `Bot ${BOT_ARENA_ROOT_NAMES[picked.length % BOT_ARENA_ROOT_NAMES.length]} ${extra++}`;
    if (!used.has(fallback.toLowerCase())) {
      used.add(fallback.toLowerCase());
      picked.push(fallback);
    }
  }
  return picked;
}
function pickRandomHumanName(excludedNames = [], rng = Math.random) {
  const used = new Set(Array.from(excludedNames, (n) => n.trim().toLowerCase()));
  const shuffled = shuffleCopy(SECONDARY_HUMAN_NAMES, rng);
  for (const name of shuffled) {
    if (!used.has(name.toLowerCase()) && !containsBotWord(name)) {
      return name;
    }
  }
  let index = 2;
  while (index < 99) {
    const candidate = `Convidado ${index++}`;
    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return "Convidado";
}
function resolveSeatNames(seats, primaryHumanName, rng = Math.random) {
  const cleanPrimary = containsBotWord(primaryHumanName) ? stripBotWord(primaryHumanName) || "Jogador 1" : primaryHumanName.trim() || "Jogador 1";
  const used = /* @__PURE__ */ new Set();
  let primaryAssigned = false;
  for (const seat of seats) {
    if (seat.type === "HUMAN") {
      if (containsBotWord(seat.name)) {
        const cleaned = stripBotWord(seat.name);
        seat.name = cleaned;
        if (!cleaned) seat.customName = false;
      }
      if (!primaryAssigned) {
        primaryAssigned = true;
        if (!seat.customName || !seat.name.trim()) {
          seat.name = cleanPrimary;
        }
        used.add(seat.name.trim().toLowerCase());
      } else if (seat.customName && seat.name.trim() && !containsBotWord(seat.name)) {
        used.add(seat.name.trim().toLowerCase());
      }
    } else if (seat.customName && seat.name.trim()) {
      used.add(seat.name.trim().toLowerCase());
    }
  }
  let firstHumanSeen = false;
  for (const seat of seats) {
    if (seat.type === "HUMAN") {
      if (!firstHumanSeen) {
        firstHumanSeen = true;
        continue;
      }
      const trimmed = seat.name.trim();
      const needsHumanReplacement = !seat.customName || !trimmed || containsBotWord(trimmed) || trimmed.toLowerCase() === cleanPrimary.toLowerCase();
      if (needsHumanReplacement) {
        const picked = pickRandomHumanName(used, rng);
        seat.name = picked;
        used.add(picked.toLowerCase());
      } else {
        used.add(trimmed.toLowerCase());
      }
    } else if (!seat.customName || !seat.name.trim() || !containsBotWord(seat.name)) {
      const [botName] = pickRandomBotNames(1, used, rng);
      seat.name = botName;
      used.add(botName.toLowerCase());
    } else {
      used.add(seat.name.trim().toLowerCase());
    }
  }
}
export {
  containsBotWord as c,
  getGuardianHomePalette as g,
  pickRandomBotNames as p,
  resolveSeatNames as r,
  stripBotWord as s
};
