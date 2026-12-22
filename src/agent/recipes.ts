// What the agent knows and the ways of working it was taught (D-535): both live in the workspace's agent notes
// (model/notes.ts), plain lines anyone here can read and change, so nothing it knows is hidden. A recipe is a line under
// `## Recipes`, `- **its name**: what to do`; everything else in a list is something it knows. Pure.
import { NOTES_TITLE } from '../model/notes'
import { flat } from '../model/words'

const HEAD = '## Recipes'
export type Recipe = { name: string; steps: string }
const ITEM = /^\s*[-*]\s+(.+)$/
const RECIPE = /^\*\*(.+?)\*\*:?\s*(.*)$/

function split(text: string) {
  const lines = text.split('\n')
  const at = lines.findIndex((l) => l.trim().toLowerCase() === HEAD.toLowerCase())
  if (at < 0) return { lines, from: lines.length, to: lines.length }
  const next = lines.findIndex((l, i) => i > at && /^#{1,2}\s/.test(l))
  return { lines, from: at, to: next < 0 ? lines.length : next }
}

export function recipesOf(text: string | null): Recipe[] {
  if (!text) return []
  const { lines, from, to } = split(text)
  return lines.slice(from, to).flatMap((l) => {
    const m = RECIPE.exec(ITEM.exec(l)?.[1] ?? '')
    return m ? [{ name: m[1].trim(), steps: m[2].trim() }] : []
  })
}
// What it knows: every other list line, as written.
export function knownOf(text: string | null): string[] {
  if (!text) return []
  const { lines, from, to } = split(text)
  return lines.flatMap((l, i) => (i >= from && i < to ? [] : (ITEM.exec(l)?.[1] ?? '').trim() || []))
}

const base = (text: string | null) => (text?.trim() ? text.trimEnd() : `# ${NOTES_TITLE}`)
export function withKnown(text: string | null, line: string): string {
  const { lines, from } = split(base(text))
  const said = `- ${flat(line)}`
  const before = lines.slice(0, from)
  while (before.length && !before[before.length - 1].trim()) before.pop()
  const gap = ITEM.test(before[before.length - 1] ?? '') ? [] : ['']
  return [...before, ...gap, said, ...(from < lines.length ? ['', ...lines.slice(from)] : [])].join('\n')
}
export function withRecipe(text: string | null, r: Recipe): string {
  const made = `- **${flat(r.name).replace(/\*/g, '')}**: ${flat(r.steps)}`
  const { lines, from, to } = split(base(text))
  if (from >= lines.length) return [...lines, '', HEAD, '', made].join('\n')
  const own = lines.slice(from, to)
  while (own.length && !own[own.length - 1].trim()) own.pop()
  return [...lines.slice(0, from), ...own, ...(own.length === 1 ? [''] : []), made, ...(to < lines.length ? ['', ...lines.slice(to)] : [])].join('\n')
}
// A line forgotten: the first list line that says this.
export function without(text: string, line: string): string {
  const lines = text.split('\n')
  const at = lines.findIndex((l) => (ITEM.exec(l)?.[1] ?? '').trim() === line)
  return at < 0 ? text : lines.filter((_, i) => i !== at).join('\n')
}
export const recipeLine = (r: Recipe) => `**${r.name}**: ${r.steps}`
