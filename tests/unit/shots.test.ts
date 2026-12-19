// A site's pictures (D-524): what may be asked of the server, by whom, and which picture a link shows.
import { describe, expect, it } from 'vitest'
import { readPicture, readShotAsk, refusalOf, ShotError } from '../../functions/src/shots'
import { cleanLinkDocument } from '../../src/model/clean'
import { linkBody, mayShoot, newestShot, shotDays, shotPicture, SHOT_WORDS_MAX, SHOTS_MAX, shotType, topOf, wordsChanged, type Shot } from '../../src/model/shots'

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64')
const own = (extra = {}) => ({ wid: 'w1', docId: 'd1', do: 'own', picture: PNG, thumb: PNG, width: 1440, height: 900, ...extra })

describe('what may be asked', () => {
  it('a picture taken, one’s own put, one deleted', () => {
    expect(readShotAsk({ wid: 'w1', docId: 'd1', do: 'take' })).toEqual({ wid: 'w1', docId: 'd1', do: 'take' })
    expect(readShotAsk({ wid: 'w1', docId: 'd1', do: 'drop', shot: 's1' })).toEqual({ wid: 'w1', docId: 'd1', do: 'drop', shot: 's1' })
    expect(readShotAsk(own({ words: 'made up', covered: true }))).toMatchObject({ picture: { type: 'image/png', ext: 'png', width: 1440, height: 900, words: '', covered: false } })
  })
  it('nothing else', () => {
    for (const bad of [null, {}, { wid: 'a/b', docId: 'd1', do: 'take' }, { wid: 'w1', docId: '../x', do: 'take' }, { wid: 'w1', docId: 'd1', do: 'drop' }, { wid: 'w1', docId: 'd1', do: 'drop', shot: 'a/b' }, { wid: 'w1', docId: 'd1', do: 'x' }, own({ width: 0 }), own({ height: 8001 }), own({ width: 1.5 }), own({ picture: Buffer.from('<svg onload="x">').toString('base64') }), own({ thumb: undefined }), own({ picture: 'A'.repeat(5_000_000) }), own({ picture: Buffer.from('GIF89a..........').toString('base64') })])
      expect(() => readShotAsk(bad), JSON.stringify(bad)?.slice(0, 90)).toThrow(ShotError)
  })
  it('checks what the browser gives back as it would a stranger’s', () => {
    expect(readPicture(own({ words: 'x'.repeat(30_000), covered: 'yes' }))).toMatchObject({ words: 'x'.repeat(SHOT_WORDS_MAX), covered: false })
    expect(refusalOf('refused')).toBe('This site doesn’t let its picture be taken.')
    for (const odd of ['constructorx', undefined, 7, '<b>']) expect(refusalOf(odd)).toBe('The picture couldn’t be taken. Try again.')
  })
  it('its author, or an owner or editor once it’s shared; never a viewer', () => {
    expect(mayShoot('a', 'editor', { uid: 'a', shared: false })).toBe(true)
    expect(mayShoot('b', 'owner', { uid: 'a', shared: false })).toBe(false)
    expect(mayShoot('b', 'editor', { uid: 'a', shared: true })).toBe(true)
    expect(mayShoot(undefined, 'owner', { shared: true })).toBe(false)
    for (const role of ['viewer', undefined]) expect(mayShoot('a', role, { uid: 'a', shared: true })).toBe(false)
  })
})

const shot = (id: string, at: number, extra = {}): Shot & { id: string } => ({ id, at, uid: 'a', name: 'A', by: 'site', path: `p/${id}.webp`, thumb: `p/${id}-t.webp`, width: 1440, height: 8000, ...extra })
describe('the one shown', () => {
  it('the newest of what is left, without who took it', () => {
    expect(newestShot([shot('a', 1), shot('b', 3, { covered: true }), shot('c', 2)])).toEqual({ id: 'b', at: 3, path: 'p/b.webp', thumb: 'p/b-t.webp', width: 1440, height: 8000, covered: true })
    expect(newestShot([])).toBeNull()
  })
  it('its file’s kind by its name', () => expect(['a/b.webp', 'a/b.png', 'a/b.jpg', 'a/b'].map(shotType)).toEqual(['image/webp', 'image/png', 'image/jpeg', 'image/webp']))
})

