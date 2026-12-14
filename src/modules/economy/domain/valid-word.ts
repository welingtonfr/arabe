export function collapseRepeats(word: string): string {
  return word.replace(/(.)\1+/gu, "$1");
}

export interface ValidWordRules {
  minLengthExclusive: number;
}
export const defaultWordRules: ValidWordRules = { minLengthExclusive: 3 };

const CUSTOM_EMOJI = /<a?:\w+:\d+>/g;
const MENTION = /<[@#&!]+\d+>/g;
const URL = /https?:\/\/\S+/g;
const NON_LETTER = /[^\p{L}\s]/gu;

export function extractValidWords(text: string, rules: ValidWordRules = defaultWordRules): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(CUSTOM_EMOJI, " ")
    .replace(MENTION, " ")
    .replace(URL, " ")
    .replace(NON_LETTER, " ");
  const valid = new Set<string>();
  for (const raw of cleaned.split(/\s+/)) {
    if (!raw) continue;
    const w = collapseRepeats(raw);
    if (w.length > rules.minLengthExclusive) valid.add(w);
  }
  return [...valid];
}
