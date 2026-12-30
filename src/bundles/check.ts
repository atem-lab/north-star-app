// A bundle checked (D-538, founder-bundle.md §5): what is wrong with one, said plainly, never mended quietly. Apart from
// format.ts so what reads a bundle at run time doesn't bring the cleaner with it; the tests run it on North Star's four,
// and anything that brings a bundle from outside (phase 5) runs it first.
import { cleanCardType } from '../model/clean'
import { OWN_TYPE_ID_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPES_PER_BATCH } from '../model/limits'
import { BUNDLE_ID, BUNDLE_VERSION_FORM } from '../model/installed'
import type { CardTypeDoc } from '../model/ownTypes'
import { appTypes, BUNDLE_OWNERS, typeDocsOf, type BundleData } from './format'
import { SKILL_METHODS, SKILL_REACH, SKILL_READS, type BundleSkills } from './skills'
import { SETUP_KINDS } from './setups'
import { SCALES } from '../model/scales'
import { CELL_KINDS, OWN_KINDS, UNFOLDS } from '../model/shapes'

// As many setups as a bundle may bring.
const SETUPS_MAX = 12

const KEY = new RegExp(`^[a-z][a-z0-9-]{0,${OWN_TYPE_ID_MAX - 'ct-'.length - 1}}$`)
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, max: number) => typeof v === 'string' && v.trim() !== '' && v.length <= max

// Its setups (step 6, setups.ts): each a key, a kind, a name and a hint, and its shape, every type it names one the
// bundle reaches; nothing else.
function checkSetups(raw: unknown, named: (k: unknown, where: string) => unknown, said: (ok: boolean, what: string) => unknown) {
  if (raw === undefined) return
  if (!Array.isArray(raw) || raw.length > SETUPS_MAX) return void said(false, `setups is a list of at most ${SETUPS_MAX}`)
  const seen = new Set<string>()
  const scale = (v: unknown, where: string) => said(SCALES.some((x) => x.key === v), `${where}'s scale is one of ${SCALES.map((x) => x.key).join(', ')}`)
  const names = (v: unknown) => v === undefined || (Array.isArray(v) && v.length <= 12 && v.every((n) => text(n, OWN_TYPE_NAME_MAX)))
  raw.forEach((x, i) => {
    const where = `setup ${i + 1}`
    if (!isObj(x)) return void said(false, `${where} is an object`)
    const kind = x.kind as string
    said(typeof x.key === 'string' && KEY.test(x.key), `${where}'s key is a short name in small letters, digits and dashes`)
    said((SETUP_KINDS as readonly string[]).includes(kind), `${where}'s kind is one of ${SETUP_KINDS.join(', ')}`)
    said(text(x.name, OWN_TYPE_NAME_MAX) && text(x.hint, OWN_TYPE_MEANING_MAX), `${where} has a name and a hint`)
    said(!seen.has(`${kind}/${String(x.key)}`), `${where}'s key is another ${kind}'s too`)
    seen.add(`${kind}/${String(x.key)}`)
    for (const k of Object.keys(x)) said(['key', 'kind', 'name', 'hint', kind].includes(k), `${where}: "${k}" is not part of a ${kind}`)
    const d = x[kind]
    if (!isObj(d)) return void said(false, `${where} has its ${kind}`)
    if (kind === 'matrix') {
      for (const side of ['rows', 'cols'] as const) {
        const a = d[side]
        if (!isObj(a)) {
          said(false, `${where}'s ${side} is an axis`)
          continue
        }
        if (a.type !== undefined) named(a.type, `${where}'s ${side}`)
        said(a.type !== undefined || (Array.isArray(a.names) && a.names.length > 0), `${where}'s ${side} is a type or names`)
        said(names(a.names) && (a.noun === undefined || text(a.noun, OWN_TYPE_NAME_MAX)) && (a.unfold === undefined || (UNFOLDS as readonly unknown[]).includes(a.unfold)), `${where}'s ${side} names, noun or unfold`)
      }
      said((CELL_KINDS as readonly unknown[]).includes(d.cell), `${where}'s cells are one of ${CELL_KINDS.join(', ')}`)
      scale(d.scale, where)
    } else if (kind === 'table') {
      const types = Array.isArray(d.types) ? d.types : []
      said(types.length > 0, `${where} lists the types of its rows`)
      for (const t of types) named(t, where)
      const cols = Array.isArray(d.cols) ? d.cols : []
      said(cols.length > 0 && cols.length <= 12, `${where} has 1–12 columns`)
      for (const c of cols) {
        if (!isObj(c)) {
          said(false, `${where}'s columns are objects`)
          continue
        }
        if (typeof c.field === 'string' && c.field.includes(':')) named(c.field.split(':')[0], `${where}'s column`)
        said(typeof c.field === 'string' || (text(c.name, OWN_TYPE_NAME_MAX) && (OWN_KINDS as readonly unknown[]).includes(c.kind)), `${where}'s column is a field, or a name and a kind`)
        if (c.scale !== undefined) scale(c.scale, where)
      }
    } else if (kind === 'deck') {
      const types = Array.isArray(d.types) ? d.types : []
      said(types.length > 0, `${where} lists the types of its cards`)
      for (const t of types) named(t, where)
      said(typeof d.colField === 'string' && (d.rowField === undefined || typeof d.rowField === 'string'), `${where} names the field of its columns`)
    }
  })
}

