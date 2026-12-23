import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/overpass/wght.css'
import '@fontsource-variable/overpass-mono/wght.css'
import { KEEP_LOOK } from '@/components/look.ts'
import { Mark } from '@/components/ui/Icon.tsx'
import { Motion } from '@/components/ui/Motion.tsx'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://127.0.0.1:3000')),
  title: { default: 'OAuth Runway: how long until your users can connect?', template: '%s | OAuth Runway' },
  description: 'Look up an app. See the work you do to set up its OAuth app, the wait the provider adds, and what to do first. Every wait links to the sentence it came from.',
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#0b3d96' }, { media: '(prefers-color-scheme: dark)', color: '#050a18' }] }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    // The attribute tells Next to jump, not glide, when a page opens. Without it a new page came to rest in its middle.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: KEEP_LOOK }} /></head>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        {children}
        <Motion />
        <footer className="foot">
          <div className="wrap">
            <div>
              <strong><Mark size={24} />OAuth Runway</strong>
              <p>Every fact carries the sentence it came from. Work times are our estimate unless they say we timed it. Waits are figures the provider published; where we add them up, we say so. Rules change, so check the provider&apos;s page before you act.</p>
            </div>
            <div>
              <h2>On this site</h2>
              <ul><li><a href="/#library">All guides</a></li><li><a href="/#how">How an answer is made</a></li><li><a href="/checked">What we checked</a></li><li><a href="https://github.com/Himansh-Harbola/oauth-runway">Source code</a></li></ul>
            </div>
            <div>
              <h2>For agents</h2>
              <ul><li><a href="/llms.txt">Index of all guides</a></li><li><a href="/g/slack.md">A guide as Markdown</a></li><li><a href="/g/slack.json">A guide as JSON</a></li></ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
