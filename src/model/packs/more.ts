// What's in each bundle past the Founder bundle's six (D-522, D-538): the types of North Star's bundles, read from their
// data files (src/bundles/) as a workspace stores them, so a type brought from one is a type of its own there. Small
// on purpose: few fields, at most two on the face, each saying what it is so the agent can use it; links to each other
// or to the six; each says where its cards are (a stage, D-536) and what it counts.
import { typeDocsOf } from '../../bundles/format'
import { NORTH_STAR_BUNDLES } from '../../bundles'
import type { CardTypeDoc } from '../ownTypes'
import { PACKS, type PackId } from './index'

const typesOf = (id: PackId) => typeDocsOf(NORTH_STAR_BUNDLES.find((b) => b.id === id)!)
export const PACK_TYPES = Object.fromEntries(PACKS.map((p) => [p.id, typesOf(p.id)])) as unknown as Record<PackId, readonly CardTypeDoc[]>
