import { useState, type FormEvent } from 'react'
import { Icon } from '../ui/Icon.tsx'
import { HostLogo } from './Facts.tsx'

/** Does something the server may refuse, once at a time. The action answers with a sentence when it did not work. Buttons stay enabled meanwhile, because a disabled one drops the focus. */
export function useTry(action: (value: string) => Promise<string | null>) {
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null)
  async function go(value: string) { if (busy) return; setBusy(true); setProblem(null); setProblem(await action(value)); setBusy(false) }
  return { busy, problem, go }
}
export const Problem = ({ text }: { text: string }) => <p className="live-problem" role="alert"><Icon name="alert" size={20} /><span>{text}</span></p>

/** One field for the right website, with the likely ones as buttons when the run has some. `main`: the one thing to do on the page now. */
export function SiteForm({ label, button, options = [], focus = false, main = false, action }: { label: string; button: string; options?: string[]; focus?: boolean; main?: boolean; action: (site: string) => Promise<string | null> }) {
  const { busy, problem, go } = useTry(action)
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); go(String(new FormData(event.currentTarget).get('site')).trim()) }
  return (
    <form className="live-site" onSubmit={submit}>
      {options.length > 0 && <div className="live-options">{options.map(o => <button key={o} type="button" className="btn quiet" onClick={() => go(o)}><HostLogo host={o} site={null} logo={null} side={30} />{o}</button>)}</div>}
      <label htmlFor="live-site">{label}</label>
      <div className="live-ask">
        <input id="live-site" name="site" className="field" required autoFocus={focus} inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="acme.com" />
        <button className={main ? 'btn main' : 'btn'}>{busy ? 'Starting' : button}</button>
      </div>
      {problem && <Problem text={problem} />}
    </form>
  )
}