describe('brought in', () => {
  const ids = { card: () => null, folder: () => undefined } as unknown as Parameters<typeof cleanLinkDocument>[2]
  const link = (shots: unknown) => cleanLinkDocument({ id: 'l', kind: 'link', title: 'S', url: 'https://s.com/', shots } as never, 10, ids)!
  const one = { at: 5, by: 'site', name: 'Ada', width: 1440, height: 900, file: 'files/l/shot-a.webp', thumb: 'files/l/shot-a-thumb.webp', words: '€25' }
  it('keeps whole ones, the newest first, at most as many as a link keeps', () => {
    expect(link([one, { ...one, at: 9, by: 'x', covered: true }]).shots).toEqual([{ ...one, at: 9, covered: true }, one])
    expect(link(Array.from({ length: 40 }, () => one)).shots).toHaveLength(SHOTS_MAX)
  })
  it('leaves out a broken one', () => {
    for (const bad of [{ ...one, file: '../x' }, { ...one, thumb: undefined }, { ...one, width: 0 }, { ...one, height: 9000 }, { ...one, at: 'x' }, null, 'x']) expect(link([bad]).shots).toEqual([])
    expect(link('no').shots).toEqual([])
  })
})

describe('on the canvas', () => {
  it('the top of the page, as much as the piece holds', () => {
    expect(topOf({ width: 1440, height: 8000 }, 400, 300)).toEqual({ x: 0, y: 0, w: 1, h: 0.135 })
    expect(topOf({ width: 1440, height: 900 }, 400, 300)).toBeUndefined()
    expect(topOf({ width: 1440, height: 900 }, 0, 0)).toBeUndefined()
  })
  it('a link’s picture is a picture, under the link’s own name and id', () => {
    const s = newestShot([shot('a', 1)])!
    expect(shotPicture({ id: 'l', kind: 'link', shared: true }, s)).toMatchObject({ id: 'l', kind: 'image', path: 'p/a.webp', height: 8000, shot: { id: 'a' } })
  })
  it('the clock only when two are from one day', () => {
    const at = (d: number, h: number) => new Date(2026, 11, d, h, 5).getTime()
    expect([...shotDays([{ id: 'a', at: at(19, 9) }, { id: 'b', at: at(19, 14) }, { id: 'c', at: at(2, 9) }]).values()]).toEqual(['19 Dec 2026, 09:05', '19 Dec 2026, 14:05', '2 Dec 2026'])
  })
})

describe('what changed in words', () => {
  it('a line that became another, one new, one gone; what only moved isn’t a change', () => {
    const was = 'Small\n€25 a month\nTeam\n€49 a month\nOld offer ends soon'
    const now = 'New: lunch for offices\nTeam\n€49 a month\nSmall\n€29 a  month'
    expect(wordsChanged(was, now)).toEqual([{ now: 'New: lunch for offices' }, { was: '€25 a month', now: '€29 a month' }, { was: 'Old offer ends soon' }])
  })
  it('a line said twice and now once is gone once', () => expect(wordsChanged('Sign up\nSign up', 'Sign up')).toEqual([{ was: 'Sign up' }]))
  it('nothing changed, nothing said', () => expect(wordsChanged('a\n\n b', 'a\nb')).toEqual([]))
  it('two long pages with nothing alike, quickly', () => {
    const page = (k: string) => Array.from({ length: 5000 }, (_, i) => `${k}${i} word`).join('\n')
    expect(wordsChanged(page('a'), page('b'))).toHaveLength(10000)
  })
})

describe('what the agent reads', () => {
  const t = (d: number) => new Date(2026, 11, d, 12).getTime()
  const words: Record<string, string> = { a: 'Small\n€25 a month', b: 'Small\n€29 a month' }
  it('the newest page with words, and what changed since the one before', async () => {
    expect(await linkBody([shot('a', t(2)), shot('own', t(20), { by: 'person' }), shot('b', t(19))], async (id) => words[id] ?? '')).toEqual({ at: t(20), text: '# The page on 19 Dec 2026\nSmall\n€29 a month\n# Changed since 2 Dec 2026\nwas: €25 a month | now: €29 a month' })
  })
  it('nothing when no page has words', async () => expect(await linkBody([shot('a', 1)], async () => '')).toBeNull())
})
