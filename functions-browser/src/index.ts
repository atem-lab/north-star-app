// The browser on the server (D-523, docs/specs/media.md §8f): one function, kept apart from the app's own (functions/),
// which draws a page and gives back its picture and words. It knows nothing of the project: its own account with no
// rights, no key, no data; only the app's functions may call it, and what it answers is stored by them (takeShot).
import { onRequest } from 'firebase-functions/https'
import { logger } from 'firebase-functions'
import { LookError } from '../../functions/src/link'
import type { Drawn } from './draw'

// Its own account, with no role in the project; and who may call it: the account the app's functions run as.
const ACCOUNT = 'site-browser@north-star-db.iam.gserviceaccount.com'
const CALLER = '713462306576-compute@developer.gserviceaccount.com'

const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64')

export const drawSite = onRequest({ region: 'europe-west1', memory: '2GiB', cpu: 2, concurrency: 1, maxInstances: 3, timeoutSeconds: 60, serviceAccount: ACCOUNT, invoker: CALLER }, async (req, res) => {
  const url = (req.body as { url?: unknown } | undefined)?.url
  if (req.method !== 'POST' || typeof url !== 'string') return void res.status(400).json({ code: 'address' })
  const began = Date.now()
  try {
    const [{ drawPage }, { browserHere }] = await Promise.all([import('./draw'), import('./chrome')])
    const d: Drawn = await drawPage(url, await browserHere())
    logger.info('page drawn', { ok: true, ms: Date.now() - began, bytes: d.picture.length, height: d.height, covered: d.covered })
    res.json({ ...d, picture: b64(d.picture), thumb: b64(d.thumb) })
  } catch (e) {
    const code = e instanceof LookError ? e.code : 'internal'
    // Never the address: the kind of fault and, when it's ours, its name.
    logger.info('page drawn', { ok: false, code, ms: Date.now() - began, ...(code === 'internal' && { name: (e as Error)?.name }) })
    res.status(code === 'internal' ? 500 : 422).json({ code, message: e instanceof LookError ? e.message : undefined })
  }
})
