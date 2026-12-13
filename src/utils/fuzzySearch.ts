/**
 * Pure offline Arabic + English text normalization and fuzzy matching utilities
 * (Levenshtein distance + padded character trigram Sørensen-Dice similarity).
 * Zero external dependencies — deterministic and safe for browser & Node.
 */

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const ARABIC_INDIC_DIGITS = /[٠-٩]/g;

/**
 * Normalizes Arabic and English strings for typo-tolerant and dialect-aware matching:
 * - Converts Arabic-Indic digits (٠-٩) to ASCII digits (0-9)
 * - Strips Arabic diacritics/tashkeel and tatweel
 * - Unifies Alif forms (أ / إ / آ / ٱ -> ا), Ta Marbuta (ة -> ه), Alif Maqsura (ى -> ي),
 *   and Hamza carriers (ؤ -> و, ئ -> ي)
 * - Lowercases Latin letters and collapses punctuation/whitespace
 */
export function normalizeText(input: string): string {
  return input
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.+\-/\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips all non-alphanumeric characters after normalization for code comparison
 * (e.g., "msku 9043215" or "MSKU-9043215" -> "MSKU9043215").
 */
export function normalizeCode(input: string): string {
  return normalizeText(input)
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase();
}

/**
 * Tokenizes normalized text into meaningful words.
 */
export function tokenizeNormalized(input: string): string[] {
  const norm = normalizeText(input);
  if (!norm) return [];
  return norm.split(/\s+/).filter(Boolean);
}

/**
 * Exact Levenshtein edit distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const m = a.length;
  const n = b.length;
  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1, // deletion
        curr[j - 1] + 1, // insertion
        prev[j - 1] + cost // substitution
      );
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

/**
 * Normalized Levenshtein similarity in [0, 1].
 */
export function levenshteinSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return Math.max(0, 1 - levenshteinDistance(a, b) / maxLen);
}

/**
 * Character trigram Sørensen-Dice similarity in [0, 1].
 * Resilient against transpositions, missing letters, and dialect spelling differences.
 */
export function trigramSimilarity(rawA: string, rawB: string): number {
  const a = normalizeText(rawA);
  const b = normalizeText(rawB);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const buildTrigrams = (str: string): Map<string, number> => {
    const padded = `  ${str} `;
    const counts = new Map<string, number>();
    for (let i = 0; i <= padded.length - 3; i++) {
      const gram = padded.slice(i, i + 3);
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
    }
    return counts;
  };

  const mapA = buildTrigrams(a);
  const mapB = buildTrigrams(b);

  let intersection = 0;
  let totalA = 0;
  let totalB = 0;

  for (const [gram, countA] of mapA.entries()) {
    totalA += countA;
    const countB = mapB.get(gram);
    if (countB) {
      intersection += Math.min(countA, countB);
    }
  }
  for (const countB of mapB.values()) {
    totalB += countB;
  }

  if (totalA + totalB === 0) return 0;
  return (2 * intersection) / (totalA + totalB);
}

/**
 * Computes a calibrated hybrid fuzzy similarity score in [0, 1] between a query phrase
 * and a candidate string using:
 * 1. Exact/substring containment on normalized text
 * 2. Best token-level Levenshtein similarity (for typos like "maerskk" or "بضايع")
 * 3. Character trigram similarity
 */
export function computeFuzzyScore(rawQuery: string, rawCandidate: string): number {
  const q = normalizeText(rawQuery);
  const c = normalizeText(rawCandidate);
  if (!q || !c) return 0;
  if (q === c) return 1;

  // Substring containment
  if (c.includes(q) && q.length >= 3) {
    const ratio = q.length / c.length;
    return Math.min(0.98, 0.84 + ratio * 0.14);
  }
  if (q.includes(c) && c.length >= 3) {
    return 0.92;
  }

  const qTokens = tokenizeNormalized(q).filter((t) => t.length >= 2);
  const cTokens = tokenizeNormalized(c).filter((t) => t.length >= 2);

  let bestTokenMatch = 0;
  let matchedQueryWeight = 0;
  let totalQueryWeight = 0;

  for (const qt of qTokens) {
    const weight = Math.min(qt.length, 8);
    totalQueryWeight += weight;
    let bestForQt = 0;
    for (const ct of cTokens) {
      if (ct === qt) {
        bestForQt = 1;
        break;
      }
      if (qt.length >= 3 && (ct.includes(qt) || qt.includes(ct))) {
        bestForQt = Math.max(bestForQt, 0.88);
      } else if (Math.abs(qt.length - ct.length) <= 3) {
        const sim = levenshteinSimilarity(qt, ct);
        if (sim > bestForQt) bestForQt = sim;
      }
    }
    if (bestForQt > bestTokenMatch) bestTokenMatch = bestForQt;
    if (bestForQt >= 0.68) {
      matchedQueryWeight += weight * bestForQt;
    }
  }

  const tokenCoverage =
    totalQueryWeight > 0 ? matchedQueryWeight / totalQueryWeight : 0;
  const tri = trigramSimilarity(q, c);
  const wholeLev = levenshteinSimilarity(q, c);

  // Blend token match, coverage, trigram, and whole-string Levenshtein
  return Math.min(
    0.96,
    Math.max(
      tri * 0.72 + wholeLev * 0.28,
      tokenCoverage * 0.65 + bestTokenMatch * 0.25 + tri * 0.1,
      bestTokenMatch >= 0.8 ? bestTokenMatch * 0.88 : 0
    )
  );
}

/**
 * Checks whether any token in `queryTokens` fuzzy-matches any keyword in `keywords`
 * within a configurable Levenshtein tolerance (default: 1 edit for len 4-6, 2 edits for len >= 7).
 */
export function hasFuzzyKeyword(
  normalizedQuery: string,
  queryTokens: string[],
  keywords: string[]
): boolean {
  for (const rawKw of keywords) {
    const kw = normalizeText(rawKw);
    if (!kw) continue;
    if (normalizedQuery.includes(kw)) return true;

    if (!kw.includes(' ') && kw.length >= 4) {
      const maxEdits = kw.length >= 7 ? 2 : 1;
      for (const tok of queryTokens) {
        if (tok.length < 3) continue;
        // Strip common Arabic definite article "ال" for fuzzy root check
        const cleanTok =
          tok.startsWith('ال') && tok.length >= 5 ? tok.slice(2) : tok;
        const cleanKw =
          kw.startsWith('ال') && kw.length >= 5 ? kw.slice(2) : kw;

        if (cleanTok === cleanKw) return true;
        if (
          Math.abs(cleanTok.length - cleanKw.length) <= maxEdits &&
          levenshteinDistance(cleanTok, cleanKw) <= maxEdits
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

export interface RankedFuzzyMatch<T> {
  item: T;
  score: number;
  matchedText: string;
}

/**
 * Finds and ranks best fuzzy matches across a collection using one or more searchable fields.
 */
export function findBestFuzzyMatches<T>(
  query: string,
  items: T[],
  getSearchTexts: (item: T) => string[],
  minScore = 0.45,
  limit = 4
): RankedFuzzyMatch<T>[] {
  const scored: RankedFuzzyMatch<T>[] = [];
  for (const item of items) {
    const texts = getSearchTexts(item);
    let bestScore = 0;
    let bestText = '';
    for (const txt of texts) {
      const s = computeFuzzyScore(query, txt);
      if (s > bestScore) {
        bestScore = s;
        bestText = txt;
      }
    }
    if (bestScore >= minScore) {
      scored.push({ item, score: bestScore, matchedText: bestText });
    }
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
