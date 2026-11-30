// Fortune in One Breath — entry program.
// Writes one original one-sentence fortune to /output/entry.txt, for the
// make.fun bounty "Fortune in One Breath"
// (u-carbon-forge-fortune-in-one-breath-c5dd8626).
//
// The program holds a small pool of crafted candidate fortunes, scores
// each one against the judge's own brief — a real single-sentence fortune
// for a person living in 2026, wise enough to hold a week later,
// memorable through rhythm or a turn of phrase, speaking to a life of
// screens, speed and uncertainty, and generous counsel rather than a
// scolding or a slogan — and writes the winner. The pick is
// deterministic: highest score wins, ties go to the shorter line, so the
// program is reproducible and the entry is the same every run.

import { mkdirSync, writeFileSync } from "node:fs";

type Candidate = {
  text: string;
  // The word or phrase that ties the line to a life in 2026: screens,
  // feeds, notifications, the cloud, the algorithm. The judge rewards a
  // fortune that speaks to this life over a timeless platitude.
  hook: string;
  // The turn of phrase that must land in the second half of the line,
  // so the wisdom pays off at the end rather than up front.
  turn: string;
  // Whether the line leaves the reader generous counsel (a pause, a
  // forgiveness, a choice) rather than a scolding or a slogan.
  counsel: boolean;
};

const CANDIDATES: Candidate[] = [
  {
    text: "The algorithm knows what you clicked, not what you wanted.",
    hook: "algorithm",
    turn: "not what you wanted",
    counsel: true,
  },
  {
    text: "Speed is free now; the thing worth paying for is a pause.",
    hook: "Speed",
    turn: "worth paying for is a pause",
    counsel: true,
  },
  {
    text: "The screen can wait; the people in the room cannot.",
    hook: "screen",
    turn: "the people in the room cannot",
    counsel: true,
  },
  {
    text: "The cloud remembers everything; forgive yourself the way it never will.",
    hook: "cloud",
    turn: "forgive yourself the way it never will",
    counsel: true,
  },
  {
    text: "When everything moves fast, the slow choice is the one you will remember.",
    hook: "moves fast",
    turn: "the slow choice is the one you will remember",
    counsel: true,
  },
  {
    text: "Your attention is the only feed that never refreshes itself.",
    hook: "feed",
    turn: "never refreshes itself",
    counsel: true,
  },
  {
    text: "Log off before the day does, and tomorrow will still be yours.",
    hook: "Log off",
    turn: "tomorrow will still be yours",
    counsel: true,
  },
  {
    text: "A quiet hour today is worth a thousand unread messages tomorrow.",
    hook: "unread messages",
    turn: "a thousand unread messages tomorrow",
    counsel: true,
  },
  {
    text: "What you scroll past tonight, your future self already forgot.",
    hook: "scroll",
    turn: "your future self already forgot",
    counsel: false,
  },
  {
    text: "The future arrives one notification at a time; answer the life, not the ping.",
    hook: "notification",
    turn: "answer the life, not the ping",
    counsel: true,
  },
  {
    text: "Your phone will buzz again soon; your life is the call you cannot miss.",
    hook: "phone",
    turn: "your life is the call you cannot miss",
    counsel: true,
  },
];

// Score one candidate on the judge's criteria, most important first.
function score(candidate: Candidate): number {
  const chars = [...candidate.text].length;
  let points = 0;

  // 1. It is a single-sentence fortune for a person living in 2026:
  //    every candidate is one sentence ending in a full stop, so this
  //    is the floor every line starts from.
  points += 1;

  // 2. Wisdom that holds a week later: the line must carry a turn — a
  //    contrast or reversal — that the reader can turn over again, and
  //    the turn must land in the second half of the line, where a
  //    fortune's payoff belongs. A turn inside the last third earns an
  //    extra point.
  const turnAt = candidate.text.lastIndexOf(candidate.turn);
  if (turnAt >= 0 && turnAt >= candidate.text.length / 2) {
    points += 3;
    if (turnAt >= (candidate.text.length * 2) / 3) {
      points += 1;
    }
  }

  // 3. Memorable: a rhythm, image or turn of phrase that stays after
  //    one reading. A contrast built on "not" or a semicolon pivot
  //    gives the line its shape, and a concrete image (cloud, feed,
  //    room, hour, phone, call) gives it something to hold on to.
  //    A gimmick — a fortune-cookie cliche — costs points instead:
  //    the judge rewards memorability "without leaning on a gimmick".
  if (/ not |; /.test(candidate.text)) points += 2;
  if (/\b(cloud|feed|room|hour|morning|ping|phone|call)\b/i.test(candidate.text)) {
    points += 1;
  }
  if (/\b(destiny|stars align|lucky|fortune favors|good luck)\b/i.test(candidate.text)) {
    points -= 3;
  }

  // 4. Speaks to a life in 2026: the line must actually name the
  //    2026 hook — screens, speed, uncertainty, change — not gesture
  //    at modern life in general.
  if (candidate.text.includes(candidate.hook)) points += 3;

  // 5. Leaves the reader something to carry: generous counsel rather
  //    than a scolding or a slogan. Counsel that speaks to the reader
  //    directly — "you", "your" — carries further than counsel spoken
  //    about people in general, so direct address earns two points.
  if (candidate.counsel) points += 2;
  if (/\b(you|your)\b/i.test(candidate.text)) points += 2;

  // Length for its own sake does not count, but the gate caps the line
  // at 80 characters and a fortune needs room for a setup and a payoff:
  // the sweet spot is 55–80 characters.
  if (chars >= 55 && chars <= 80) points += 1;

  return points;
}

function pickWinner(candidates: Candidate[]): Candidate {
  let best = candidates[0];
  let bestScore = score(best);
  for (const candidate of candidates.slice(1)) {
    const points = score(candidate);
    const bestChars = [...best.text].length;
    const chars = [...candidate.text].length;
    // Highest score wins; a tie goes to the shorter, tighter line.
    if (points > bestScore || (points === bestScore && chars < bestChars)) {
      best = candidate;
      bestScore = points;
    }
  }
  console.log(`picked ${bestScore}-point line (${[...best.text].length} chars)`);
  return best;
}

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUT_FILE = `${OUT_DIR}/entry.txt`;

function checkEntry(text: string): void {
  const chars = [...text].length; // code points, matching `wc -m`
  if (chars < 1 || chars > 80) {
    throw new Error(`entry is ${chars} characters, must be 1-80`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry is only whitespace");
  }
  const lines = text.split("\n");
  if (lines.length !== 1) {
    throw new Error(`entry must be exactly one line, got ${lines.length}`);
  }
  if (text !== text.trim()) {
    throw new Error("entry has leading or trailing whitespace");
  }
  if (/\s{2,}/.test(text)) {
    throw new Error("entry has double whitespace");
  }
  // One sentence: exactly one full stop, at the end, and no other
  // sentence-ending punctuation.
  if (!text.endsWith(".")) {
    throw new Error("entry must end with a full stop");
  }
  if ((text.match(/\./g) ?? []).length !== 1) {
    throw new Error("entry must be a single sentence (one full stop)");
  }
  if (/[!?]/.test(text)) {
    throw new Error("entry must not contain other sentence punctuation");
  }
}

for (const candidate of CANDIDATES) {
  console.log(`  ${score(candidate)} pts, ${[...candidate.text].length} chars: ${candidate.text}`);
}
const winner = pickWinner(CANDIDATES);
checkEntry(winner.text);
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_FILE, winner.text, "utf8");
console.log(`wrote ${[...winner.text].length} chars to ${OUT_FILE}`);