// Its words (step 7): a term, its other forms, and what it means in one short line, as the lessons' glossary
// (onboarding/glossary.ts) shows it on hover. A form is whole words, found in any case; each once in the bundle.
const WORDS_MAX = 12
const WORD_FORMS_MAX = 4
const MEANS_WORDS_MAX = 20
const FORM = /^[\p{L}\p{N}][\p{L}\p{N} '’-]*$/u
function checkWords(raw: unknown, said: (ok: boolean, what: string) => unknown) {
  if (raw === undefined) return
  if (!Array.isArray(raw) || raw.length > WORDS_MAX) return void said(false, `words is a list of at most ${WORDS_MAX}`)
  const seen = new Set<string>()
  raw.forEach((w, i) => {
    const where = isObj(w) && typeof w.term === 'string' ? `the word ${w.term}` : `word ${i + 1}`
    if (!isObj(w)) return void said(false, `${where} is an object`)
    for (const k of Object.keys(w)) said(['term', 'forms', 'means'].includes(k), `${where} has "${k}", which a word hasn't`)
    const forms = [w.term, ...(w.forms === undefined ? [] : Array.isArray(w.forms) && w.forms.length <= WORD_FORMS_MAX ? w.forms : [null])]
    for (const f of forms) {
      const ok = text(f, OWN_TYPE_NAME_MAX) && FORM.test(f as string)
      said(ok, `${where}'s forms are 1–${OWN_TYPE_NAME_MAX} letters of whole words, at most ${WORD_FORMS_MAX} besides the term`)
      if (!ok) continue
      const low = (f as string).toLowerCase()
      said(!seen.has(low), `${f} is said twice in its words`)
      seen.add(low)
    }
    said(text(w.means, OWN_TYPE_MEANING_MAX) && (w.means as string).trim().split(/\s+/).length <= MEANS_WORDS_MAX, `${where} means something in one line of at most ${MEANS_WORDS_MAX} words`)
  })
}

// What is wrong with a bundle, said plainly; none, it is whole. `others`: the bundles it may need, by id, with their
// keys. A type is held to the card types' cleaner: anything the cleaner would drop or change is a problem, never
// fixed quietly.
export function checkBundle(raw: unknown, others: ReadonlyMap<string, readonly string[]> = new Map()): { bundle: BundleData | null; problems: string[] } {
  const problems: string[] = []
  if (!isObj(raw)) return { bundle: null, problems: ['a bundle is an object'] }
  const said = (ok: boolean, what: string) => ok || problems.push(what)
  const known = new Set(['id', 'version', 'owner', 'name', 'line', 'needs', 'app', 'types', 'words', 'setups'])
  for (const k of Object.keys(raw)) said(known.has(k), `"${k}" is not part of a bundle`)
  said(typeof raw.id === 'string' && BUNDLE_ID.test(raw.id), 'its id is a short name in small letters, digits and dashes')
  said(typeof raw.version === 'string' && BUNDLE_VERSION_FORM.test(raw.version), 'its version is two numbers, as 1.0')
  said((BUNDLE_OWNERS as readonly unknown[]).includes(raw.owner), `its owner is one of ${BUNDLE_OWNERS.join(', ')}`)
  said(text(raw.name, OWN_TYPE_NAME_MAX), `its name is 1–${OWN_TYPE_NAME_MAX} letters`)
  said(text(raw.line, OWN_TYPE_MEANING_MAX), `its line is 1–${OWN_TYPE_MEANING_MAX} letters`)
  const needs = raw.needs === undefined ? [] : raw.needs
  if (!Array.isArray(needs) || needs.some((n) => typeof n !== 'string' || n === raw.id)) problems.push('needs lists other bundles by id')
  const needed = Array.isArray(needs) ? needs.filter((n): n is string => typeof n === 'string') : []
  for (const n of needed) said(others.has(n), `it needs ${n}, which isn't a bundle here`)
  const app = raw.app === undefined ? [] : raw.app
  if (!Array.isArray(app) || app.some((a) => !appTypes().includes(a as string)) || new Set(app).size !== app.length)
    problems.push(`app lists the app's own types, each once: ${appTypes().join(', ')}`)
  const types = Array.isArray(raw.types) ? raw.types : null
  if (!types) problems.push('types is a list')
  else said(types.length + (Array.isArray(app) ? app.length : 0) > 0 && types.length <= OWN_TYPES_PER_BATCH, `a bundle has 1–${OWN_TYPES_PER_BATCH} types`)
  checkWords(raw.words, said)
  if (!types) return { bundle: null, problems }

  // The keys a type here may name: its own, the app's six it is, and those of what it needs (with the six they are).
  const keys = types.map((t) => (isObj(t) ? t.key : undefined))
  const own = keys.filter((k): k is string => typeof k === 'string')
  keys.forEach((k, i) =>
    said(
      typeof k === 'string' && KEY.test(k) && !appTypes().includes(k as string),
      `type ${i + 1}'s key is a short name in small letters, digits and dashes, not one of the app's types`,
    ),
  )
  said(new Set(own).size === own.length, 'each type has a key of its own')
  const reach = new Set<string>([...own, ...(Array.isArray(app) ? app : []), ...needed.flatMap((n) => others.get(n) ?? [])])
  const named = (k: unknown, where: string) =>
    said(typeof k === 'string' && reach.has(k), `${where} names ${String(k)}, which is not a type of this bundle or of one it needs`)
  for (const t of types) {
    if (!isObj(t) || typeof t.key !== 'string') continue
    for (const l of Array.isArray(t.links) ? t.links : []) named(isObj(l) ? l.to : l, `${t.key}'s link`)
    for (const c of Array.isArray(t.counts) ? t.counts : []) if (isObj(c) && c.of !== undefined) named(c.of, `${t.key}'s count`)
    if (isObj(t.list) && t.list.compares !== undefined) named(t.list.compares, `${t.key}'s list`)
    if (isObj(t) && 'id' in t) problems.push(`${t.key} has an id: a bundle's types have keys`)
  }
  checkSetups(raw.setups, named, said)
  if (problems.length) return { bundle: null, problems }

  const bundle = raw as unknown as BundleData
  // Each type as the cleaner keeps it: what it drops or changes is wrong in the bundle.
  for (const doc of typeDocsOf(bundle)) {
    const kept = cleanCardType(doc, 0)
    const { createdAt: _at, ...clean } = kept ?? {}
    if (!kept) problems.push(`${doc.name ?? doc.id} is not a card type: a name, one of the colours, an id`)
    else
      for (const k of new Set([...Object.keys(doc), ...Object.keys(clean)]))
        if (k !== 'id' && k !== 'bundle' && JSON.stringify(doc[k as keyof CardTypeDoc]) !== JSON.stringify(clean[k as keyof typeof clean]))
          problems.push(`${doc.name}'s ${k} is not as a card type keeps it`)
  }
  return problems.length ? { bundle: null, problems } : { bundle, problems }
}

// The app's six a bundle is, written as its types in a file of their own (D-538 phase 4 step 2, `<id>.types.json`:
// Test an idea's), kept out of the bundle's file, which loads right after the first screen: each held to the card
// types' cleaner as a bundle's type is (with an id of its own until step 3 lets them keep theirs), one for each of the
// six the bundle is (`app`), in its order, each link to another of them.
export function checkAppTypes(raw: unknown, bundle: Pick<BundleData, 'id' | 'app'>): string[] {
  const problems: string[] = []
  const said = (ok: boolean, what: string) => ok || problems.push(what)
  if (!isObj(raw)) return ['its types are an object']
  for (const k of Object.keys(raw)) said(k === 'bundle' || k === 'types', `"${k}" is not part of a bundle's types`)
  said(raw.bundle === bundle.id, `its types say they are ${String(raw.bundle)}'s, not ${bundle.id}'s`)
  const types = Array.isArray(raw.types) ? raw.types.filter(isObj) : []
  const keys = types.map((t) => t.key)
  said(JSON.stringify(keys) === JSON.stringify(bundle.app ?? []), `its types are the app's six it is, in order: ${(bundle.app ?? []).join(', ')}`)
  for (const t of types) {
    const { key, ...rest } = t
    for (const l of Array.isArray(t.links) ? t.links : []) said(isObj(l) && keys.includes(l.to), `${String(key)}'s link names a type that is not one of them`)
    const doc = { ...rest, id: `ct-${String(key)}`, bundle: bundle.id } as unknown as CardTypeDoc
    const kept = cleanCardType(doc, 0)
    const { createdAt: _at, ...clean } = kept ?? {}
    if (!kept) problems.push(`${String(key)} is not a card type: a name, one of the colours`)
    else
      for (const k of new Set([...Object.keys(doc), ...Object.keys(clean)]))
        if (k !== 'id' && k !== 'bundle' && JSON.stringify(doc[k as keyof CardTypeDoc]) !== JSON.stringify(clean[k as keyof typeof clean])) problems.push(`${String(key)}'s ${k} is not as a card type keeps it`)
  }
  return problems
}

// A bundle's skills (phase 3, its `<id>.skills.json`): each a name of its own (never one of `taken`: the app's and
// other bundles'), what it is for, its steps, the app's methods it loads and the tools it names, nothing else. A guide
// is text the agent follows, so its size is held as a type's is.
const SKILLS_MAX = 12
const SKILL_STEPS_MAX = 8
const SKILL_STEP_MAX = 700
const SKILL_NAME = /^[a-z][a-z-]{1,23}$/
const SKILL_KEYS = ['name', 'summary', 'usage', 'when', 'steps', 'methods', 'tools', 'plan', 'follows', 'makes']
const SKILL_TOOLS = new Set<string>([...Object.keys(SKILL_REACH), ...SKILL_READS])
export function checkSkills(raw: unknown, bundle: string, taken: ReadonlySet<string> = new Set()): { skills: BundleSkills | null; problems: string[] } {
  const problems: string[] = []
  const said = (ok: boolean, what: string) => ok || problems.push(what)
  if (!isObj(raw)) return { skills: null, problems: ['a bundle\'s skills are an object'] }
  for (const k of Object.keys(raw)) said(k === 'bundle' || k === 'skills', `"${k}" is not part of a bundle's skills`)
  said(raw.bundle === bundle, `its skills say they are ${String(raw.bundle)}'s, not ${bundle}'s`)
  const list = raw.skills
  if (!Array.isArray(list) || list.length > SKILLS_MAX) return { skills: null, problems: [...problems, `skills is a list of at most ${SKILLS_MAX}`] }
  const seen = new Set<string>()
  list.forEach((s, i) => {
    const where = isObj(s) && typeof s.name === 'string' ? `/${s.name}` : `skill ${i + 1}`
    if (!isObj(s)) return void said(false, `${where} is an object`)
    for (const k of Object.keys(s)) said(SKILL_KEYS.includes(k), `${where} has "${k}", which a skill hasn't`)
    const name = typeof s.name === 'string' ? s.name : ''
    said(SKILL_NAME.test(name), `${where}'s name is 2–24 small letters and dashes`)
    said(!taken.has(name) && !seen.has(name), `${where} is a skill's name already`)
    seen.add(name)
    said(text(s.summary, 100), `${where}'s summary is one line of at most 100 letters`)
    said(s.usage === undefined || text(s.usage, 40), `${where}'s usage is at most 40 letters`)
    said(text(s.when, 400), `${where}'s when is at most 400 letters`)
    said(Array.isArray(s.steps) && s.steps.length > 0 && s.steps.length <= SKILL_STEPS_MAX && s.steps.every((x) => text(x, SKILL_STEP_MAX)), `${where} has 1–${SKILL_STEPS_MAX} steps of at most ${SKILL_STEP_MAX} letters`)
    said(s.methods === undefined || (Array.isArray(s.methods) && s.methods.every((m) => (SKILL_METHODS as readonly unknown[]).includes(m))), `${where}'s methods are the app's: ${SKILL_METHODS.join(', ')}`)
    said(s.tools === undefined || (Array.isArray(s.tools) && s.tools.every((t) => typeof t === 'string' && SKILL_TOOLS.has(t)) && new Set(s.tools).size === s.tools.length), `${where} names tools of the agent's, each once`)
    for (const k of ['plan', 'follows'] as const) said(s[k] === undefined || s[k] === true, `${where}'s ${k} is true or left out`)
    said(s.makes === undefined || s.makes === 'document', `${where} makes a document or nothing`)
  })
  return problems.length ? { skills: null, problems } : { skills: raw as unknown as BundleSkills, problems }
}
