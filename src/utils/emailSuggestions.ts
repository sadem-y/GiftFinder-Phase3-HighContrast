// src/utils/emailSuggestions.ts
// Detects likely typos in the email domain (e.g. "sara@gmial.con") and
// returns a corrected address, or null if nothing looks wrong.

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const POPULAR_DOMAINS = [
  'gmail.com',
  'hotmail.com',
  'outlook.com',
  'yahoo.com',
  'icloud.com',
  'live.com',
  'msn.com',
  'outlook.sa',
  'hotmail.sa',
];

// Real providers that sit close to a popular domain — never "correct" these
// (e.g. "mail.com" is one edit away from "gmail.com").
const OTHER_VALID_DOMAINS = [
  'mail.com',
  'gmx.com',
  'aol.com',
  'ymail.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'outlook.fr',
  'hotmail.fr',
  'hotmail.co.uk',
  'yahoo.co.uk',
];

// Exact, very common misspellings → correct domain.
const KNOWN_DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.om': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'icloud.co': 'icloud.com',
  'iclod.com': 'icloud.com',
  'icoud.com': 'icloud.com',
};

// Top-level-domain typos → correct TLD (only applied to popular providers).
const TLD_TYPOS: Record<string, string> = {
  con: 'com',
  cmo: 'com',
  ocm: 'com',
  vom: 'com',
  xom: 'com',
  comm: 'com',
  cpm: 'com',
};

/** Classic Levenshtein edit distance. */
export function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table: number[][] = [];
  for (let i = 0; i < rows; i += 1) {
    table.push(new Array<number>(cols).fill(0));
    table[i][0] = i;
  }
  for (let j = 0; j < cols; j += 1) {
    table[0][j] = j;
  }
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      table[i][j] = Math.min(
        table[i - 1][j] + 1, // deletion
        table[i][j - 1] + 1, // insertion
        table[i - 1][j - 1] + cost, // substitution
      );
    }
  }
  return table[rows - 1][cols - 1];
}

/**
 * Returns a suggested corrected email, or null when the domain looks fine
 * (or the input isn't an email at all yet).
 */
export function suggestEmailCorrection(rawEmail: string): string | null {
  const email = rawEmail.trim().toLowerCase();
  const atIndex = email.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === email.length - 1) {
    return null;
  }

  const localPart = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  if (POPULAR_DOMAINS.includes(domain) || OTHER_VALID_DOMAINS.includes(domain)) {
    return null;
  }

  // Fix an obvious TLD typo first (".con" → ".com") so that double typos
  // like "gmial.con" can still be matched below.
  let fixedDomain = domain;
  const lastDot = domain.lastIndexOf('.');
  if (lastDot > 0) {
    const fixedTld = TLD_TYPOS[domain.slice(lastDot + 1)];
    if (fixedTld) {
      fixedDomain = `${domain.slice(0, lastDot)}.${fixedTld}`;
    }
  }

  const corrected = correctDomain(fixedDomain);
  if (corrected && corrected !== domain) {
    return `${localPart}@${corrected}`;
  }
  return null;
}

/** Returns a popular domain this one most likely meant, or null. */
function correctDomain(domain: string): string | null {
  // 1) Already a popular domain (e.g. only the TLD needed fixing).
  if (POPULAR_DOMAINS.includes(domain)) {
    return domain;
  }

  // 2) Known misspelling.
  const known = KNOWN_DOMAIN_TYPOS[domain];
  if (known) {
    return known;
  }

  // 3) Missing dot, e.g. "gmailcom".
  const missingDotMatch = POPULAR_DOMAINS.find((candidate) => candidate.replace('.', '') === domain);
  if (missingDotMatch) {
    return missingDotMatch;
  }

  // 4) Close to a popular domain (1–2 edits away).
  let bestDomain: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const candidate of POPULAR_DOMAINS) {
    const distance = editDistance(domain, candidate);
    if (distance > 0 && distance <= 2 && distance < bestDistance) {
      bestDomain = candidate;
      bestDistance = distance;
    }
  }
  return bestDomain;
}
