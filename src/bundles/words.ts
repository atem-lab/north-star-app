// A bundle's words (D-538 step 7, docs/specs/founder-bundle.md): the terms its file writes (`words`), with what each
// means. While it is installed they join the app's own words: a lesson colours them with their meaning on hover
// (onboarding/glossary.ts, read in the lesson player, a part), and the agent's map lists them (agent/read/map.ts). The
// app's words stay the app's: a form both have is the app's. Read where they are used, never on the first screen.
// Only each file's id, name and words are taken (named imports, so the build leaves its types out): the agent's map is
// in the workspace's code, where the whole files would add 2 KB. tests/unit/bundleWords.test.ts holds this list to
// the bundles' own (index.ts).
import type { Term } from '../onboarding/glossary'
import type { BundleWord } from './format'
import { id as founderId, name as founderName, words as founderWords } from './founder.json'
import { id as productId, name as productName, words as productWords } from './product.json'
import { id as researchId, name as researchName, words as researchWords } from './research.json'
import { id as salesId, name as salesName, words as salesWords } from './sales.json'

type Worded = { id: string; name: string; words?: readonly BundleWord[] }
export const WORDED: readonly Worded[] = [
  { id: founderId, name: founderName, words: founderWords },
  { id: productId, name: productName, words: productWords },
  { id: researchId, name: researchName, words: researchWords },
  { id: salesId, name: salesName, words: salesWords },
]

const SAME = new Map<string, readonly Term[]>()

// The words of the bundles installed, in the bundles' order: the same array while the same bundles are here, so the
// glossary builds its finder once.
export function bundleTerms(installed: Iterable<string>): readonly Term[] {
  const ids = new Set(installed)
  const here = WORDED.filter((b) => ids.has(b.id))
  const key = here.map((b) => b.id).join(' ')
  let out = SAME.get(key)
  if (!out) {
    out = here.flatMap((b) => (b.words ?? []).map((w) => ({ id: `${b.id}:${w.term.toLowerCase()}`, forms: [w.term, ...(w.forms ?? [])], meaning: w.means })))
    SAME.set(key, out)
  }
  return out
}

// The agent's map: what the bundles here mean by their words, each on a line, its bundle named.
export function wordsBlock(installed: Iterable<string>): string[] {
  const here = new Set(installed)
  const lines = WORDED.filter((b) => here.has(b.id)).flatMap((b) => (b.words ?? []).map((w) => `- ${w.term} (${b.name}): ${w.means}`))
  return lines.length ? ["Words of the bundles here, as this workspace means them (read a person's word this way unless they say otherwise):", ...lines] : []
}
