// The workspaces page's later code (D-458, docs/specs/loads.md).
import { part } from '../../state/part'

// The onboarding's coach: the page shows without it.
export const coach = part('coach', 'after', () => import('../../onboarding/Coach'), { waits: { as: 'nothing' }, fails: 'nothing' })
// Importing a .zip: its reader (fflate) and the importer, on the click.
export const importing = part('importing', 'opened', () => Promise.all([import('../../data/importWorkspace'), import('../../io/bundle')]), {
  waits: { as: 'caller', says: 'the import’s line at the foot' },
  fails: { as: 'caller', says: 'that line stays and says why' },
})
