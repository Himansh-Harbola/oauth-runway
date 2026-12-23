'use client'
import { useEffect, useRef } from 'react'
import { paint } from './sky.ts'

/** The living sky behind a `.band`. Put it first in the band. Without scripts the gradient of the theme is there instead. */
export function Sky({ open = false }: { open?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // A sky that cannot be painted must never take the page with it: the gradient behind it stays.
  useEffect(() => { try { return canvas.current ? paint(canvas.current, open) : undefined } catch { return undefined } }, [open])
  return <canvas ref={canvas} className="sky" aria-hidden="true" />
}
