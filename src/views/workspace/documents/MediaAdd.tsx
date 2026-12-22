// Adding media from the `+` menu (D-529, docs/specs/media.md §10, W4): `from your computer…` the browser's own file
// window, `from the web…` the menu turned into an address box that says what the address is before it's read.
// Pasting and dropping on the canvas stay the quicker way; what's added goes the same way they do (CanvasView).
import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { FILES_TAKEN } from '../../../data/documents'
import { URL_MAX } from '../../../model/limits'
import { isVideo, toolName } from '../../../model/embeds'
import { Field } from '../../../ui/primitives/Field'
import { Popover } from '../../../ui/patterns/Popover'
import { MenuHead } from '../../../ui/patterns/MenuHead'
import styles from './MediaAdd.module.css'

// Where the address box stands (by the `+` that asked for it), null while it's shut.
export const useMediaAdd = create<{ web: readonly [number, number] | null }>(() => ({ web: null }))

export function askWeb() {
  const r = document.querySelector('[aria-label="Add to the canvas"]')?.getBoundingClientRect()
  useMediaAdd.setState({ web: r ? [r.right + 8, r.top] : [window.innerWidth / 2, window.innerHeight / 3] })
}

// The file window opens in the press that asked for it (a browser opens one only then).
let input: HTMLInputElement | null = null
export const pickFiles = () => input?.click()

// What an address is, before the server reads it: a video plays where it stands, a known tool works on the canvas, any
// other site shows its picture and what it says. Not an address yet: null.
export function whatAddress(text: string): string | null {
  if (text.length > URL_MAX || !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(text)) return null
  if (isVideo(text)) return 'a video: it plays where it stands'
  const tool = toolName(text)
  if (tool) return `${tool}: it works on the canvas`
  return 'a site: its picture and what it says'
}

export function MediaAdd({ onFiles, onLink }: { onFiles: (files: File[]) => void; onLink: (url: string) => void }) {
  const web = useMediaAdd((s) => s.web)
  return (
    <>
      <input /* kit-ok: the browser's own file window, never seen */
        ref={(el) => void (input = el)}
        type="file"
        multiple
        hidden
        accept={FILES_TAKEN}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          if (files.length) onFiles(files)
        }}
      />
      {web && <WebBox at={web} onLink={onLink} />}
    </>
  )
}

export function WebBox({ at, onLink, typed = '' }: { at: readonly [number, number]; onLink: (url: string) => void; typed?: string }) {
  const [text, setText] = useState(typed)
  const close = () => useMediaAdd.setState({ web: null })
  const address = text.trim()
  const said = whatAddress(address)
  // The keys to it once the menu that asked has given them back to the `+`.
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  useEffect(() => {
    const f = requestAnimationFrame(() => requestAnimationFrame(() => field.current?.focus()))
    return () => cancelAnimationFrame(f)
  }, [])
  return (
    <Popover place={{ point: at }} onClose={close} aria-label="From the web" data-web-box>
      <MenuHead name="From the web" meta="a site, a video or a tool" />
      <div className={styles.box}>
        <Field
          ref={field}
          label="An address on the web"
          value={text}
          onChange={setText}
          placeholder="https://…"
          maxLength={URL_MAX}
          onEnter={() => said && (onLink(address), close())}
          onEscape={close}
        />
        <p className={styles.said} data-not={(!!address && !said) || undefined}>
          {said ?? (address ? 'not a web address yet' : 'paste or type one; Enter puts it on the canvas')}
        </p>
      </div>
    </Popover>
  )
}
