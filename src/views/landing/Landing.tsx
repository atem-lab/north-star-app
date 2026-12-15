// The landing (D-477 "Ufuk", replacing D-340's): the backdrop on the whole screen, a horizon of the page's ground rising
// from its foot so the words read over the field. Bottom left `by ATEM` (the kit's mark), the name as big as the page
// allows and what North Star is; bottom right the ways in, Google's the page's one go, the email way's field open
// under them, and a way to the product page; the legal links top right, as buttons. No terminal, no prompt: the name and the ways in.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { isConfigured, useEmulators } from '../../data/firebase'
import { WAYS, signInAsTestUser, useAuth } from '../../data/auth'
import { signInCode } from '../../data/data.parts'
import { whenIdle } from '../../state/part'
import { PartView } from '../../ui/patterns/PartView'
import { atemMark, emailWay } from './landing.parts'
import { AtemMark } from './AtemMark'
import { WayLogo } from './WayLogo'
import { Button } from '../../ui/primitives/Button'
import { Appear } from '../../ui/primitives/Appear'
import { LegalLinks, PRODUCT_PAGE } from '../../ui/patterns/LegalLinks'
import '@atem-lab/kit/name.css'
import styles from './Landing.module.css'

const SAY = 'One workspace for your idea: its canvas, tasks and conversations, and an AI agent that knows all of it.'

export function Landing({ error }: { error?: string | null }) {
  const [signInError, setSignInError] = useState<string | null>(null)
  // A link opened without its address (D-474): the email way asks for it in the ways' place.
  const asking = !!useAuth().linkNeedsAddress
  // Where signing in goes on to (D-473), for the link the email way sends.
  const next = (useLocation().state as { next?: string } | null)?.next
  // The ways' code once the landing is idle (D-493: Google's too), so a press goes to its page at once. The ATEM mark
  // comes then too.
  useEffect(() => whenIdle(() => (atemMark.ahead(), signInCode.ahead())), [])
  // Who is being signed in (D-453): that button works until the session is there (the landing then goes) or it fails.
  const [going, setGoing] = useState<string | null>(null)
  // Gone to a sign-in page and back by the browser's back button, the page may come back as it was left (the
  // back-forward cache): its button no longer works.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && setGoing(null)
    addEventListener('pageshow', back)
    return () => removeEventListener('pageshow', back)
  }, [])
  const shownError = signInError ?? error
  const signIn = (who: string, run: () => Promise<unknown>) => {
    setSignInError(null)
    setGoing(who)
    run()
      .catch((e: Error) => setSignInError(e.message))
      .finally(() => setGoing(null))
  }
  const name = useRef<HTMLElement>(null)
  const say = useRef<HTMLParagraphElement>(null)
  useInkAligned(name, say)

  return (
    <main className={styles.page}>
      {/* The page's ground rising from the foot, so the words read over the field; the field stays whole above it. */}
      <div className={styles.horizon} aria-hidden />
      <LegalLinks className={styles.legal} />
      <section className={styles.head}>
        <span className={styles.by}>
          by <AtemMark className={styles.atem} />
        </span>
        {/* Builds cell by cell every time the landing opens: on reload, and after signing out. The kit's name
            (@atem-lab/kit/name.css, D-489): North Star alone, in the page's ink, the favicon's colour cursor still. */}
        <Appear as="h1" elRef={name} className={`name ${styles.title}`} data-of="ns" data-bare="" data-plain="" data-cursor="colour" duration={400}>
          <span className="of">North Star</span>
        </Appear>
        <p ref={say} className={styles.say}>
          {SAY}
        </p>
        {/* What North Star is, told at length on its product page (D-433), in a tab of its own. */}
        <Button size="md" tone="main" href={PRODUCT_PAGE} away className={styles.product}>
          what it is →
        </Button>
      </section>

      <Appear className={styles.ways}>
        {useEmulators ? (
          // Local emulators: fake Google users, so two "people" can be tested in two windows.
          <span className={styles.stack}>
            {['Alice', 'Bob', 'Carol'].map((who, i) => (
              <Button key={who} size="lg" tone={i === 0 ? 'primary' : 'main'} className={styles.way} working={going === who} onClick={() => signIn(who, () => signInAsTestUser(who))}>
                {who}
              </Button>
            ))}
          </span>
        ) : isConfigured && asking ? (
          <PartView of={emailWay}>{(m) => <m.EmailWay next={next} asking />}</PartView>
        ) : isConfigured ? (
          <>
            {/* The ways in (D-474): Google's the main one, then those switched on for this build. */}
            <span className={styles.stack}>
              <Button size="lg" tone="primary" className={styles.way} working={going === 'google'} ended={signInError && going === null ? 'ill' : undefined} onPointerEnter={signInCode.ahead} onClick={() => signIn('google', async () => (await signInCode.load()).signInWithGoogle(next))}>
                <WayLogo way="google" className={styles.logo} />
                sign in with Google
              </Button>
              {WAYS.has('microsoft') && (
                <Button size="lg" tone="main" className={styles.way} working={going === 'microsoft'} onPointerEnter={signInCode.ahead} onClick={() => signIn('microsoft', async () => (await signInCode.load()).signInWithMicrosoft(next))}>
                  <WayLogo way="microsoft" className={styles.logo} />
                  sign in with Microsoft
                </Button>
              )}
            </span>
            {WAYS.has('email') && (
              <>
                <p className={styles.or}>or with email</p>
                <PartView of={emailWay}>{(m) => <m.EmailWay next={next} />}</PartView>
              </>
            )}
          </>
        ) : (
          <p className={styles.notice}>
            <span className={styles.warn}>!</span> Add the <code>VITE_FIREBASE_*</code> config to{' '}
            <code>.env.local</code> to enable sign-in.
          </p>
        )}
        {shownError && (
          <p className={styles.notice} role="alert">
            <span className={styles.warn}>!</span> {shownError}
          </p>
        )}
      </Appear>
    </main>
  )
}

// The name's first letter starts where the line under it starts (D-477): a big letter stands further in from its
// box than a small one, so the name is moved by the difference of the two, measured in their own faces once those are
// here and again when the name's size changes.
function useInkAligned(name: React.RefObject<HTMLElement | null>, line: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const a = name.current
    const b = line.current
    if (!a || !b) return
    const ctx = document.createElement('canvas').getContext('2d')
    if (!ctx) return
    // How far the first letter's ink stands in from where its line starts (a canvas font takes no width in %).
    const inset = (el: HTMLElement) => {
      const cs = getComputedStyle(el)
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      return -ctx.measureText((el.textContent ?? '').trim().slice(0, 1)).actualBoundingBoxLeft
    }
    // The name's letters are in the kit's label (`.of`, D-489), in its own size: that is the face to measure.
    const letters = a.querySelector<HTMLElement>(':scope > .of') ?? a
    const align = () => void (a.style.marginLeft = `${inset(b) - inset(letters)}px`)
    let gone = false
    void document.fonts.ready.then(() => !gone && align())
    const sizes = new ResizeObserver(align)
    sizes.observe(a)
    return () => {
      gone = true
      sizes.disconnect()
    }
  }, [name, line])
}
