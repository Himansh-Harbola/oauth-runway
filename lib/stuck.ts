import type { GuideView } from './view.ts'

/** "What does the screen say?" Runs in the browser: the pasted text never leaves the page. */

export type Help = { title: string; cause: string; fix: string; proof: string[]; general: boolean }

/** Errors every OAuth provider can give, by their standard names. */
const COMMON: [RegExp, string, string, string][] = [
  [/redirect[_ ]?ur[il]|callback url/i, 'The redirect address does not match', 'The address your app sent is not registered at the provider, character for character. A missing slash or http instead of https is enough.', 'Copy your redirect address again and register exactly that one. Then wait a minute and retry: some providers take a moment to apply it.'],
  [/invalid[_ ]?client|client[_ ]?id/i, 'The provider does not know this client', 'The client ID or secret is wrong, belongs to another environment, or the app was deleted.', 'Copy the client ID again. If the ID is right, create a new secret and replace the old one everywhere.'],
  [/admin(istrator)?[^.]{0,40}(approv|consent|permission)|(?:approv\w*|permission|consent)[^.]{0,40}\badmin|consent[_ ]required|aadsts(65001|90094|900941)/i, 'An administrator has to approve', 'This customer does not let its people approve new apps themselves.', 'Send their administrator the approval link, with one sentence on what your app does and which permissions it asks for.'],
  [/access[_ ]?denied|error 403|not completed.*verification/i, 'The person was refused', 'They pressed cancel, or the provider only lets listed testers in before a review.', 'If it happens to you too, add your own account as a tester and try again.'],
  [/invalid[_ ]?scope|scope[^.]{0,40}(not|invalid|unauthori)/i, 'A permission is not allowed', 'Your app asked for a permission that is misspelt, not switched on for it, or not approved yet.', 'Compare the permissions in your request with those on the app\'s settings page. Take out the ones you do not need yet.'],
  [/invalid[_ ]?grant|code[^.]{0,30}(expired|already)/i, 'The code or token is no longer good', 'A sign-in code works once and for a short time. A stored token stops working when the person removes your app or their password changes.', 'Start the connection again from the beginning. If it keeps happening, ask the person to reconnect.'],
  [/unauthori[sz]ed[_ ]client/i, 'This app may not sign people in this way', 'The type of app you created does not allow this kind of sign-in, or it is not approved yet.', 'Check that the app is a web app with the authorization code flow switched on.'],
  [/too many requests|rate limit|\b429\b/i, 'Too many requests', 'The provider is slowing your app down.', 'Wait, then retry less often. Limits before a review are often much lower than after it.'],
]

const codes = (text: string) => new Set((text.toLowerCase().match(/[a-z]+(?:_[a-z]+)+|aadsts\d+|\b[45]\d\d\b/g) ?? []))
const words = (text: string) => new Set((text.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter(w => !/^(error|please|there|their|which|would|could|about|this|that|with|your|customer|account)$/.test(w)))

export function explain(text: string, blockers: GuideView['blockers']): Help[] {
  const typed = text.trim()
  if (typed.length < 4) return []
  const seen = codes(typed), said = words(typed)
  const own = blockers.map(b => {
    const exact = b.errorText ? [...codes(b.errorText)].filter(c => seen.has(c)).length * 5 + (typed.toLowerCase().includes(b.errorText.toLowerCase()) || b.errorText.toLowerCase().includes(typed.toLowerCase()) ? 10 : 0) : 0
    const near = [...words(`${b.symptom} ${b.errorText ?? ''} ${b.cause}`)].filter(w => said.has(w)).length
    return { b, score: exact + [...codes(b.symptom)].filter(c => seen.has(c)).length * 5 + (near >= 2 ? near : 0) }
  }).filter(x => x.score > 1).sort((x, y) => y.score - x.score).slice(0, 2).map(({ b }) => ({ title: b.symptom, cause: b.cause, fix: b.fix, proof: b.proof, general: false }))
  const common = COMMON.filter(([pattern]) => pattern.test(typed)).slice(0, 2).map(([, title, cause, fix]) => ({ title, cause, fix, proof: [], general: true }))
  return [...own, ...common]
}
