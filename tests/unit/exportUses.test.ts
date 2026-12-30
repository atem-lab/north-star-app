// What a workspace is for travels with it (D-538 step 8): the file keeps `uses` as written, the import makes the new
// workspace with the use cases among them (importWorkspace: usesOf); a file without it tests an idea.
import { describe, expect, it } from 'vitest'
import { BUNDLE_COLLECTIONS, makeBundle, readBundle, zipBundle, type BundleCollection, type Raw } from '../../src/io/bundle'
import { usesOf } from '../../src/model/uses'

const empty = Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, []])) as unknown as Record<BundleCollection, Raw[]>
const roundTrip = async (workspace: { name: string; uses?: unknown }) => {
  const zip = zipBundle(makeBundle(workspace, empty, []))
  return (await readBundle(new File([await zip.arrayBuffer()], 'w.zip'))).workspace.uses
}

describe('what a workspace is for, exported and imported', () => {
  it('keeps `uses` through the zip as written; the import takes only use cases', async () => {
    expect(await roundTrip({ name: 'A', uses: ['sell'] })).toEqual(['sell'])
    expect(await roundTrip({ name: 'A', uses: [] })).toEqual([])
    expect(usesOf({ uses: await roundTrip({ name: 'A', uses: ['sell', 7, 'nonsense', 'sell'] }) })).toEqual(['sell'])
    // A workspace from before use cases writes none: it reads, and comes in, as testing an idea.
    expect(await roundTrip({ name: 'A' })).toBeUndefined()
    expect(usesOf({})).toEqual(['idea'])
  })
})
