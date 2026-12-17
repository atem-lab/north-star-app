// Signing in by a link sent by email (D-474, docs/specs/sign-in.md §2): the address, `send link`, then what was
// done and what to do next. Also the question asked when a link was opened where its address isn't kept. A part of the
// landing (landing.parts.ts), open under the other ways from the start (D-477): the field and its button on one row.
import { useEffect, useState } from 'react'
import { Button } from '../../ui/primitives/Button'
import { Field } from '../../ui/primitives/Field'
import { ButtonGroup } from '../../ui/primitives/ButtonGroup'
import { finishLinkSignIn } from '../../data/auth'
import { keptAddress, saysOf, sendLink } from '../../data/signInWays'
import { devSentLink } from '../../data/signInDev'
import { SEND_AGAIN_MS } from '../../ui/foundation/feel'
import styles from './Landing.module.css'

type Props = {
  // Where signing in goes on to (D-473): the link comes back there.
  next?: string
  // Back to the ways in, where the form stands in their place (none where it is always there).
  onBack?: () => void
  // A link was opened here without its address: asks for it instead of sending one.
  asking?: boolean
}

export function EmailWay({ next, onBack, asking }: Props) {
  const [email, setEmail] = useState(() => keptAddress() ?? '')
  const [sent, setSent] = useState<string | null>(null)
  const [going, setGoing] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [canAgain, setCanAgain] = useState(false)
  const [devLink, setDevLink] = useState<string | null>(null)

  // `send again` only after a while: the first mail may be on its way.
  useEffect(() => {
    if (!sent) return
    setCanAgain(false)
    const t = setTimeout(() => setCanAgain(true), SEND_AGAIN_MS)
    return () => clearTimeout(t)
  }, [sent])

  const send = (to: string) => {
    if (!to.trim()) return setFailed('Type your email address.')
    setFailed(null)
    setGoing(true)
    sendLink(to, next)
      .then(async () => {
        setSent(to.trim())
        if (import.meta.env.DEV) setDevLink(await devSentLink(to.trim()))
      })
      .catch((e: Error) => setFailed(saysOf(e, 'The link couldn’t be sent. Try again.')?.message ?? null))
      .finally(() => setGoing(false))
  }

  const finish = (to: string) => {
    if (!to.trim()) return setFailed('Type your email address.')
    setFailed(null)
    setGoing(true)
    void finishLinkSignIn(to).finally(() => setGoing(false))
  }

  if (sent)
    return (
      <div className={styles.emailWay}>
        <p className={styles.said}>
          Check your inbox. We sent a link to <strong>{sent}</strong>: open it in this browser. Not
          there in a minute? Look in your spam or junk folder, or on Microsoft 365, in quarantine.
        </p>
        {devLink && (
          // Dev only: the emulators and the situations' stage mail nothing, so the link is shown here.
          <a className={styles.devLink} href={devLink}>
            the link (dev)
          </a>
        )}
        <ButtonGroup label="The link">
          <Button disabled={!canAgain} working={going} onClick={() => send(sent)}>
            send again
          </Button>
          <Button onClick={() => (setSent(null), setDevLink(null))}>
            use another address
          </Button>
        </ButtonGroup>
      </div>
    )

  return (
    <div className={styles.emailWay}>
      {asking && <p className={styles.said}>Which address was the link sent to?</p>}
      <span className={styles.mailRow}>
        <Field
          label="Your email address"
          look="plain"
          className={styles.mail}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={setEmail}
          onEnter={asking ? finish : send}
          onEscape={asking ? undefined : onBack}
          // Asked for (a link opened without its address), the field is what the page is for; else Google's comes first.
          autoFocus={asking}
        />
        <Button size="lg" tone={asking ? 'primary' : 'main'} working={going} ended={failed ? 'ill' : undefined} onClick={() => (asking ? finish(email) : send(email))}>
          {asking ? 'sign in' : 'send link'}
        </Button>
      </span>
      {onBack && !asking && (
        <Button className={styles.back} onClick={onBack}>
          back
        </Button>
      )}
      {failed && (
        <p className={styles.notice} role="alert">
          <span className={styles.warn}>!</span> {failed}
        </p>
      )}
    </div>
  )
}
