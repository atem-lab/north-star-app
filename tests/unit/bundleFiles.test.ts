// Files in an export (D-425): an image's or a PDF's bytes travel in the .zip under files/<id>/, never in workspace.json,
// and come back out; a file's document is cleaned to what the rules take, and refused when it names no file.
import { describe, expect, it } from 'vitest'
import { BUNDLE_COLLECTIONS, makeBundle, readBundle, zipBundle, type BundleCollection, type Raw } from '../../src/io/bundle'
import { cleanFileDocument, type Ids } from '../../src/model/clean'

const ids: Ids = { card: () => undefined, piece: () => undefined, doc: () => undefined, folder: (v) => (v === 'f1' ? 'F1' : undefined) }
const empty = Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, []])) as unknown as Record<BundleCollection, Raw[]>

describe('files in a bundle', () => {
  it('travel in the zip beside workspace.json and come back out', async () => {
    const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3])
    const doc = { id: 'd1', kind: 'image', title: 'Shelf', contentType: 'image/png', size: 7, file: 'files/d1/shelf.png' }
    const zip = zipBundle({ ...makeBundle({ name: 'Acme' }, empty, [doc]), files: { 'files/d1/shelf.png': png } })
    const back = await readBundle(new File([await zip.arrayBuffer()], 'acme.zip'))
    expect(back.files?.['files/d1/shelf.png']).toEqual(png)
    expect(back.documents[0]).toMatchObject({ id: 'd1', file: 'files/d1/shelf.png' })
    expect(JSON.stringify(back.documents)).not.toContain('137,80')
  })

  // D-538 phase 4 step 4.5: a file made before keeps Test an idea's six in their own collections; read, they are in
  // `cards` as kept, and an export keeps them there.
  it("an older file's six come back in cards; an export keeps every card there", async () => {
    const old = { ...makeBundle({ name: 'Old' }, empty, []), customers: [{ id: 'c1', pieceId: 'p', title: 'Shops', x: 0, y: 0, validation: 'testing' }], competitors: [{ id: 'k1', pieceId: 'p', name: 'Wolt', notes: 'n', regions: ['US'], x: 0, y: 0 }] }
    const back = await readBundle(new File([await zipBundle(old as never).arrayBuffer()], 'old.zip'))
    expect(back.cards).toEqual([
      { id: 'c1', type: 'customer', pieceId: 'p', title: 'Shops', x: 0, y: 0, values: { validation: 'testing' } },
      { id: 'k1', type: 'competitor', pieceId: 'p', title: 'Wolt', body: 'n', x: 0, y: 0, values: { regions: ['US'] } },
    ])
    expect(back).not.toHaveProperty('customers')
    const again = makeBundle({ name: 'New' }, { ...empty, cards: back.cards }, [])
    expect(again.cards).toEqual(back.cards)
  })

  it("a file's document keeps what the rules take", () => {
    const clean = cleanFileDocument(
      { id: 'd1', kind: 'pdf', title: ' Plan ', contentType: 'application/pdf', size: 2048, pages: 3, uid: 'someone', path: 'workspaces/x/documents/d1/plan.pdf', file: 'files/d1/plan.pdf', thumb: 'files/d1/thumb.webp', folderId: 'f1', shared: true, createdAt: 1, updatedAt: 2 },
      9,
      ids,
    )
    expect(clean).toMatchObject({ file: 'files/d1/plan.pdf', thumb: 'files/d1/thumb.webp', contentType: 'application/pdf' })
    expect(clean?.summary).toMatchObject({ kind: 'pdf', title: 'Plan', size: 2048, pages: 3, shared: true, folderId: 'F1' })
    expect(clean?.summary).not.toHaveProperty('uid')
    expect(clean?.summary).not.toHaveProperty('path')
  })

  it('a recording keeps what is said in it, in order, and nothing of how it was written', () => {
    const rec = { id: 'd1', kind: 'audio', title: 'Jana', contentType: 'audio/mp4', size: 7, words: 99, file: 'files/d1/jana.m4a' }
    const lines = [{ t: 12, text: 'Ten loaves.', extra: 1 }, { t: 0, text: 'We met Jana.' }, { t: 'x', text: 'no' }, { t: 30, text: '', failed: true }, { t: 40, text: '' }]
    const clean = cleanFileDocument({ ...rec, body: { lines, writing: { state: 'working' } } as never }, 9, ids)
    expect(clean?.body).toEqual({ lines: [{ t: 0, text: 'We met Jana.' }, { t: 12, text: 'Ten loaves.' }, { t: 30, text: '', failed: true }] })
    expect(clean?.summary.words).toBe(5)
    expect(cleanFileDocument(rec, 9, ids)?.summary).not.toHaveProperty('words')
  })

  it('refuses one that names no file, a wrong type or a path outside files/', () => {
    const base = { id: 'd1', kind: 'image', title: 'Shelf', contentType: 'image/png', size: 7 }
    expect(cleanFileDocument(base, 9, ids)).toBeNull()
    expect(cleanFileDocument({ ...base, file: '../etc/passwd' }, 9, ids)).toBeNull()
    expect(cleanFileDocument({ ...base, contentType: 'text/html', file: 'files/d1/a.html' }, 9, ids)).toBeNull()
    expect(cleanFileDocument({ ...base, kind: 'pdf', file: 'files/d1/shelf.png' }, 9, ids)).toBeNull()
  })
})
