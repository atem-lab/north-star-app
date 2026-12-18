import { example } from '../../gallery/example'
import { SettingsButton } from './SettingsButton'

export default example({
  name: 'SettingsButton',
  place: 'overlays/settings',
  file: 'src/ui/patterns/SettingsButton.tsx',
  note: 'your square and the gear (D-175), Settings’ two ways in; the window is fetched the first time either is pressed, asked for ahead on hover (D-491)',
  states: {
    buttons: () => (
      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
        <SettingsButton />
      </div>
    ),
    'with badge': () => (
      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
        <SettingsButton workspace={() => null} workspaceName="Pazar" badge={2} />
      </div>
    ),
    'your square alone': { render: () => <SettingsButton gear={false} />, note: 'the phone’s bar (D-511): the gear in its menu' },
    'open: account': { render: () => <SettingsButton workspace={() => null} workspaceName="Pazar" />, setup: (c) => c.click('[aria-label^="Account"]'), note: 'the window over the gallery; Escape closes it' },
    'open: display': {
      render: () => <SettingsButton workspace={() => null} workspaceName="Pazar" />,
      setup: async (c) => {
        c.click('[aria-label^="Account"]')
        await c.wait(400)
        const b = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] nav button')].find((x) => x.textContent?.trim() === 'display')
        b?.click()
      },
    },
    'open: the agent': {
      render: () => <SettingsButton />,
      setup: async (c) => {
        c.click('[aria-label^="Account"]')
        await c.wait(400)
        const b = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] nav button')].find((x) => x.textContent?.trim() === 'the agent')
        b?.click()
      },
      note: 'this page’s code is fetched the first time it opens (D-451): soft lines until it is here, then it comes into focus; opened again it is simply there',
    },
  },
})
