import type { Claim } from './schema.ts'

/**
 * "New requests will no longer be accepted": the one fact that makes every other line of a guide useless.
 * A model may file it under other routes, so code looks for it and puts it on top, in the provider's own words.
 */

const WHAT = String.raw`(?:requests?|applications?|apps?|registrations?|sign-?ups?|developers?|partners?)`
const NO_NEW = new RegExp([
  String.raw`\b(?:no longer|not|stop(?:s|ped)?)\s+(?:currently |now )?(?:be )?(?:accept|tak|grant|review|process|approv)\w*\s+(?:any )?(?:new|further)\s+(?:[\w-]+\s+){0,3}${WHAT}\b`,
  String.raw`\b(?:new|further)\s+(?:[\w-]+\s+){0,3}${WHAT}\b[^.;]{0,50}\b(?:no longer|not|cannot|can['’]t)\s+(?:currently |now )?(?:be )?(?:accepted|approved|granted|possible|available|reviewed|processed)\b`,
  String.raw`\b(?:applications?|registrations?|sign-?ups?|requests?)\b[^.;]{0,40}\b(?:are|is|have|has)\s+(?:now |currently |been )*(?:closed|paused|suspended)\b`,
].join('|'), 'i')
const ENDS = /\b(?:all|remaining|public|free|third-party)\s+(?:[\w-]+\s+){0,2}API access\b[^.;]{0,50}\b(?:ends?|ended|stops?|shuts? down|be (?:shut down|discontinued|removed|turned off))\b/i
/** An old way that is gone says nothing about the present one, and "not available until it is approved" is a rule, not a closed door. */
const OTHER = /\b(?:legacy|classic|deprecated|older|if|unless|before|without|automatically|immediately)\b|\buntil\b(?! (?:\w+ )?\d{4})/i

/** The provider's own words, on any of its sites. What a user wrote on its forum does not count. */
const own = (c: Claim) => c.check === null && c.sourceKind.startsWith('official') && c.speaker !== 'user' && !OTHER.test(c.statement)
export function closingFacts(claims: Claim[]): Claim[] {
  const shut = claims.filter(c => own(c) && NO_NEW.test(c.statement)), pages = new Set<string>()
  // The end of all access is worth a line only beside the news that nobody new gets in.
  return shut.length ? [...shut, ...claims.filter(c => own(c) && ENDS.test(c.statement))].filter(c => { const key = `${c.url}|${NO_NEW.test(c.statement)}`; return !pages.has(key) && !!pages.add(key) }).slice(0, 3) : []
}
/** "Reddit says" only when it is Reddit that says it. A post by somebody we cannot place is called what it is. */
export function closingWords(claims: Claim[], name: string): string {
  const shut = closingFacts(claims).filter(c => NO_NEW.test(c.statement)), site = shut.find(c => c.sourceKind === 'official_unconfirmed')
  if (shut.some(c => c.sourceKind === 'official' || c.sourceKind === 'official_blog' || c.speaker === 'staff')) return `${name} says it takes no new requests`
  return `${site ? `a page on ${new URL(site.url).hostname.replace(/^www\./, '')}` : `a post on ${name}'s forum`} says ${name} takes no new requests`
}
