// What an answer carries besides its words (D-535, docs/specs/agent-live.md §3): conventions the prompt asks for, read
// here and drawn by AgentLog, never shown as typed. A numbered finding names its card, so its number stands on the card
// too. `{data: why}`, `{links: why}`, `{web: why}` or `{guess: why}` at a line's end is how sure it is. `> words` lines at
// the very end are choices to press. A last `remember: words` line is something lasting it learned: the person is asked. Pure.
export type How = 'data' | 'links' | 'web' | 'guess'
export type Sure = { how: How; why: string }

const SURE = /\s*\{(data|links|web|guess)(?:\s*:\s*([^{}\n]*))?\}\s*[.]?\s*$/
// One still being written.
const HALF = /\s*\{[a-z]*(?::[^{}\n]*)?$/
export function howSureOf(line: string): { text: string; sure?: Sure } {
  const m = SURE.exec(line)
  if (m) return { text: line.slice(0, m.index), sure: { how: m[1] as How, why: (m[2] ?? '').trim() } }
  return { text: line.replace(HALF, '') }
}

const CHOICE = /^\s*>\s+(.+?)\s*$/
const LEARNED = /^\s*remember:\s+(.+?)\s*$/i
export function partsOf(text: string): { body: string; choices: string[]; learned?: string } {
  const lines = text.trimEnd().split('\n')
  const choices: string[] = []
  let learned: string | undefined
  while (lines.length) {
    const last = lines[lines.length - 1]
    const c = CHOICE.exec(last)
    const l = LEARNED.exec(last)
    if (c) choices.unshift(c[1])
    else if (l && !learned) learned = l[1]
    else if (last.trim()) break
    lines.pop()
  }
  return { body: lines.join('\n').trimEnd(), choices, ...(learned ? { learned } : {}) }
}

export const NUMBERED = /^\s*(\d{1,2})[.)]\s+/
// The numbered findings that name a card, by the first card each names.
export function numbered(text: string): { n: number; short: string; sure?: Sure }[] {
  const seen = new Set<string>()
  return text.split('\n').flatMap((l) => {
    const num = NUMBERED.exec(l)
    const short = num && /\bc\d+\b/.exec(l.slice(num[0].length))?.[0]
    if (!num || !short || seen.has(short)) return []
    seen.add(short)
    return [{ n: Number(num[1]), short, ...(howSureOf(l).sure ? { sure: howSureOf(l).sure } : {}) }]
  })
}
