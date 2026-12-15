import { example } from '../../gallery/example'
import { useState } from 'react'
import { AccountPage, SettingsWindow } from './Settings'
import type { SettingsPage } from './SettingsButton'
import type { AuthUser } from '../../data/auth'

// The account page for people who sign in different ways (D-474).
const person = (more: Partial<AuthUser>): AuthUser => ({ id: 'demo', email: 'sam@example.com', name: 'Sam Kaya', photoURL: null, ways: ['google'], confirmed: true, ...more })
const account = (more: Partial<AuthUser>) => () => (
  <div style={{ width: 640 }}>
    <AccountPage user={person(more)} color="var(--accent-cyan)" />
  </div>
)

function Shown({ page: start }: { page: SettingsPage }) {
  const [page, setPage] = useState<SettingsPage>(start)
  const [open, setOpen] = useState(true)
  return open ? <SettingsWindow user={person({})} page={page} onPage={setPage} onClose={() => setOpen(false)} workspace={() => null} workspaceName="Pazar" badge={1} /> : null
}

export default example({
  name: 'Settings',
  place: 'overlays/settings',
  file: 'src/ui/patterns/Settings.tsx',
  note: 'the window from the gear or your square (D-097; its layout D-491): the paper head down the side with the pages, a line under one only when worth a glance; each page its title, what it is for, who it reaches, then SettingsForm’s rows; fetched when first opened',
  states: {
    'account: by Google': { render: account({}), note: 'how you sign in under your address; another way to add, those this build offers (here Google alone, so none)' },
    'account: by Microsoft, not confirmed': { render: account({ ways: ['microsoft'], confirmed: false }), note: 'Microsoft may leave the address not confirmed: `confirm it` mails a link (D-474)' },
    'account: by a link and Google': { render: account({ ways: ['email', 'google'] }), note: 'two ways into one account' },
    'the window: display': { render: () => <Shown page="display" />, size: 'full', note: 'the window drawn as the gear opens it, here on display' },
  },
})
