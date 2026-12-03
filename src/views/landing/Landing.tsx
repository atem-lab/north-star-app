import { useState } from 'react'
import { isConfigured, useEmulators } from '../../data/firebase'
import { signInAsTestUser, signInWithGoogle } from '../../data/auth'
import { Button } from '../../ui/primitives/Button'
import { Appear } from '../../ui/primitives/Appear'
import { LegalLinks } from '../../ui/patterns/LegalLinks'
import styles from './Landing.module.css'

export function Landing({ error }: { error?: string | null }) {
  const [signInError, setSignInError] = useState<string | null>(null)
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
          ) : isConfigured ? (
            <Button size="lg" tone="primary" working={going === 'google'} ended={signInError ? 'ill' : undefined} onClick={() => signIn('google', signInWithGoogle)}>
              sign in with Google
            </Button>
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
