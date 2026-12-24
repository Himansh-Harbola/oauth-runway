import type { Metadata } from 'next'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { Draw } from '@/components/checked/Draw.tsx'
import { Flips } from '@/components/checked/Flips.tsx'
import { Index } from '@/components/checked/Index.tsx'
import { Grades, More, Pairs } from '@/components/checked/Pieces.tsx'
import { Tabs } from '@/components/checked/Tabs.tsx'
import { Tests } from '@/components/checked/Tests.tsx'
import { Nav } from '@/components/Nav.tsx'
import { Count } from '@/components/ui/Count.tsx'
import { Icon, type IconName } from '@/components/ui/Icon.tsx'
import { Logo } from '@/components/ui/Logo.tsx'
import { Sky } from '@/components/ui/Sky.tsx'
import numbers from '@/data/counts.json' with { type: 'json' }
import { inCatalog } from '@/lib/catalog.ts'
import { library as guides, logoOf } from '@/lib/library.ts'
import { day } from '@/lib/view.ts'
import type { Counts } from '@/scripts/counts.ts'
import './checked.css'

export const metadata: Metadata = { title: 'What we checked', description: 'What we tried at real providers, what we had wrong, and what nobody has proven yet.' }

/**
 * Everything this page says about model APIs stands here and nowhere else.
 * The first two count the real runs. The rest is about trials that are over, and stays true.
 */
const FEW_REAL_RUNS = { title: 'How often a real run goes wrong.', text: `${numbers.trials.real.rows.length} runs are few, and all of them ran within one day with a free Gemini key. The library and all the other trials were made without an API: Claude agents answered this site's own prompts from files.` }
const HELPERS_ANSWERED = `Only the ${numbers.trials.real.rows.length} real runs asked a model through its API. In all the other trials, Claude Haiku 5.5 and Sonnet 5.6 answered the prompts as helper agents.`
const CLOCK_CALCULATED = 'The searches, the pages and the checks were real, and the clock was calculated: each answer was charged the time that its model needs through an API, by published speeds.'

/** The counts on this page are never typed. scripts/counts.ts makes them from the files of this project, and a test fails when they are old. */
const { library, second, setups, learned, consoles, outdated, mistakes, trials, checks, composio, example }: Counts = numbers
const list = (names: string[]) => new Intl.ListFormat('en-GB').format(names)
const host = (url: string) => new URL(url).hostname.replace(/^www\./, '')
/** Where the raw results of the real runs lie. */
const CODE = 'https://github.com/Himansh-Harbola/oauth-runway'
const word = (n: number) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n)
const share = (part: number, all: number) => ({ '--part': `${(part / all) * 100}%` }) as CSSProperties
const span = (rows: { grade: number }[]) => { const all = rows.map(r => r.grade); return `${Math.min(...all)} to ${Math.max(...all)}` }

