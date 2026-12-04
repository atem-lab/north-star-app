// A workspace's later code (D-458, docs/specs/loads.md).
import { part } from '../../../state/part'

// Exporting: reading the whole workspace again and packing it (fflate), on the click. Few ever export, so it does not
// come with every workspace.
export const exporting = part('exporting', 'opened', async () => {
  const [{ exportWorkspace }, { download, fileSlug, zipBundle }] = await Promise.all([import('../../../data/exportWorkspace'), import('../../../io/bundle')])
  return { exportWorkspace, download, fileSlug, zipBundle }
}, {
  waits: { as: 'caller', says: 'the export button at work, and its line at the foot' },
  fails: { as: 'caller', says: 'the button’s red ring and the line under it say why' },
})
