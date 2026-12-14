// `by ATEM` over the landing's name (D-477): the lab's word drawn by the kit's own mark (`@atem-lab/kit/mark.js`,
// `word` with the colour cursor, which never blinks), never a copy of it. The kit's code comes as a part once the page
// is idle and the name's face (Plus Jakarta Sans, Landing.module.css) once asked for; till then the place keeps its
// size and is empty, as the word is small and not read first; if it can't come, it stays empty (said in the console).
import { useEffect, useRef } from 'react'
import { useTheme } from '../../state/theme'
import { noted } from '../../state/loads'
import { atemMark } from './landing.parts'

// The mark's height unit: its letters are about this tall in CSS px.
const M = 20 // tokens-ok: the kit's mark is drawn at a unit (`m`), its size here

export function AtemMark({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const light = useTheme((s) => s.theme) === 'light'
  useEffect(() => {
    let gone = false
    void Promise.all([atemMark.load(), document.fonts.load(`520 ${M}px "Plus Jakarta Sans"`)]).then(([mark]) => {
      const cv = canvas.current
      const ctx = cv?.getContext('2d')
      if (gone || !cv || !ctx) return
      const dpr = devicePixelRatio || 1
      const w = mark.wordWidth(ctx, { m: M })
      const h = 1.04 * M
      cv.width = Math.ceil(w * dpr)
      cv.height = Math.ceil(h * dpr)
      cv.style.width = `${w}px`
      cv.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      mark.word(ctx, { m: M, base: 0.86 * M, product: 'atem', variant: 'colour', light })
    }).catch(noted('drawing the ATEM mark'))
    return () => void (gone = true)
  }, [light])
  return <canvas ref={canvas} className={className} role="img" aria-label="ATEM" />
}
