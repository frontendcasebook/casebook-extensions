import { prepare, lookup } from './errors.js';
import atlas from './atlas.js';
import { HINTS, FALLBACK } from './hints.js';

const caseUrl = (slug) => `https://frontendcasebook.com/${slug}/`;
const named = (x) => ({ ...x, url: caseUrl(x.slug), title: HINTS[x.slug]?.title });
const data = prepare({ groups: atlas.errors.map(named), signatures: atlas.signatures.map(named) });

const HOW = {
  message: (r) => `${r.browser} prints this message.`,
  signature: (r) => `Matched only on the words "${r.template}", so check the case fits.`,
  partial: (r) => `Your text is part of a message ${r.browser} prints.`,
};

export function coach(text) {
  const r = lookup(text, data).results[0];
  if (!r) return { ...FALLBACK, slug: null, how: 'No case explains this message yet.', also: [] };
  const seen = new Set([r.browser]);
  const also = atlas.errors.filter((g) => g.slug === r.slug).flatMap((g) => g.messages)
    .filter((m) => !seen.has(m.browser) && seen.add(m.browser))
    .map(({ browser, text }) => ({ browser, text: text.replaceAll('{}', '…') }));
  return { slug: r.slug, url: r.url, title: r.title, tier: r.tier, browser: r.browser, how: HOW[r.tier](r), ...HINTS[r.slug], also };
}

export function summary(error, answers, hint) {
  return [
    `Error: ${error}`,
    `Steps to repeat it: ${answers.repeat}`,
    `Where it happens: ${answers.where}`,
    `My guess: ${answers.guess}`,
    `What I tried: ${answers.test}`,
    `Background: ${hint.url}`,
  ].join('\n');
}