const PARTS: [string, string][] = [['tried', 'Tried ourselves'], ['old', 'Old advice'], ['corrected', 'Second reading'], ['trials', 'Live agent'], ['mistakes', 'Our mistakes'], ['open', 'Not checked yet'], ['how', 'Quotes and pages'], ['limits', 'Limits'], ['why', 'Why this question'], ['files', 'Files']]
const Part = ({ id, title, intro, children }: { id: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) => (
  <section id={id} className="ck-part" aria-labelledby={`${id}-title`}><h2 id={`${id}-title`}>{title}</h2>{intro && <p className="ck-intro">{intro}</p>}{children}</section>
)

/** Each number with its lane: green is done, hatched is still to come. */
const VERDICT: { n: number; of?: number; done: number; words: ReactNode; to: string }[] = [
  { n: library.facts, of: library.facts, done: 1, words: 'quotes found on their page again, by code', to: 'how' },
  { n: second.opened, of: library.facts, done: second.opened / library.facts, words: `facts opened by a second model, which changed ${second.changed}`, to: 'corrected' },
  { n: library.byPerson, of: library.guides, done: library.byPerson / library.guides, words: 'library guides read by a person', to: 'open' },
  { n: library.open, done: 0, words: 'questions in the library that we could not answer', to: 'open' },
]
const TESTED = ['Create the app', 'Open its sign-in']
const UNTESTED: [string, IconName][] = [['Agree on the consent screen', 'check'], ['Swap the code for a token', 'key'], ['Have an admin approve it', 'building'], ['Publish the app', 'globe'], ['Send it in for review', 'page'], ['Take a security assessment', 'shield']]
const STOPS: [IconName, string][] = [['key', 'Signing in'], ['page', 'Accepting legal terms'], ['building', 'Choosing which company this is'], ['alert', 'A submit that cannot be taken back']]

export default function Checked() {
  const made = new Map([...guides().values()].map(g => [g.app.name, g]))
  const app = (name: string) => { const plain = name.replace(/ \(.*\)$/, ''), guide = made.get(plain); return { name, logo: guide ? logoOf(guide) : inCatalog(plain)?.page ?? null } }
  const deciding = second.leftDeciding.length + second.addedDeciding.length, again = trials.timed.rows.filter(t => t.before !== null)
  return (
    <>
      <header className="band">
        <Sky />
        <div className="wrap ck-sky">
          <Nav here="checked" />
          <div className="ck-top">
            <h1>Every fact has a source. No route is tested to the end yet.</h1>
            <p>What we tried ourselves, what the providers&apos; pages support, what we got wrong, and what nobody has proven.</p>
            <div className="ck-panel card glow"><ul className="ck-verdict ck-draw">
              {VERDICT.map(v => (
                <li key={v.to + v.n}>
                  <a href={`#${v.to}`}>
                    <span className="ck-big num"><b><Count to={v.n} /></b>{v.of !== undefined && <> of {v.of}</>}</span>
                    <span className="ck-lane" aria-hidden="true" data-none={v.done === 0 || undefined} style={share(v.done, 1)}><i /><i /></span>
                    <span className="ck-words">{v.words}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="ck-keys"><span><i className="key is-work" />Done</span><span><i className="key is-wait" />Still to do</span></p></div>
          </div>
        </div>
      </header>
      <main id="content" className="wrap ck-body">
        <Draw />
        <Index parts={PARTS} />
        <div>
          <Part id="tried" title={<>We set something up at {word(setups.length)} providers, and stopped before anyone agreed</>}
            intro={<>On 23 December 2026 an agent registered an app or a client at {setups.length} providers, with permission from the owner of the accounts. It never went past a consent screen, so nothing after that has been tested. What could be deleted was deleted afterwards.</>}>
            <Tests tests={setups.map(s => ({ ...s, logo: app(s.provider).logo }))} done={TESTED} missing={UNTESTED} />
            <p className="ck-note"><b>None of the {word(setups.length)} is exactly the route that a library guide recommends.</b> So the recommended routes rest on the providers&apos; pages, and so does everything in the other {library.guides - library.tried.length} library guides.</p>
            <More words="Where each one differs from the guide"><p>At Google we made an external app in testing mode. The guide sends you to Personal mode, or to an app in production, and only the first steps are the same. At GitHub we made an OAuth app, and the guide recommends a GitHub App. At Notion we registered with the MCP server and not with the API. Linear has no library guide.</p></More>

            <h3 className="ck-sub">What we learned from it</h3>
            <Pairs name="What the attempts changed" heads={['What we saw', 'What the guides do now']} rows={learned.map(l => ({ from: l.saw, to: l.now }))} shown={3} />

            <h3 className="ck-sub">Where an agent has to stop</h3>
            <p className="ck-intro">We also opened the consoles of {consoles} providers to see where an agent has to stop. It is nearly always one of four things. That is why every step in a guide says who acts.</p>
            <ul className="ck-stops">{STOPS.map(([icon, words]) => <li key={words} className="glow rise"><Icon name={icon} size={22} />{words}</li>)}</ul>
          </Part>

          <Part id="old" title={<>{outdated.length} things you may still read that are no longer true</>} intro="Forum answers, blog posts and older guides still say these things. So may a model that learned from them.">
            <Flips cards={outdated.map(o => ({ ...app(o.provider), old: o.old, now: o.now, url: o.url, host: host(o.url) }))} />
          </Part>

          <Part id="corrected" title={<>A second model opened {second.opened} facts and changed {second.changed}</>}
            intro={<>Two Claude models worked on the library as agents, each on the other&apos;s facts. The second opened the page behind {second.opened} of the {library.facts} facts and tried to prove them wrong. It changed {second.changed}. In most of these the quote was real, and our sentence said too much, too little, or left out a condition.</>}>
            <div className="ck-read ck-draw">
              <span aria-hidden="true">{[second.opened - second.changed, second.changed, second.added, second.left].map((n, i) => <i key={i} style={{ flexGrow: n }} />)}</span>
              <dl>
                <div><dt>Opened, and left as it was</dt><dd><Count to={second.opened - second.changed} /></dd></div>
                <div><dt>Opened, and changed</dt><dd><Count to={second.changed} /></dd></div>
                <div><dt>Added by the second model itself</dt><dd><Count to={second.added} /></dd></div>
                <div><dt>Not opened by it</dt><dd><Count to={second.left} /></dd></div>
              </dl>
            </div>
            <p className="ck-note"><b>The other {second.added + second.left} facts have been read by one model only:</b> {second.added} that the second model added itself, and {second.left} that it did not open. {deciding ? `${deciding} of these decide an answer.` : 'None of these decides an answer: every fact that does was opened by both.'}</p>
            <p className="ck-note"><b>A last sample, on the evening of 23 December:</b> another agent compared {checks.sample.statements} statements from all {word(library.guides)} guides with the providers&apos; pages of that evening. {checks.sample.right} were true, {checks.sample.incomplete} were true and left something out, and {checks.sample.wrong || 'none'} {checks.sample.wrong === 1 ? 'was' : 'were'} wrong. The guides say what was missing now.</p>
            <More words="The figures for each guide">
              <table className="ck-table">
                <caption className="hidden">What the second model did, for each guide</caption>
                <thead><tr>{['Guide', 'Facts', 'Opened', 'Changed', 'Added', 'Not opened'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
                <tbody>{second.rows.map(r => <tr key={r.provider}><th scope="row"><span><Logo slug={app(r.provider).logo} name={r.provider} side={26} />{r.provider}</span></th>{[r.facts, r.opened, r.changed, r.added, r.left].map((n, i) => <td key={i}>{n}</td>)}</tr>)}</tbody>
              </table>
            </More>
          </Part>

          <Part id="trials" title={<>Recorded runs got {span([...trials.graded.rows, ...trials.timed.rows])} out of 10, real runs {span(trials.real.rows)}</>}
            intro={<>A real run asks a model through its API, as your run does. {trials.graded.rows.length} guides on this site come from recorded runs: the same agent and the same pages, with answers that Claude models gave from files. Another model opened each provider&apos;s own pages and compared them line by line. A 6 means that the answers are right, but something that costs days is missing.</>}>
            <Tabs label="Which runs" tabs={[
              { name: `${trials.real.rows.length} real runs`, view: <>
                <p className="ck-intro">These used a free Gemini key, on {word(trials.real.apps)} apps that have no guide here, and took {trials.real.from} to {trials.real.to} seconds. In {word(trials.real.wrong)} of the {word(trials.real.rows.length)}, the answer for one group of users was wrong. Another {word(trials.real.open)} left an answer open that the provider&apos;s pages give, and {trials.real.none === 1 ? 'one of these' : `${word(trials.real.none)} of these`} ended without a guide. An app&apos;s name opens what the agent wrote, faults included.</p>
                <Grades name="Grades of the runs with a real model" rows={trials.real.rows.map(t => ({ ...app(t.app), href: `${CODE}/blob/main/docs/${t.file}`, note: `at ${t.at}, ${t.seconds} seconds`, first: null, grade: t.grade, fault: t.fault }))} />
              </> },
              { name: `${trials.graded.rows.length} guides on this site`, view: <>
                <Score {...trials.graded} />
                <Grades name="Grades of the guides the agent made" rows={trials.graded.rows.map(t => ({ ...app(t.app), href: `/g/${made.get(t.app)?.id}`, first: t.first, grade: t.grade, fault: t.fault }))} />
                <p className="ck-keys"><span><i className="ck-key-bar" />Grade now</span><span><i className="ck-key-ring" />First grade, from before the faults were turned into general rules and the agent ran again. No ring: graded once.</span></p>
              </> },
              { name: `${trials.timed.rows.length} more, under the time limit`, view: <>
                <p className="ck-intro">Some of the runs behind the {word(trials.graded.rows.length)} guides on this site took longer than a visitor&apos;s run may, which stops after 270 seconds. So the agent ran on {trials.timed.rows.length} more apps under that limit. {CLOCK_CALCULATED} Every run in the chart ended with a complete guide, after {trials.timed.from} to {trials.timed.to} seconds. Two of these apps had first ended without one, because both free search services were used up; a run now waits once and asks again.</p>
                <Score {...trials.timed} />
                <Grades name="Grades of runs under the time limit" rows={trials.timed.rows.map(t => ({ ...app(t.app), note: `${t.seconds} seconds`, first: t.before, grade: t.grade, fault: t.fault }))} />
                {again.length > 0 && <p className="ck-note">{list(again.map(t => `${t.app} (first ${t.before})`))} ran again, each time after the faults had been turned into general rules: Threads four times, the others twice. The chart shows the last run, not the best one.</p>}
              </> },
              { name: `First ${trials.rows.length} trials`, view: <>
                <p className="ck-intro">The first {trials.rows.length} trials ran on a prototype. It read {trials.read} real pages and found {trials.found} facts, of which {trials.kept} were kept.</p>
                <Grades name="Trials on apps nobody prepared" rows={trials.rows.map(t => ({ ...app(t.app), note: `${t.read} pages, ${t.kept} of ${t.found} facts`, first: null, grade: t.grade, fault: t.fault }))} />
              </> },
            ]} />
            <p className="ck-note"><b>Two things about these grades.</b> {HELPERS_ANSWERED} And the graders, Claude Opus 5.6 and Fable 5.2, are the two models that designed this site.</p>
            <More words={`${trials.ruleFaults.length} faults in our own rules, and what we changed`}>
              <p>The writing step, tried alone on three apps, showed them. One guide said &ldquo;Anyone: works for up to 9,999 users&rdquo; where a review comes first above 10.</p>
              <Pairs wrong name="Faults in our own rules" heads={['Fault', 'What we changed']} rows={trials.ruleFaults.map(f => ({ from: f.fault, to: f.fix }))} />
            </More>
            <p className="ck-note">Two smaller checks: our code looked for {checks.known.tried} known facts on live pages and found {checks.known.right}. Of {checks.typed.tried} things a visitor might type, {checks.typed.right} got the right first answer, and the others are fixed.</p>
          </Part>

          <Part id="mistakes" title={<>We got {mistakes.length} things wrong ourselves</>} intro={<>We found these by checking our own work, and changed the site after each one. The rule behind &ldquo;Self-serve&rdquo; is stricter now and can still be wrong. The <a href="#limits">limits</a> say how.</>}>
            <Pairs wrong numbered name="Our own mistakes" heads={['What we had', 'What is true']} foot="How it came out:" shown={5} rows={mistakes.map(m => ({ from: m.had, to: `${m.truth}.`, foot: `${m.how}.` }))} />
          </Part>

          <Part id="open" title="What nobody has checked yet">
            <ul className="ck-open card">
              <li><h3>Nothing was tested past a consent screen</h3><p>Nobody agreed on one, exchanged the code for a token, had an administrator approve an app, published an app, sent one in for review or took a security assessment.</p></li>
              <li><h3>{library.byPerson ? `A person has read ${library.byPerson} of the ${library.guides} library guides` : 'No person has read the facts yet'}</h3><p>Each guide says so at the top.</p></li>
              <li><h3>{FEW_REAL_RUNS.title.replace(/\.$/, '')}</h3><p>{FEW_REAL_RUNS.text}</p></li>
              <li>
                <h3>{library.open} questions are still open in the library</h3>
                <p>Each guide lists its own, with an email to the provider ready to copy.</p>
                <ul className="ck-questions">{library.questions.map(q => <li key={q.id}><Link href={`/g/${q.id}#doubts`} prefetch={false}><Logo slug={app(q.name).logo} name={q.name} side={26} />{q.name}<b className="num">{q.open}<span className="hidden"> open questions</span></b></Link></li>)}</ul>
              </li>
              <li><h3>For at least one review at {list(library.noTime)} we found no published time</h3><p>The guides say so and give no estimate.</p></li>
              <li><h3>{library.reported} facts are reports from forums and other sites</h3><p>They are marked as reports. None of them decides an answer or a wait.</p></li>
              <li><h3>A provider&apos;s own pages disagree {library.disagree} times</h3><p>The guide shows both sentences.</p></li>
            </ul>
          </Part>

          <Part id="how" title={<>All {library.facts} quotes were found again on their pages</>} intro={<>The library holds {library.facts} facts from {library.pages} pages. On {day(library.matchedOn)} code found every quote again: {library.facts - library.copies} on the live page itself, and {library.copies} on a copy that a page-reading service made. That fact says so.</>}>
            <h3 className="ck-sub">One sentence, followed all the way</h3>
            <dl className="ck-story ck-draw">
              <div><dt>On DocuSign&apos;s page</dt><dd><q>{example.sentence}</q> <a href={example.url}>{host(example.url)}</a></dd></div>
              <div data-sign="no"><dt>First model</dt><dd>Filed it as: no review needed.</dd></div>
              <div><dt>Code</dt><dd>The sentence is on the page, so it passed. Code cannot see what a sentence means.</dd></div>
              <div><dt>Second model</dt><dd>&ldquo;May be&rdquo; is not a promise. Corrected.</dd></div>
              <div data-sign="yes"><dt>In the guide now</dt><dd><q>{example.now}</q></dd></div>
            </dl>
            <More words="The six steps every sentence goes through">
              <ol className="ck-steps">
                <li>Code reads the provider&apos;s page, and keeps its address and the day.</li>
                <li>A model writes down a fact and copies the sentence it rests on, word for word.</li>
                <li>Code looks for that sentence on the page. If it is not there, or the fact has a number that the sentence does not have, the fact is dropped.</li>
                <li>A second model reads the sentence where it stands on the page and tries to prove the fact wrong. It can accept the fact, narrow it or drop it. A live run does this for the facts that decide something, such as reviews, waits, limits and costs.</li>
                <li>A model sorts the facts that are left into a form, and writes the guide from them. Code removes every sentence that names no fact, or has a number that its facts do not have.</li>
                <li>Code works out the answer and the waits from that form, by fixed rules. The model is never asked how hard an app is. While a fact about a review is not accounted for, the answer cannot be &ldquo;Self-serve&rdquo;.</li>
              </ol>
            </More>
          </Part>

          <Part id="limits" title="Where this can still be wrong">
            <ul className="ck-limits rise">
              <li><h3>Code proves that a sentence is on the page</h3><p>It does not prove that we understood it.</p></li>
              <li><h3>Code cannot tell an optional listing from a required one</h3><p>A guide could say &ldquo;Self-serve&rdquo; and mention the review only under the other routes. That is why the other routes stand on the same page as the answer.</p></li>
              <li><h3>Hours of work are our estimate</h3><p>Only Google&apos;s use a time that we measured. Waits are the provider&apos;s own figures. Where a review has several stages, the total is our sum.</p></li>
              <li><h3>The library does not show what a live run gives</h3><p>Larger models worked on it for hours. A live run has minutes, and smaller models.</p></li>
              <li><h3>The agent reads public pages only</h3><p>It sees nothing behind a login, and does not visit a page another way when the page refuses it.</p></li>
              <li><h3>Rules change</h3><p>Every fact carries the day it was read. Nothing reads it again by itself.</p></li>
            </ul>
          </Part>

          <Part id="why" title={<>Of Composio&apos;s {composio.guides} guides, {composio.waits || 'none'} {composio.waits > 1 ? 'say' : 'says'} how long a review takes</>}
            intro={<>Composio publishes {composio.guides} guides for setting up your own OAuth app. A script read all of them on 23 December 2026. This site answers the part that is missing, and links to those guides for the clicks.</>}>
            <dl className="ck-why ck-draw">
              {([['name a redirect address', composio.redirect], ['mention a review', composio.review], ['mention a limit on users', composio.caps], [`${composio.waits > 1 ? 'say' : 'says'} how long the review takes`, composio.waits]] as const).map(([words, n]) => <div key={words}><dt>{words}</dt><dd><span aria-hidden="true" style={share(n, composio.guides)}><i /></span><b className="num">{n || 'None'}</b></dd></div>)}
            </dl>
          </Part>

          <Part id="files" title="The files behind this page" intro={<>The counts on this page are made by <code>scripts/counts.ts</code> from the files of this project, and a test fails when one is old. The full notes are in the project&apos;s <code>docs</code> folder.</>}>
            <dl className="ck-files">
              <div><dt><code>setup-attempts.md</code></dt><dd>What we did at each provider, and where an agent has to stop</dd></div>
              <div><dt><code>corrections.md</code></dt><dd>Every correction, and the facts the second model did not open</dd></div>
              <div><dt><code>trials.md</code></dt><dd>Each trial, its faults and what they changed</dd></div>
              <div><dt><code>decisions.md</code></dt><dd>What we chose, what we turned down, and why</dd></div>
              <div><dt><code>limits.md</code></dt><dd>What the site cannot do, and every open question</dd></div>
            </dl>
          </Part>
        </div>
      </main>
    </>
  )
}

/** How many of the three answers of each guide were right. */
const Score = ({ answers, right, mostly, wrong }: { answers: number; right: number; mostly: number; wrong: number }) => (
  <p className="ck-score"><span>Of the {answers} answers,</span><span className="chip go"><Icon name="check" size={15} line={2.6} />{right} are right</span><span className="chip">{mostly} mostly right</span><span className={wrong ? 'chip stop' : 'chip'}>{wrong > 0 && <Icon name="cross" size={14} line={2.6} />}{wrong} wrong</span></p>
)
