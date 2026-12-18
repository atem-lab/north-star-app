// What a link is to one of its two cards, in a word or two (D-516): as the type that draws it says it (`rests on`, and
// `features` from the idea's side; D-499's relations), else the kind's own words (`solves`, `solved by`).
import type { AnyType } from './cards'
import { findType } from './cardTypes'
import { FOR, linkBack, linkLabel, type Edge } from './edges'

export function linkWord(e: Pick<Edge, 'fromId' | 'fromType' | 'toType' | 'kind'>, cardId: string): string {
  const mine = e.fromId === cardId
  // Tagged for a customer reads the same whoever is tagged.
  if (e.kind === FOR) return mine ? linkLabel(e.kind) : linkBack(e.kind)
  const r = findType(e.fromType)?.relations.find((x) => x.kind === e.kind && x.to === (e.toType as AnyType))
  return (mine ? r?.here : r?.there)?.toLowerCase() ?? (mine ? linkLabel(e.kind) : linkBack(e.kind))
}
