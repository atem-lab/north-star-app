import { example } from '../../../gallery/example'
import { onCanvas, PAZAR } from '../../../gallery/canvas'
import { WID } from '../../../demo/fixtures/pazar'
import { memory } from '../../../memory/memory'
import type { WrittenOut } from '../../../model/writeOut'
import { mediaWorld, plantMedia } from './Pins.gallery'
import { goToMoment } from './playing'

const LINES = [
  'We met Jana at her stall on the market, a little after noon.',
  'I bake at four. By noon I know whether it was a good day.',
  'What do you do with what is left over? I throw it away. Ten loaves, most days.',
  'Her neighbour does the same: nobody on the market knows how many to bake.',
  'If somebody told you the evening before, would you pay for that?',
  'Twenty euros a month? At once. The flour alone costs me more than that.',
  'She would want it on her phone, she has no computer at the stall.',
  'Mondays are the worst. After a holiday she guesses, and she guesses wrong.',
  'We promised to come back with a first version after the holidays.',
  'She knows three more bakers who would try it.',
].map((text, i) => ({ t: i * 23, text }))
const AT = { run: 'r', by: 'u-alice', at: 0, updatedAt: 0, done: 10, total: 10 }
// The recording's page in focus, with what its content holds.
const page = (body: WrittenOut | null, note?: string, more?: () => void) =>
  onCanvas({
    only: ['p-rec'],
    change: mediaWorld(),
    focus: 'p-rec',
    note,
    then: () => {
      plantMedia()
      const at = `workspaces/${WID}/documents/doc-rec/content/body`
      if (body) memory.docs.set(at, { ...body, ...(body.writing && { writing: { ...body.writing, updatedAt: Date.now() } }) })
      else memory.docs.delete(at)
      memory.changed()
      more?.()
    },
  })

export default example({
  name: 'What is said',
  place: 'panels/frame',
  file: 'src/views/workspace/documents/Words.tsx',
  note: `a recording written out, in its page (D-521), in ${PAZAR.workspace.name}`,
  states: {
    'not written out': page(null, '`write it out` says what it costs and who pays before anything is sent'),
    'being written': page({ lines: LINES.slice(0, 4), writing: { ...AT, state: 'working', done: 4 } }),
    written: page({ lines: LINES, writing: { ...AT, state: 'done' } }, 'the line being said lit; a press on one plays from there', () => goToMoment({ ...PAZAR.documents[0], id: 'doc-rec' }, 50)),
    'a part missing': page({ lines: LINES.map((l, i) => (i === 2 ? { ...l, text: '', failed: true as const } : l)), writing: { ...AT, state: 'done' } }),
    'it failed': page({ lines: LINES.slice(0, 2), writing: { ...AT, state: 'failed', done: 2, why: 'The key’s OpenAI account has no credit left.' } }),
    'nothing said': page({ lines: [], writing: { ...AT, state: 'done', why: 'Nothing is said in it.' } }),
  },
})
