/** An app's logo from Composio's public collection, or its first letter. The name always stands beside it, so it has no text of its own. */
export function Logo({ slug, name, side = 40 }: { slug: string | null; name: string; side?: number }) {
  return (
    <span className="logo" style={{ '--side': `${side}px` } as React.CSSProperties} aria-hidden="true">
      {slug ? <img key={slug} src={`/api/logo/${slug}`} alt="" width={side} height={side} loading="lazy" decoding="async" /> : <b>{name.replace(/[^\p{L}\p{N}]/gu, '').charAt(0).toUpperCase() || '?'}</b>}
    </span>
  )
}
