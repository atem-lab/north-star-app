import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { isConfigured, useEmulators } from '../../data/firebase'
import { WAYS, signInAsTestUser, signInWithGoogle, useAuth } from '../../data/auth'
import { signInCode } from '../../data/data.parts'
import { whenIdle } from '../../state/part'
import { PartView } from '../../ui/patterns/PartView'
import { emailWay } from './landing.parts'
import { Button } from '../../ui/primitives/Button'
import { Appear } from '../../ui/primitives/Appear'
import { LegalLinks } from '../../ui/patterns/LegalLinks'
import styles from './Landing.module.css'

export function Landing({ error }: { error?: string | null }) {
  const [signInError, setSignInError] = useState<string | null>(null)
  // The email way chosen (D-474): its form in place of the ways in; asked for by a link opened without its address.
  const asking = !!useAuth().linkNeedsAddress
  const [byEmail, setByEmail] = useState(false)
  // Where signing in goes on to (D-473), for the link the email way sends.
  const next = (useLocation().state as { next?: string } | null)?.next
  // Microsoft's and the email way's code once the landing is idle: a press then opens Microsoft's window at once.
  useEffect(() => (WAYS.size > 1 ? whenIdle(signInCode.ahead) : undefined), [])
  // Who is being signed in (D-453): that button works until the session is there (the landing then goes) or it fails.
  const [going, setGoing] = useState<string | null>(null)
  const shownError = signInError ?? error
  const signIn = (who: string, run: () => Promise<unknown>) => {
    setSignInError(null)
    setGoing(who)
    run()
      .catch((e: Error) => setSignInError(e.message))
      .finally(() => setGoing(null))
  }

  return (
    <main className={styles.page}>
      {/* Top right (the user), where the field is calm, so nothing runs under the words. */}
      <LegalLinks className={styles.legal} />
      {/* No HUD and no scrim (D-340): the page is the title, the sign-in and the backdrop on the whole screen. */}
      <section className={styles.hero}>
        {/* Builds cell by cell every time the landing opens: on reload, and after signing out. */}
        <Appear as="h1" className={styles.title} duration={400}>
          North Star
        </Appear>

        <Appear className={styles.aside}>
          {useEmulators ? (
            // Local emulators: fake Google users, so two "people" can be tested in two windows.
            <span className={styles.testUsers}>
              {['Alice', 'Bob', 'Carol'].map((name) => (
                // Each is a way in, so each is the page's main button (dev only: the real page has one).
                <Button key={name} size="lg" tone="primary" working={going === name} onClick={() => signIn(name, () => signInAsTestUser(name))}>
                  {name}
                </Button>
              ))}
            </span>
          ) : isConfigured && (byEmail || asking) ? (
            <PartView of={emailWay}>{(m) => <m.EmailWay next={next} asking={asking} onBack={() => setByEmail(false)} />}</PartView>
          ) : isConfigured ? (
            // The ways in (D-474): Google's the main one, then those switched on for this build.
            <span className={styles.ways}>
              <Button size="lg" tone="primary" working={going === 'google'} ended={signInError && going === null ? 'ill' : undefined} onClick={() => signIn('google', signInWithGoogle)}>
                sign in with Google
              </Button>
              {WAYS.has('microsoft') && (
                <Button size="lg" working={going === 'microsoft'} onPointerEnter={signInCode.ahead} onClick={() => signIn('microsoft', async () => (await signInCode.load()).signInWithMicrosoft())}>
                  sign in with Microsoft
                </Button>
              )}
              {WAYS.has('email') && (
                <Button size="lg" onPointerEnter={emailWay.ahead} onClick={() => setByEmail(true)}>
                  sign in with email
                </Button>
              )}
            </span>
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
      </section>
    </main>
  )
}
