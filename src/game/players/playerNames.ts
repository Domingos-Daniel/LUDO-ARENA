const BOT_ARENA_ROOT_NAMES = [
  'Kael',
  'Lyra',
  'Orion',
  'Zara',
  'Dante',
  'Nyx',
  'Vex',
  'Sora',
  'Kira',
  'Milo',
  'Yuki',
  'Freya',
  'Talia',
  'Drako',
  'Cassian',
  'Maya',
  'Luna',
  'Thor',
] as const;

const SECONDARY_HUMAN_NAMES = [
  'Sofia',
  'Lucas',
  'Helena',
  'Mateus',
  'Clara',
  'Rafael',
  'Laura',
  'Gabriel',
  'Beatriz',
  'Thiago',
  'Camila',
  'Bruno',
  'Lara',
  'Daniel',
  'Maya',
  'Leo',
] as const;

function shuffleCopy<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function containsBotWord(name: string): boolean {
  return /\bbot\b/i.test(name.trim());
}

export function stripBotWord(name: string): string {
  return name
    .replace(/\bbot\b[\s:_-]*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function pickRandomBotNames(
  count: number,
  excludedNames: Iterable<string> = [],
  rng: () => number = Math.random
): string[] {
  const used = new Set(Array.from(excludedNames, (n) => n.trim().toLowerCase()));
  const shuffled = shuffleCopy(BOT_ARENA_ROOT_NAMES, rng);
  const picked: string[] = [];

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

export function pickRandomHumanName(
  excludedNames: Iterable<string> = [],
  rng: () => number = Math.random
): string {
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
  return 'Convidado';
}

export interface SeatNameCandidate {
  type: 'HUMAN' | 'BOT_EASY' | 'BOT_NORMAL' | 'BOT_HARD';
  name: string;
  customName?: boolean;
}

/**
 * Ensures consistent, jargon-free seat names:
 * - First HUMAN seat defaults to primaryHumanName unless explicitly customized.
 * - Additional HUMAN seats never include the word "Bot" and get clean distinct names.
 * - BOT seats get randomized unique bot names.
 */
export function resolveSeatNames<T extends SeatNameCandidate>(
  seats: T[],
  primaryHumanName: string,
  rng: () => number = Math.random
): void {
  const cleanPrimary = containsBotWord(primaryHumanName)
    ? stripBotWord(primaryHumanName) || 'Jogador 1'
    : primaryHumanName.trim() || 'Jogador 1';

  const used = new Set<string>();
  let primaryAssigned = false;

  // First pass: preserve custom-edited valid names so they stay reserved
  for (const seat of seats) {
    if (seat.type === 'HUMAN') {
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

  // Second pass: fill secondary humans and non-custom bots without duplicates
  let firstHumanSeen = false;
  for (const seat of seats) {
    if (seat.type === 'HUMAN') {
      if (!firstHumanSeen) {
        firstHumanSeen = true;
        continue;
      }
      const trimmed = seat.name.trim();
      const needsHumanReplacement =
        !seat.customName ||
        !trimmed ||
        containsBotWord(trimmed) ||
        trimmed.toLowerCase() === cleanPrimary.toLowerCase();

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
