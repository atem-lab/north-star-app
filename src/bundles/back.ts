// A bundle's type put back as its file has it (D-538 phase 2 step 5, founder-bundle.md §4: `back to Sell's`): the
// change from what this workspace made of it to the file's, written as update_card_type's steps (field by field, by
// key), so what a dropped field or value held leaves every card in the same step, as any change does, and it is one
// undo step. What would be lost is said first. Pure.
import type { UpdateCardTypeArgs } from '../ops/cardTypes'
import { SAFE_TURNS, type CardTypeDoc, type OwnFieldKind, type StoredField } from '../model/ownTypes'

export type Back = {
  steps: Omit<UpdateCardTypeArgs, 'type'>
  // The fields that go, with what cards hold in them (a kind no safe turn reaches is made again, empty).
  drops: string[]
  // Abilities switched off with what cards hold of them: a status, a plan, a list's rows, members, must-haves.
  off: string[]
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
const OFF_SAID = { tested: 'their status and evidence', plan: 'their priority, impact and effort', holds: 'what they hold', judged: 'what they are judged on' } as const

// The steps of one set of fields (a type's, or its list's) from `was` to `file`.
function fieldSteps(was: readonly StoredField[], file: readonly StoredField[]) {
  const by = new Map(was.map((f) => [f.key, f]))
  const fileKeys = new Set(file.map((f) => f.key))
  const remade = file.filter((f) => {
    const w = by.get(f.key)
    return w && w.kind !== f.kind && !(SAFE_TURNS[w.kind as OwnFieldKind] ?? []).includes(f.kind as OwnFieldKind)
  })
  const drop = [...was.filter((f) => !fileKeys.has(f.key)), ...remade.map((f) => by.get(f.key)!)]
  const dropped = new Set(drop.map((f) => f.key))
  const kept = file.filter((f) => by.has(f.key) && !dropped.has(f.key))
  const rename = kept.filter((f) => by.get(f.key)!.label !== f.label).map((f) => ({ key: f.key, label: f.label }))
  const turn = kept.filter((f) => by.get(f.key)!.kind !== f.kind).map((f) => ({ key: f.key, kind: f.kind }))
  const choices = kept
    .filter((f) => f.options || by.get(f.key)!.options)
    .map((f) => {
      const had = by.get(f.key)!.options ?? []
      const want = f.options ?? []
      const add = want.filter((o) => !had.includes(o))
      const drop = had.filter((o) => !want.includes(o))
      return { key: f.key, add, drop, order: same([...had.filter((o) => !drop.includes(o)), ...add], want) ? undefined : [...want] }
    })
    .filter((c) => c.add.length || c.drop.length || c.order)
  const add = file.filter((f) => !by.has(f.key) || dropped.has(f.key))
  return { add, drop, rename, turn, choices }
}

export function stepsBack(doc: CardTypeDoc, file: CardTypeDoc): Back {
  const steps: Omit<UpdateCardTypeArgs, 'type'> = {}
  for (const k of ['name', 'tone'] as const) if (doc[k] !== file[k]) steps[k] = file[k]
  for (const k of ['plural', 'meaning'] as const) if ((doc[k] ?? '') !== (file[k] ?? '')) steps[k] = file[k] ?? ''
  if ((doc.icon ?? 'star') !== (file.icon ?? 'star')) steps.icon = file.icon ?? 'star'
  const off: string[] = []
  for (const k of ['holds', 'parts', 'plan', 'tested', 'judged'] as const)
    if (!!doc[k] !== !!file[k]) {
      steps[k] = !!file[k]
      if (doc[k] && k !== 'parts') off.push(OFF_SAID[k])
    }
  if (!!doc.face?.wide !== !!file.face?.wide) steps.wide = !!file.face?.wide
  if ((doc.role ?? null) !== (file.role ?? null)) steps.role = file.role ?? null

  const was = doc.fields ?? []
  const want = file.fields ?? []
  const f = fieldSteps(was, want)
  const look = (d: CardTypeDoc, key: string) => d.face?.looks?.[key]
  const group = (d: CardTypeDoc, key: string) => d.groups?.[key]
  if (f.add.length) steps.add = f.add.map((x) => ({ key: x.key, label: x.label, kind: x.kind, ...(x.options ? { options: [...x.options] } : {}), show: x.show ?? 'panel', ...(group(file, x.key) ? { group: group(file, x.key) } : {}), ...(look(file, x.key) ? { look: look(file, x.key) } : {}) }))
  if (f.drop.length) steps.drop = f.drop.map((x) => x.key)
  if (f.rename.length) steps.rename = f.rename
  if (f.turn.length) steps.turn = f.turn
  if (f.choices.length) steps.choices = f.choices.map((c) => ({ key: c.key, ...(c.add.length ? { add: c.add } : {}), ...(c.drop.length ? { drop: c.drop } : {}), ...(c.order ? { order: c.order } : {}) }))
  const dropped = new Set(steps.drop)
  const stays = want.filter((x) => was.some((w) => w.key === x.key) && !dropped.has(x.key))
  const place = stays
    .filter((x) => (was.find((w) => w.key === x.key)!.show ?? 'panel') !== (x.show ?? 'panel') || look(doc, x.key) !== look(file, x.key))
    .map((x) => ({ key: x.key, show: x.show ?? 'panel', look: look(file, x.key) ?? null }))
  if (place.length) steps.place = place
  const groups = stays.filter((x) => group(doc, x.key) !== group(file, x.key)).map((x) => ({ key: x.key, group: group(file, x.key) ?? null }))
  if (groups.length) steps.group = groups
  const order = want.map((x) => x.key)
  const now = [...was.filter((w) => !dropped.has(w.key)).map((w) => w.key), ...f.add.map((x) => x.key)]
  if (!same(order, now)) steps.order = order

  if (file.list && doc.list) {
    const l = file.list
    if (l.one !== doc.list.one || (l.many ?? '') !== (doc.list.many ?? '') || (l.groupBy ?? null) !== (doc.list.groupBy ?? null) || (l.compares ?? null) !== (doc.list.compares ?? null))
      steps.list = { one: l.one, many: l.many ?? '', groupBy: l.groupBy ?? null, compares: l.compares ?? null }
    const lf = fieldSteps(doc.list.fields ?? [], l.fields ?? [])
    const lsteps: NonNullable<UpdateCardTypeArgs['listFields']> = {}
    if (lf.add.length) lsteps.add = lf.add.map((x) => ({ key: x.key, label: x.label, kind: x.kind, ...(x.options ? { options: [...x.options] } : {}) }))
    if (lf.drop.length) lsteps.drop = lf.drop.map((x) => x.key)
    if (lf.rename.length) lsteps.rename = lf.rename
    if (lf.turn.length) lsteps.turn = lf.turn
    if (lf.choices.length) lsteps.choices = lf.choices.map((c) => ({ key: c.key, ...(c.add.length ? { add: c.add } : {}), ...(c.drop.length ? { drop: c.drop } : {}), ...(c.order ? { order: c.order } : {}) }))
    const ldropped = new Set(lsteps.drop)
    const lorder = (l.fields ?? []).map((x) => x.key)
    const lnow = [...(doc.list.fields ?? []).filter((w) => !ldropped.has(w.key)).map((w) => w.key), ...lf.add.map((x) => x.key)]
    if (!same(lorder, lnow)) lsteps.order = lorder
    if (Object.keys(lsteps).length) steps.listFields = lsteps
    f.drop.push(...lf.drop.map((x) => ({ ...x, label: `${doc.list!.one}: ${x.label}` })))
  } else if (file.list) {
    steps.list = { one: file.list.one, ...(file.list.many ? { many: file.list.many } : {}), ...(file.list.compares ? { compares: file.list.compares } : {}) }
    if (file.list.fields?.length) steps.listFields = { add: file.list.fields.map((x) => ({ key: x.key, label: x.label, kind: x.kind, ...(x.options ? { options: [...x.options] } : {}) })) }
  } else if (doc.list) {
    steps.list = null
    off.push(`their ${(doc.list.many ?? doc.list.one).toLowerCase()}`)
  }

  const links = file.links ?? []
  const set = links.filter((l) => !(doc.links ?? []).some((d) => same(d, l))).map((l) => ({ to: l.to, kind: l.kind, there: l.there ?? null, must: !!l.must }))
  const gone = (doc.links ?? []).filter((d) => !links.some((l) => l.to === d.to)).map((d) => d.to)
  if (set.length || gone.length) steps.links = { ...(set.length ? { set } : {}), ...(gone.length ? { drop: gone } : {}) }
  if (!same(doc.stage, file.stage)) steps.stage = file.stage ?? null
  if (!same(doc.counts, file.counts)) steps.counts = file.counts ?? null
  return { steps, drops: f.drop.map((x) => x.label), off }
}
