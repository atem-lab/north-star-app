import { example } from '../../gallery/example'
import { SettingsTool } from './SettingsTool'
import { none } from '../../gallery/samples'


export default example({
  name: 'SettingsTool',
  place: 'hud/corner',
  file: 'src/ui/patterns/SettingsTool.tsx',
  note: 'the corner’s gear (D-175): cyan while settings are open, a cyan count of people waiting to join, on its bottom-right corner (a top one would cover your square above it)',
  states: {
    default: () => <SettingsTool open={false} onClick={none} />,
    open: () => <SettingsTool open onClick={none} />,
    'opening: the window on its way': { render: () => <SettingsTool open={false} working onClick={none} />, note: 'Settings’ window is fetched the first time it opens (D-491)' },
    'the window not fetched': { render: () => <SettingsTool open={false} ended="ill" onClick={none} />, note: 'its ring stays red; the foot says why' },
    'people waiting': () => <SettingsTool open={false} waiting={2} onClick={none} />,
    hover: { render: () => <span data-g="g"><SettingsTool open={false} onClick={none} /></span>, hover: '[data-g="g"] button' },
  },
})
