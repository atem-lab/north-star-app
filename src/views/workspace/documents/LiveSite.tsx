// A link live (D-518, docs/specs/media.md §8c): the site itself, or a known embed by the address its maker gives, in a
// sandboxed frame. On the canvas it stands in its piece under a band (its address, `done` or `use it`, `still`), over
// its card until it has loaded; in use it has the pointer and the keys, else the canvas does, through it. In its focus
// it fills the page, in use at once. A part: it comes with the first site someone uses.
import { useEffect, useRef, useState } from 'react'
import type { Doc } from '../../../data/documents'
import { linkHost } from '../../../data/documents'
import { isVideo } from '../../../model/embeds'
import { embedOf } from '../../../model/embedAddress'
import { useDismiss } from '../../../ui/foundation/useDismiss'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Spinner } from '../../../ui/primitives/Spinner'
import { goStill, keepLive, letGo, offScreen, putInUse, useLive } from './live'
import { pauseSound, useSound } from './playing'
import styles from './LiveSite.module.css'

// What a site may do in its frame: run, keep its own storage (never ours: canBeLive refuses our origin), take forms,
// open a page of its own. Not move our page, ask in a dialog, or download.
const MAY = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox'

function Frame({ url, inUse, quiet = false }: { url: string; inUse: boolean; quiet?: boolean }) {
  const [loaded, setLoaded] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  // The keys are the site's only while it's in use: one that takes them by itself gives them back.
  useEffect(() => {
    if (inUse) return
    const back = () => document.activeElement === frame.current && frame.current?.blur()
    back()
    window.addEventListener('blur', back)
    return () => window.removeEventListener('blur', back)
  }, [inUse])
  return (
    <>
      <iframe
        ref={frame}
        className={styles.frame}
        src={quiet ? embedOf(url)?.src.replace('autoplay=1', 'autoplay=0') : (embedOf(url)?.src ?? url)}
        title={`${linkHost(url)}, live`}
        sandbox={MAY}
        // A video plays as it comes: someone pressed `play` (D-519).
        allow={isVideo(url) ? 'autoplay; encrypted-media; fullscreen; picture-in-picture' : 'fullscreen; clipboard-write'}
        // Our site's name, never the workspace's path; some embeds ask for it.
        referrerPolicy="strict-origin-when-cross-origin"
        tabIndex={inUse ? undefined : -1}
        data-loaded={loaded || undefined}
        data-in-use={inUse || undefined}
        onLoad={() => setLoaded(true)}
      />
      {!loaded && (
        <span className={styles.coming} role="status" aria-label={`opening ${linkHost(url)}`}>
          <Spinner />
        </span>
      )}
    </>
  )
}

// One sound at a time (D-519): a video coming up pauses the recording that plays; one started after quiets the video.
function useOneSound(d: Doc & { url: string }, quiet: () => void) {
  const now = useRef(quiet)
  now.current = quiet
  const video = isVideo(d.url)
  useEffect(() => {
    if (!video) return
    pauseSound()
    return useSound.subscribe((s, was) => s.playing && !was.playing && now.current())
  }, [video])
}

export function LiveSite({ id, d }: { id: string; d: Doc & { url: string } }) {
  const inUse = useLive((s) => s.inUse === id)
  const kept = useLive((s) => s.kept.includes(id))
  const root = useRef<HTMLDivElement>(null)
  useOneSound(d, () => goStill(id))
  // A press anywhere else, or Escape while the keys are still ours (clicked into, the site has them: `done`).
  useDismiss(root, () => letGo(id), { on: inUse, escape: true })
  // Off the screen, or gone with its canvas, it goes still.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && offScreen(id))
    io.observe(el)
    return () => io.disconnect()
  }, [id])
  return (
    <div ref={root} className={styles.live} data-in-use={inUse || undefined}>
      <div className={styles.band}>
        <span className={styles.host}>{linkHost(d.url)}</span>
        {/* Its presses are its own: they don't take up the piece. */}
        <ButtonGroup onPointerDown={(e) => e.stopPropagation()}>
          {inUse ? (
            <Button tone="main" onClick={() => letGo(id)} title="give the pointer back to the canvas">
              done
            </Button>
          ) : (
            <Button onClick={() => putInUse(id)} title="use the site here">
              use it
            </Button>
          )}
          <Button pressed={kept} onClick={() => keepLive(id, !kept)} title={kept ? 'live only when asked' : 'live whenever it’s on the screen, in this browser'}>
            keep live
          </Button>
          <Button onClick={() => goStill(id)} title="back to its card">
            still
          </Button>
        </ButtonGroup>
      </div>
      <div className={styles.site}>
        <Frame url={d.url} inUse={inUse} />
      </div>
    </div>
  )
}

// In its focus: the whole page over its dock.
export function SitePage({ d }: { d: Doc & { url: string } }) {
  const [quiet, setQuiet] = useState(false)
  useOneSound(d, () => setQuiet(true))
  return (
    <div className={styles.page}>
      <Frame url={d.url} inUse quiet={quiet} />
    </div>
  )
}
