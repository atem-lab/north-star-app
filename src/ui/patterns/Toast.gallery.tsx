import { example, type GalleryCtx } from '../../gallery/example'
import { useHistory } from '../../data/history'
import { useWork, type Job } from '../../state/work'
import { Toast } from './Toast'

const say = (text: string, action?: string) => (_c: GalleryCtx) => (useWork.setState({ jobs: [] }), useHistory.getState().say(text, action ? { label: action, run: () => {} } : undefined))
const work = (jobs: Omit<Job, 'id'>[]) => (_c: GalleryCtx) => useWork.setState({ jobs: jobs.map((j, i) => ({ ...j, id: i + 1 })) })

export default example({
  name: 'Toast',
  place: 'feedback/notices',
  file: 'src/ui/patterns/Toast.tsx',
  note: 'bottom centre, 2.6 s (6 s with an action); \\ shows it again. The same place holds work going on in the background (D-453): a line each, the light round it, and how it ended',
  states: {
    done: { size: 'full', render: () => <Toast />, setup: say('Deleted 3 cards') },
    'with action': { size: 'full', render: () => <Toast />, setup: say('Moved Rivals to Research', 'go there') },
    'work going on': { size: 'full', render: () => <Toast />, setup: work([{ says: 'Sending 3 files', done: 1, of: 3 }]) },
    'two things at once': { size: 'full', render: () => <Toast />, setup: work([{ says: 'Sending 3 files', done: 2, of: 3 }, { says: 'Packing Lunchpost' }]) },
    'it went well': { size: 'full', render: () => <Toast />, setup: work([{ says: '3 files are in', ended: 'well' }]) },
    'it did not': { size: 'full', render: () => <Toast />, setup: work([{ says: '2 of 3 files are in', ended: 'ill', why: 'interviews.pdf: too big' }]) },
    'done while a failure stands': { size: 'full', render: () => <Toast />, setup: (c) => (work([{ says: 'Not sent', ended: 'ill', why: 'interviews.pdf: too big' }])(c), useHistory.getState().say('Address copied')) },
    long: { size: 'full', render: () => <Toast />, setup: say('Undid: put “Lunch near the office is expensive and samey” on Pazar and Rivals') },
  },
})
