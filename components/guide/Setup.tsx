'use client'
import { useState, type FormEvent } from 'react'
import type { GuideView } from '@/lib/view.ts'
import { Icon } from '../ui/Icon.tsx'
import { CopyButton } from './Copy.tsx'

type Reply = { state?: 'known' | 'unknown_client' | 'wrong_redirect' | 'after_sign_in'; note: string; link?: string | null }
const HEADS = { known: 'The provider recognises this app', unknown_client: 'The provider does not know this client ID', wrong_redirect: 'The redirect address is not registered', after_sign_in: 'Open the link to check the rest' }

/** Builds the exact sign-in link and asks the provider's own sign-in page about it. Only values that end up in an address bar anyway. */
export function Setup({ view }: { view: GuideView }) {
  const [reply, setReply] = useState<Reply | null>(null), [busy, setBusy] = useState(false)
  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setReply(null)
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    try {
      const response = await fetch('/api/check-setup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ guideId: view.id, ...form }) }), body = await response.json() as Reply
      setReply(response.ok || response.status === 400 ? body : { note: response.status === 429 ? 'That is ten checks this hour, which is the limit here. Try again later.' : 'The check did not work. Try again in a minute.' })
    } catch { setReply({ note: 'We could not reach our own server. Check your connection and try again.' }) }
    setBusy(false)
  }
  if (!view.setup.authorizeUrl) return null
  return (
    <section className="g-setup card no-print" aria-labelledby="setup">
      <div>
        <h2 id="setup">Check my setup</h2>
        <p>Built the app? Get the exact sign-in link. Some providers also tell us, before anyone signs in, that the ID or the address is wrong. This uses only values that show up in the address bar anyway. Never paste a client secret here.</p>
      </div>
      <form onSubmit={check}>
        <label>Client ID<input className="field" name="clientId" required autoComplete="off" spellCheck={false} /></label>
        <label>Permissions (scopes), separated by spaces<input className="field" name="scopes" autoComplete="off" spellCheck={false} /></label>
        <label>Redirect address<input className="field" name="redirectUri" required defaultValue={view.composio?.[0].copy[0]?.value ?? ''} placeholder="https://your-domain.com/oauth/callback" spellCheck={false} /></label>
        <button className="btn" disabled={busy}>{busy ? `Asking ${view.name}` : 'Check it'}</button>
      </form>
      <div className="g-reply" aria-live="polite">
        {reply && (
          <div data-bad={reply.state === 'unknown_client' || reply.state === 'wrong_redirect' || undefined}>
            <p><Icon name={reply.state === 'known' ? 'check' : reply.state === 'after_sign_in' ? 'right' : 'alert'} size={20} /><span>{reply.state && <b>{HEADS[reply.state]}. </b>}{reply.note}</span></p>
            {reply.link && <div><a className="btn" href={reply.link} target="_blank" rel="noreferrer">Open the sign-in link<Icon name="out" size={17} /></a><CopyButton className="btn quiet" text={reply.link} label="Copy the link" /></div>}
          </div>
        )}
      </div>
    </section>
  )
}
