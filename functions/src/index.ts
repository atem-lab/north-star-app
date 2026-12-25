// The only server code (D-079): a workspace's shared OpenAI key lives here and nowhere else; besides it, atem-lab.com's waitlist (D-429).
// The key is encrypted with AI_KEY_SECRET and kept in aiSecrets/{wid}, which no client can read (firestore.rules).
// Members the owners allow call OpenAI through `ai` (the agent, D-427), which streams the answer back and logs what each
// call used.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getDatabaseWithUrl } from 'firebase-admin/database'
import { getStorage } from 'firebase-admin/storage'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { onDocumentCreated, onDocumentDeleted, onDocumentUpdated, onDocumentWritten } from 'firebase-functions/firestore'
import { HttpsError, onCall, onRequest } from 'firebase-functions/https'
import { logger } from 'firebase-functions'
import { onSchedule } from 'firebase-functions/scheduler'
import { setGlobalOptions } from 'firebase-functions/options'
import { defineSecret, defineString } from 'firebase-functions/params'
import { getFunctions } from 'firebase-admin/functions'
import { onTaskDispatched } from 'firebase-functions/tasks'
import { fateOf, GONE_NAME, isFresh } from './account.js'
import { holdsAddresses, inviteChange } from './invites.js'
import { GLANCE_WINDOW_S, glanceRef, refreshAt, refreshGlances, refreshId } from './glance.js'
import { isOwner, mayUseKey, type Access, type Workspace } from './access.js'
import { accessOf, docAccessOf, sameAccess, sameDocAccess } from './mirror.js'
import { BUSY, confirmMail, CONFIRMS_A_DAY, CONTACT_FAILED, ContactError, contactMail, CONTACTS_A_DAY, inLang, LINK_USED, type Mail, MAIL_FAILED, PENDING_KEPT_MS, POST_ONLY, readConfirmBody, readContactBody, RESEND_AFTER_MS } from './mail.js'
import { BadRequest, cleanBody, MODEL_ID, modelsAllowed } from './request.js'
import { scrub, seal, unseal } from './seal'
import { KEY_ALLOWED_MAX, KEY_MODELS_MAX } from '../../src/model/limits'
import { mayShoot, newestShot, SHOTS_MAX, type Shot } from '../../src/model/shots'
import type { Deps as AgentDeps } from './agent/serve'
import { lookAt, LookError, LOOKS_PER_DAY, mayLookNow, readAddress } from './link.js'
import { readPicture, readShotAsk, refusalOf, ShotError, SHOTS_PER_DAY, SHOTS_PER_MINUTE, type ShotAsk, type ShotPicture } from './shots.js'
import { callerKeys, inboxOf, mayAsk } from './caller.js'
import { accountOf, LINK_KEPT_MS, makeCode, OtherWay, takeCode } from './signInLink.js'
import { mayResend, codeLink, isAddress, ownLink, readSignInAsk, SIGN_IN_A_DAY, SignInError, signInMail, type SignInMail } from './signInMail.js'
import { type Lang, langOf, readWaitlistBody, WaitlistError, waitlistNotice, type WaitlistEntry } from './waitlist.js'

initializeApp()
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 })

const AI_KEY_SECRET = defineSecret('AI_KEY_SECRET')
// OPENAI_API_BASE is set only in functions/.env.local, for emulator tests against a fake OpenAI; never deployed.
const OPENAI = process.env.OPENAI_API_BASE ?? 'https://api.openai.com/v1'
// The app (north-star.atem-lab.com, D-430), the site (atem-lab.com: the waitlist) and local dev servers.
// atahankilc.github.io only until the repo's move to the atem-lab org is live.
const ORIGINS = [/^https:\/\/(www\.|north-star\.)?atem-lab\.com$/, /^https:\/\/atahankilc\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/]

type AiConfig = { hasKey?: boolean; keyHint?: string; access?: Access; allowed?: string[]; allowedModels?: string[]; limits?: { person?: number; total?: number } }

const db = () => getFirestore()
// RTDB's default instance (europe-west1), named outright: left to itself the admin SDK picks another namespace on the
// emulator than the app's (`<project>-default-rtdb`).
const PROJECT = process.env.GCLOUD_PROJECT ?? ''
const RTDB_URL =
  process.env.FUNCTIONS_EMULATOR === 'true'
    ? `https://${PROJECT}-default-rtdb.firebaseio.com`
    : `https://${PROJECT}-default-rtdb.europe-west1.firebasedatabase.app`
const rtdb = () => getDatabaseWithUrl(RTDB_URL)
// Firestore lives in europe-west3, and a Firestore trigger runs where its database is (the callables stay in europe-west1).
const FIRESTORE_REGION = 'europe-west3'
const configRef = (wid: string) => db().doc(`workspaces/${wid}/ai/config`)
const secretRef = (wid: string) => db().doc(`aiSecrets/${wid}`)

// ---- The key at rest (seal.ts) ----

const encrypt = (text: string) => seal(text, AI_KEY_SECRET.value())
const decrypt = (box: { data: string; iv: string; tag: string }) => unseal(box, AI_KEY_SECRET.value())

// What a workspace's id is made of, as firestore.rules says; `aiSecrets/` keeps other keys under names that aren't one.
const okWid = (w: unknown): w is string => typeof w === 'string' && /^[A-Za-z0-9]{1,128}$/.test(w)

async function workspaceOf(wid: unknown): Promise<Workspace> {
  if (!okWid(wid)) throw new HttpsError('invalid-argument', 'No such workspace.')
  const snap = await db().doc(`workspaces/${wid}`).get()
  if (!snap.exists) throw new HttpsError('not-found', 'No such workspace.')
  return snap.data() as Workspace
}

// ---- Owner: set, replace or remove the workspace key ----

export const setWorkspaceKey = onCall({ secrets: [AI_KEY_SECRET], cors: ORIGINS }, async (req) => {
  const uid = req.auth?.uid
  const { wid, key } = (req.data ?? {}) as { wid?: unknown; key?: unknown }
  const ws = await workspaceOf(wid)
  if (!isOwner(ws, uid)) throw new HttpsError('permission-denied', 'Only an owner manages the workspace key.')
  const id = wid as string

  const { audited } = await import('./ledger/audit')
  if (key === '' || key === null) {
    await audited(db(), async (tx) => {
      const was = (await tx.get(configRef(id))).data()?.keyHint as string | undefined
      tx.delete(secretRef(id))
      tx.set(configRef(id), { hasKey: false, keyHint: FieldValue.delete(), keySetAt: FieldValue.delete() }, { merge: true })
      return { entry: was ? { what: 'workspace key removed', by: uid!, wid: id, from: was } : null, value: null }
    })
    return { keyHint: null }
  }
  if (typeof key !== 'string' || !/^sk-[A-Za-z0-9_-]{20,300}$/.test(key.trim())) {
    throw new HttpsError('invalid-argument', "That doesn't look like an OpenAI API key.")
  }
  const clean = key.trim()
  // A free call that proves the key works.
  const check = await fetch(`${OPENAI}/models`, { headers: { Authorization: `Bearer ${clean}` } })
  if (!check.ok) throw new HttpsError('failed-precondition', check.status === 401 ? "OpenAI didn't accept this key." : `OpenAI answered ${check.status}.`)

  const keyHint = `${clean.slice(0, 3)}…${clean.slice(-4)}`
  await audited(db(), async (tx) => {
    const was = (await tx.get(configRef(id))).data()?.keyHint as string | undefined
    tx.set(secretRef(id), { ...encrypt(clean), setBy: uid, setAt: Date.now() })
    tx.set(configRef(id), { hasKey: true, keyHint, keySetAt: Date.now() }, { merge: true })
    return { entry: { what: was ? 'workspace key replaced' : 'workspace key set', by: uid!, wid: id, ...(was ? { from: was } : {}), to: keyHint }, value: null }
  })
  return { keyHint }
})

// ---- Owners: who may use the workspace key, its models and its limits (D-434), each change in the audit log ----

export const setWorkspaceAi = onCall({ cors: ORIGINS }, async (req) => {
  const uid = req.auth?.uid
  const { readPatch, setWsAi, BadSetting } = await import('./ledger/wsAi')
  let read: ReturnType<typeof readPatch>
  try {
    read = readPatch(req.data, { allowedMax: KEY_ALLOWED_MAX, modelsMax: KEY_MODELS_MAX })
  } catch (e) {
    if (e instanceof BadSetting) throw new HttpsError('invalid-argument', e.message)
    throw e
  }
  const ws = await workspaceOf(read.wid)
  if (!isOwner(ws, uid)) throw new HttpsError('permission-denied', 'Only an owner changes the workspace key.')
  // Only members can be let in.
  if (read.patch.allowed) read.patch.allowed = read.patch.allowed.filter((u) => ws.memberIds.includes(u))
  return setWsAi(db(), uid!, read.wid, read.patch)
})

// ---- Owners: is a model there for the workspace key? (D-104) A free call with the key, so it's never sent anywhere ----

export const checkWorkspaceModel = onCall({ secrets: [AI_KEY_SECRET], cors: ORIGINS }, async (req) => {
  const uid = req.auth?.uid
  const { wid, model } = (req.data ?? {}) as { wid?: unknown; model?: unknown }
  const ws = await workspaceOf(wid)
  if (!isOwner(ws, uid)) throw new HttpsError('permission-denied', 'Only an owner chooses the workspace key\'s models.')
  if (typeof model !== 'string' || !MODEL_ID.test(model)) throw new HttpsError('invalid-argument', "That isn't a model id.")
  const secret = (await secretRef(wid as string).get()).data() as { data: string; iv: string; tag: string } | undefined
  if (!secret) throw new HttpsError('failed-precondition', 'This workspace has no key.')
  const r = await fetch(`${OPENAI}/models/${encodeURIComponent(model)}`, { headers: { Authorization: `Bearer ${decrypt(secret)}` } })
  if (r.status === 404) throw new HttpsError('not-found', `OpenAI has no model called ${model} for this key.`)
  if (!r.ok) throw new HttpsError('failed-precondition', `OpenAI answered ${r.status}.`)
  return { ok: true }
})

// ---- Members: one OpenAI call on the workspace key, streamed back and logged ----

type Usage = {
  input_tokens?: number
  output_tokens?: number
  input_tokens_details?: { cached_tokens?: number }
  output_tokens_details?: { reasoning_tokens?: number }
}

export const ai = onRequest({ secrets: [AI_KEY_SECRET], cors: ORIGINS, timeoutSeconds: 300 }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: { message: 'POST only.' } })
    return
  }
  const fail = (status: number, message: string) => void res.status(status).json({ error: { message } })

  let uid: string
  let name: string
  try {
    const token = await getAuth().verifyIdToken((req.headers.authorization ?? '').replace(/^Bearer /, ''))
    uid = token.uid
    name = (token.name as string | undefined) ?? token.email ?? 'Someone'
  } catch {
    return fail(401, 'Sign in again.')
  }

  const { wid, task, body } = (req.body ?? {}) as { wid?: unknown; task?: unknown; body?: unknown }
  let ws: Workspace
  try {
    ws = await workspaceOf(wid)
  } catch {
    return fail(404, 'No such workspace.')
  }
  if (!ws.memberIds.includes(uid)) return fail(403, "You're not a member of this workspace.")
  const id = wid as string
  const config = ((await configRef(id).get()).data() ?? {}) as AiConfig
  if (!config.hasKey) return fail(412, 'This workspace has no key (Settings → workspace → agent key).')
  if (ws.roles?.[uid] === 'viewer') return fail(403, 'Viewers use their own key.')
  if (!mayUseKey(ws, uid, config)) return fail(403, "The owners haven't let you use the workspace key (Settings → workspace → agent key).")

  let payload: ReturnType<typeof cleanBody>
  try {
    payload = cleanBody(body)
  } catch (e) {
    if (!(e instanceof BadRequest)) throw e
    return fail(400, `Bad request (${e.message}).`)
  }
  if (!modelsAllowed(config).has(payload.model)) return fail(403, `The owners haven't allowed ${payload.model} on the workspace key (Settings → workspace → agent key).`)

  const secret = (await secretRef(id).get()).data() as { data: string; iv: string; tag: string } | undefined
  if (!secret) return fail(412, 'This workspace has no key.')

  // The ledger (D-434): held for before the call, its output cut to what's left of the owners' limits, settled after.
  const ledger = await import('./ledger/ledger')
  const { guessed } = await import('../../src/agent/money')
  const input = Math.ceil(JSON.stringify(payload.input ?? []).length / 4) + Math.ceil((payload.instructions?.length ?? 0) / 4)
  const searches = ((payload.tools ?? []) as { type?: string }[]).some((t) => t.type === 'web_search') ? (payload.max_tool_calls ?? 5) : 0
  let held: Awaited<ReturnType<typeof ledger.hold>>
  try {
    held = await ledger.hold(db(), { source: 'workspace', uid, wid: id, run: null, step: 0, provider: 'openai', model: payload.model }, { input, searches, ...(payload.max_output_tokens ? { asked: payload.max_output_tokens } : {}), ...(config.limits ? { limits: config.limits } : {}) })
  } catch (e) {
    if (e instanceof ledger.LimitReached) return fail(402, e.message)
    throw e
  }
  const sent = { ...payload, max_output_tokens: held.maxOutput }

  const started = Date.now()
  const upstream = new AbortController()
  res.on('close', () => upstream.abort())

  // What the call used, for the log.
  let usage: Usage = {}
  // How much text came back (an answer cut off is counted by it).
  let streamed = 0
  let webSearches = 0
  let status: 'done' | 'stopped' | 'failed' = 'stopped'

  // Settled before the answer ends: after it, the instance's CPU may be taken away (request-based billing).
  let closed = false
  const closeCall = async () => {
    if (closed) return
    closed = true
    const ms = Date.now() - started
    const u: Usage = usage
    const settled = status === 'done' && (u.input_tokens ?? 0) > 0
      ? { usage: { input: u.input_tokens ?? 0, cached: u.input_tokens_details?.cached_tokens ?? 0, cacheWrite: (u.input_tokens_details as { cache_write_tokens?: number } | undefined)?.cache_write_tokens ?? 0, output: u.output_tokens ?? 0, reasoning: u.output_tokens_details?.reasoning_tokens ?? 0, searches: webSearches }, status: 'done' as const, ms }
      : (() => {
          const g = guessed(payload.model, { input, streamedChars: streamed, ms, held: held.reserved })
          return { usage: g.usage, cost: g.cost, status: status === 'failed' ? ('failed' as const) : ('stopped' as const), ms, estimated: true }
        })()
    await ledger.settle(db(), held.call, settled).catch((e) => logger.error('a call was not settled', { wid: id, error: String(e) }))
  }
  try {
    const r = await fetch(`${OPENAI}/responses`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${decrypt(secret)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(sent),
      signal: upstream.signal,
    })
    if (!r.ok || !r.body) {
      status = 'failed'
      let message = `OpenAI answered ${r.status}.`
      try {
        message = ((await r.json()) as { error?: { message?: string } }).error?.message ?? message
      } catch {
        // The status says enough.
      }
      fail(r.status === 401 ? 502 : r.status, scrub(message))
      return
    }

    res.status(200)
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      res.write(value)
      streamed += value.length
      // Read the same events the browser gets, for the usage at the end.
      buffer += value
      let end: number
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, end)
        buffer = buffer.slice(end + 2)
        const data = block
          .split('\n')
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim())
          .join('')
        if (!data || data === '[DONE]') continue
        try {
          const event = JSON.parse(data) as { type: string; item?: { type?: string; name?: string }; response?: { usage?: Usage } }
          if (event.type === 'response.output_item.done' && event.item?.type === 'web_search_call') webSearches++
          if (event.type === 'response.completed' || event.type === 'response.incomplete') {
            usage = event.response?.usage ?? {}
            status = 'done'
          }
          if (event.type === 'response.failed') status = 'failed'
        } catch {
          // Not ours to judge; the browser handles malformed events.
        }
      }
    }
    await closeCall()
    res.end()
  } catch (e) {
    if (!upstream.signal.aborted) {
      status = 'failed'
      logger.warn('ai call failed', { wid: id, error: scrub(String(e)) })
      if (!res.headersSent) fail(502, "Couldn't reach OpenAI.")
      else res.end()
    }
  } finally {
    await closeCall()
  }
})

// ---- Deleting a workspace (REFACTOR-PLAN D2): an owner asks, the server takes all of it ----
// The workspace and its invite code go first, in one transaction, so it leaves everyone's list at once and a failure
// after never leaves it listed half emptied; then everything under it (members' private documents and chats too, which
// no browser could read), the requests, invites and codes naming it. The trigger below runs as well: the key, the
// files, the agent's chats, and anything still left under it. Import's rollback asks the same.
async function dropWorkspaceRefs(wid: string) {
  for (const c of ['joinRequests', 'invites', 'inviteCodes']) {
    const w = db().bulkWriter()
    for (const d of (await db().collection(c).where('workspaceId', '==', wid).get()).docs) void w.delete(d.ref)
    await w.close()
  }
}

export const deleteWorkspace = onCall({ cors: ORIGINS, timeoutSeconds: 540 }, async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in again.')
  const wid = (req.data as { wid?: unknown } | undefined)?.wid
  if (typeof wid !== 'string' || !DOC_ID.test(wid)) throw new HttpsError('invalid-argument', 'Which workspace?')
  const ref = db().doc(`workspaces/${wid}`)
  const was = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists) return false
    const ws = snap.data() as Workspace & { inviteCode?: string }
    if (!isOwner(ws, uid)) throw new HttpsError('permission-denied', 'Only its owners can delete a workspace.')
    tx.delete(ref)
    if (ws.inviteCode) tx.delete(db().doc(`inviteCodes/${ws.inviteCode}`))
    return true
  })
  // Gone already (deleted twice, or by its trigger's run): nothing of it is anyone's to judge now; the trigger clears it.
  if (!was) return { ok: true }
  await db().recursiveDelete(ref)
  await dropWorkspaceRefs(wid)
  return { ok: true }
})

// ---- A deleted workspace takes its key, AI records, everything under it, its invites and files with it ----

export const cleanUpWorkspaceAi = onDocumentDeleted({ document: 'workspaces/{wid}', region: FIRESTORE_REGION }, async (event) => {
  const wid = event.params.wid
  if (okWid(wid)) await secretRef(wid).delete()
  // Everything under it (deleteWorkspace and deleteAccount take it too; this is for one that stopped half way, or a
  // workspace deleted some other way): the AI records, members' private reports, documents and chats with their bodies.
  await db().recursiveDelete(db().doc(`workspaces/${wid}`))
  await dropWorkspaceRefs(wid)
  // Its chats on the server (D-434): whose they are, and what they kept.
  const threads = await db().collection('agentThreads').where('wid', '==', wid).get()
  for (const t of threads.docs) {
    await getStorage().bucket().deleteFiles({ prefix: `agent/${String(t.data().uid)}/threads/${wid}/`, force: true }).catch((e) => logger.warn('threads left', { wid, error: String(e) }))
    await t.ref.delete()
  }
  // Its documents' files (D-425), whoever's they were.
  await getStorage().bucket().deleteFiles({ prefix: `workspaces/${wid}/` }).catch((e) => logger.warn('files left', { wid, error: String(e) }))
})

// ---- Documents' files no summary points to any more (D-425): once a day, those over a day old ----
// Deleting a document leaves its file so an undo finds it (storage.rules); a day later nothing will undo it.
const FILE_KEPT_MS = 24 * 60 * 60 * 1000
const FILE_PATH = /^workspaces\/([A-Za-z0-9]+)\/documents\/([A-Za-z0-9_-]+)\//

export const sweepDocumentFiles = onSchedule({ schedule: 'every day 04:00', timeZone: 'Europe/Berlin', region: FIRESTORE_REGION }, async () => {
  const [files] = await getStorage().bucket().getFiles({ prefix: 'workspaces/' })
  const byDoc = new Map<string, typeof files>()
  for (const f of files) {
    const m = FILE_PATH.exec(f.name)
    const made = Date.parse(String(f.metadata.timeCreated ?? ''))
    if (!m || !(Date.now() - made > FILE_KEPT_MS)) continue
    const path = `workspaces/${m[1]}/documents/${m[2]}`
    byDoc.set(path, [...(byDoc.get(path) ?? []), f])
  }
  const paths = [...byDoc.keys()]
  for (let i = 0; i < paths.length; i += 100) {
    const some = paths.slice(i, i + 100)
    const snaps = await db().getAll(...some.map((p) => db().doc(p)))
    for (const snap of snaps) if (!snap.exists) {
      await Promise.all(byDoc.get(snap.ref.path)!.map((f) => f.delete({ ignoreNotFound: true })))
      // A link's pictures over time (D-526): their records, left so an undo finds them, go with the files.
      await db().recursiveDelete(snap.ref.collection('shots'))
    }
  }
})

// ---- What RTDB's rules know about Firestore (D-426, mirror.ts) ----
// Each copy is made from what Firestore holds now, never from the event, so events that come late or out of order
// still leave the truth behind.

const DOC_ID = /^[A-Za-z0-9_-]{1,128}$/

// A workspace's roles; gone, everything it had in RTDB goes too (presence, the mirror, the shared texts).
async function mirrorWorkspace(wid: string) {
  const snap = await db().doc(`workspaces/${wid}`).get()
  const access = accessOf(snap.exists ? (snap.data() as Workspace) : undefined)
  if (access) return rtdb().ref(`access/${wid}`).set(access)
  return rtdb().ref().update({ [`access/${wid}`]: null, [`docAccess/${wid}`]: null, [`live/${wid}`]: null, [`presence/${wid}`]: null })
}

// A document's author, sharing and kind; gone, its shared text goes too (live/), and what writing together kept in
// Firestore before D-426 (`edits`, `live`) with it.
async function mirrorDocument(wid: string, id: string) {
  const ref = db().doc(`workspaces/${wid}/documents/${id}`)
  const snap = await ref.get()
  const access = docAccessOf(snap.exists ? snap.data() : undefined)
  if (access) return rtdb().ref(`docAccess/${wid}/${id}`).set(access)
  await rtdb().ref().update({ [`docAccess/${wid}/${id}`]: null, [`live/${wid}/${id}`]: null })
  await db().recursiveDelete(ref.collection('edits'))
  await db().recursiveDelete(ref.collection('live'))
}

// ---- Email invites (REFACTOR-PLAN D12, D13; invites.ts): the server keeps them as the workspace is ----
// Renamed, or someone joined or left: every invite to it says so (the browsers don't, and editors can't read them).
// A workspace doc still holding the addresses it invited (before D13) has them taken off: each has its invite.
const INVITES_KEPT = 500
export const keepInvites = onDocumentUpdated({ document: 'workspaces/{wid}', region: FIRESTORE_REGION }, async (event) => {
  const wid = event.params.wid
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  if (holdsAddresses(after)) await db().doc(`workspaces/${wid}`).update({ invitedEmails: FieldValue.delete() })
  const change = inviteChange(before, after)
  if (!change) return
  const w = db().bulkWriter()
  for (const d of (await db().collection('invites').where('workspaceId', '==', wid).limit(INVITES_KEPT).get()).docs) void w.update(d.ref, change)
  await w.close()
})

// Once a day: a workspace nobody wrote to since D13 still holding its invited addresses has them taken off.
export const sweepInvitedAddresses = onSchedule({ schedule: 'every day 04:40', timeZone: 'Europe/Berlin', region: FIRESTORE_REGION }, async () => {
  const held = await db().collection('workspaces').orderBy('invitedEmails').limit(500).get()
  const w = db().bulkWriter()
  for (const d of held.docs) void w.update(d.ref, { invitedEmails: FieldValue.delete() })
  await w.close()
})

// ---- Each person's glance of each workspace (docs/specs/glance.md, REFACTOR-PLAN D1) ----
// What the workspaces page shows, made here and kept in `users/{uid}/glance/{wid}`. A write in a workspace asks for a
// refresh through the queue, once per window at most (glance.ts' `refreshId`): the first write of a window enqueues
// it, to run at the window's end; the others are refused by the queue as the same task.
const GLANCE_QUEUE = 'locations/europe-west1/functions/refreshGlance'
async function askRefresh(wid: string, only?: readonly string[]) {
  const now = Date.now()
  try {
    await getFunctions().taskQueue(GLANCE_QUEUE).enqueue({ wid, ...(only && { only }) }, { id: refreshId(wid, now, only), scheduleTime: refreshAt(now), dispatchDeadlineSeconds: 120 })
  } catch (e) {
    if ((e as { code?: string }).code !== 'functions/task-already-exists') throw e
  }
}
const okUids = (u: unknown): u is string[] => Array.isArray(u) && u.length <= 100 && u.every((x) => typeof x === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(x))

export const refreshGlance = onTaskDispatched(
  { timeoutSeconds: 120, memory: '256MiB', retryConfig: { maxAttempts: 5, minBackoffSeconds: GLANCE_WINDOW_S, maxBackoffSeconds: 300 }, rateLimits: { maxConcurrentDispatches: 20 } },
  async (req) => {
    const { wid, only } = (req.data ?? {}) as { wid?: unknown; only?: unknown }
    if (!okWid(wid)) return
    await refreshGlances(db(), wid, okUids(only) ? { only } : {})
  },
)

// What moved (the change log), a task, a deck's columns, the picture: the workspace's glances, in the window's refresh.
export const glanceOnChange = onDocumentWritten({ document: 'workspaces/{wid}/changes/{id}', region: FIRESTORE_REGION }, (event) => askRefresh(event.params.wid))
export const glanceOnSummary = onDocumentWritten({ document: 'workspaces/{wid}/summary/main', region: FIRESTORE_REGION }, (event) => askRefresh(event.params.wid))
const TASK_SEEN = ['assignee', 'title', 'due', 'col', 'pieceId', 'givenAt', 'givenBy'] as const
export const glanceOnTask = onDocumentWritten({ document: 'workspaces/{wid}/tasks/{id}', region: FIRESTORE_REGION }, async (event) => {
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  if (!before?.assignee && !after?.assignee) return
  if (before && after && TASK_SEEN.every((k) => before[k] === after[k])) return
  await askRefresh(event.params.wid)
})
export const glanceOnDeck = onDocumentWritten({ document: 'workspaces/{wid}/pieces/{id}', region: FIRESTORE_REGION }, async (event) => {
  const cols = (d: Record<string, unknown> | undefined) => JSON.stringify((d?.kanban as { cols?: unknown } | undefined)?.cols ?? null)
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  if (before?.kind !== 'kanban' && after?.kind !== 'kanban') return
  if (cols(before) === cols(after)) return
  await askRefresh(event.params.wid)
})
// A message written or taken back, a conversation resolved, opened or deleted: Talk on everyone's glance (REFACTOR-PLAN D3).
const THREAD_SEEN = ['lastAt', 'lastUid', 'resolved'] as const
export const glanceOnThread = onDocumentWritten({ document: 'workspaces/{wid}/threads/{id}', region: FIRESTORE_REGION }, async (event) => {
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  if (before && after && THREAD_SEEN.every((k) => before[k] === after[k]) && JSON.stringify(before.mentions ?? []) === JSON.stringify(after.mentions ?? [])) return
  await askRefresh(event.params.wid)
})
// Who asks to join: the owners' glances.
export const glanceOnRequest = onDocumentWritten({ document: 'joinRequests/{id}', region: FIRESTORE_REGION }, async (event) => {
  const wid = (event.data?.after.data() ?? event.data?.before.data())?.workspaceId
  if (!okWid(wid)) return
  const ws = (await db().doc(`workspaces/${wid}`).get()).data() as Workspace | undefined
  const owners = Object.entries(ws?.roles ?? {}).filter(([, r]) => r === 'owner').map(([u]) => u)
  if (owners.length) await askRefresh(wid, owners)
})
// Your visit, or your look at your tasks: yours, at once (it is you who'll go back to the page).
const VISITS_A_MINUTE = 20
export const glanceOnVisit = onDocumentWritten({ document: 'workspaces/{wid}/threadReads/{uid}', region: FIRESTORE_REGION }, async (event) => {
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  if (before?.visited === after?.visited && before?.tasks === after?.tasks) return
  // More often than a person comes and goes: with the window's refresh, like anyone else's change.
  if (!(await thisMinute(`visit_${event.params.uid}`, VISITS_A_MINUTE))) return askRefresh(event.params.wid, [event.params.uid])
  await refreshGlances(db(), event.params.wid, { only: [event.params.uid] })
})
// Who's in it: a glance made for who came in, taken from who left; the workspace deleted, from everyone in it.
export const glanceOnMembers = onDocumentWritten({ document: 'workspaces/{wid}', region: FIRESTORE_REGION }, async (event) => {
  const was = new Set<string>((event.data?.before.data()?.memberIds as string[] | undefined) ?? [])
  const is = new Set<string>((event.data?.after.data()?.memberIds as string[] | undefined) ?? [])
  const came = [...is].filter((u) => !was.has(u))
  const left = [...was].filter((u) => !is.has(u))
  // A role changed (an owner sees who asks): that person's again.
  const roles = (d: Record<string, unknown> | undefined) => (d?.roles as Record<string, string> | undefined) ?? {}
  const before = roles(event.data?.before.data())
  const after = roles(event.data?.after.data())
  const moved = [...is].filter((u) => was.has(u) && before[u] !== after[u])
  if (!came.length && !left.length && !moved.length) return
  await refreshGlances(db(), event.params.wid, { only: [...came, ...moved], gone: left })
})

// The page asks for the glances it lacks (made before any write since the server began making them, or just joined):
// made now, for this person only, of the workspaces they're in.
export const glanceMe = onCall({ cors: ORIGINS, timeoutSeconds: 120 }, async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in again.')
  const { wids } = (req.data ?? {}) as { wids?: unknown }
  if (!Array.isArray(wids) || wids.length > 200 || !wids.every(okWid)) throw new HttpsError('invalid-argument', 'No such workspaces.')
  const mine = (await db().collection('workspaces').where('memberIds', 'array-contains', uid).get()).docs.map((d) => d.id)
  const wanted = [...new Set(wids)].filter((w) => mine.includes(w))
  // Only those not there yet: one that is, is kept up by the triggers.
  const there = wanted.length ? await db().getAll(...wanted.map((w) => glanceRef(db(), uid, w))) : []
  const asked = wanted.filter((_, i) => !there[i].exists)
  for (let i = 0; i < asked.length; i += 5) await Promise.all(asked.slice(i, i + 5).map((w) => refreshGlances(db(), w, { only: [uid] })))
  return { made: asked.length }
})

export const mirrorWorkspaceAccess = onDocumentWritten({ document: 'workspaces/{wid}', region: FIRESTORE_REGION }, async (event) => {
  const before = event.data?.before.data() as Workspace | undefined
  const after = event.data?.after.data() as Workspace | undefined
  if (before && after && sameAccess(before, after)) return
  await mirrorWorkspace(event.params.wid)
})

export const mirrorDocAccess = onDocumentWritten({ document: 'workspaces/{wid}/documents/{id}', region: FIRESTORE_REGION }, async (event) => {
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  if (before && after && sameDocAccess(before, after)) return
  await mirrorDocument(event.params.wid, event.params.id)
})

// A member whose copy isn't there yet (a workspace from before D-426, or a trigger still on its way) asks for it.
// Copies only the truth, so asking twice, or for a document they can't read, changes nothing anyone can see.
export const syncAccess = onCall({ cors: ORIGINS }, async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in again.')
  const { wid, doc } = (req.data ?? {}) as { wid?: unknown; doc?: unknown }
  const ws = await workspaceOf(wid)
  if (!ws.memberIds.includes(uid)) throw new HttpsError('permission-denied', "You're not a member of this workspace.")
  await mirrorWorkspace(wid as string)
  if (doc !== undefined) {
    if (typeof doc !== 'string' || !DOC_ID.test(doc)) throw new HttpsError('invalid-argument', 'No such document.')
    await mirrorDocument(wid as string, doc)
  }
  return { ok: true }
})

// ---- atem-lab.com's mail (D-429, D-431, D-432), through Resend: its key a secret set by the user, never in the code ----

const RESEND_API_KEY = defineSecret('RESEND_API_KEY')
// Set only for emulator tests against a fake Resend; never deployed.
const RESEND = process.env.RESEND_API_BASE ?? 'https://api.resend.com'

// True once Resend took it. What it answers may name an address, so only its status is logged.
async function sendMail(mail: Mail | SignInMail): Promise<boolean> {
  try {
    const res = await fetch(`${RESEND}/emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY.value()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(mail),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) logger.error('mail not sent', { status: res.status })
    return res.ok
  } catch (e) {
    logger.error('mail not sent', { error: (e as Error).name })
    return false
  }
}

// Counts one use of `what` today; false past `max`. One counter a day, no addresses.
async function underLimit(what: string, max: number): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10)
  const ref = db().doc(`limits/${what}_${day}`)
  return db().runTransaction(async (tx) => {
    const n = ((await tx.get(ref)).data()?.n as number | undefined) ?? 0
    if (n >= max) return false
    tx.set(ref, { n: n + 1, at: Date.now() })
    return true
  })
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

// What one caller may ask without signing in: counted by a keyed hash of their address, gone with the day counters.
async function underCaller(what: string, req: Parameters<typeof callerKeys>[0], most: { hour: number; day: number }): Promise<boolean> {
  const { line, net } = callerKeys(req, RESEND_API_KEY.value())
  // A whole network: three lines' worth.
  const counted = [{ ref: db().doc(`limits/from_${what}_${line}`), most }, ...(net ? [{ ref: db().doc(`limits/from_${what}_${net}`), most: { hour: most.hour * 3, day: most.day * 3 } }] : [])]
  return db().runTransaction(async (tx) => {
    const was = await tx.getAll(...counted.map((c) => c.ref))
    const now = Date.now()
    const asked = counted.map((c, i) => mayAsk((was[i].data()?.times as number[] | undefined) ?? [], now, c.most))
    if (!asked.every((a) => a.ok)) return false
    counted.forEach((c, i) => tx.set(c.ref, { times: [...asked[i].kept, now], at: now }))
    return true
  })
}
const FORMS_FROM_ONE = { hour: 5, day: 10 }

// What the site's three forms share (D-446): POST only, the language of the page that sent it, a refusal answered in that
// language, and a bot's request dropped quietly. Gives the checked body and the language, or null once it has answered.
type FormAnswer = { status(code: number): { json(body: unknown): unknown }; json(body: unknown): unknown }
function siteForm<T>(req: { method: string; body: unknown }, res: FormAnswer, read: (body: unknown) => T | 'bot', Refusal: typeof WaitlistError | typeof ContactError): { lang: Lang; said: T } | null {
  const lang = langOf(req.body)
  if (req.method !== 'POST') {
    res.status(405).json({ error: inLang(POST_ONLY, lang) })
    return null
  }
  let said: T | 'bot'
  try {
    said = read(req.body)
  } catch (e) {
    if (!(e instanceof Refusal)) throw e
    res.status(400).json({ error: inLang(e.message, lang) })
    return null
  }
  if (said === 'bot') {
    res.json({ ok: true })
    return null
  }
  return { lang, said }
}

// ---- The sign-in link (D-504, D-537): we make its code, write the mail and take it back; Resend sends it from atem-lab.com ----

const LINK_NOT_SENT = 'The link couldn’t be sent. Try again.'
// Several people may share one address (an office): enough for them, not for a flood.
const LINKS_FROM_ONE = { hour: 20, day: 60 }

export const sendSignInLink = onCall({ cors: ORIGINS, maxInstances: 4, secrets: [RESEND_API_KEY] }, async (req) => {
  let ask
  try {
    ask = readSignInAsk(req.data, process.env.FUNCTIONS_EMULATOR === 'true')
  } catch (e) {
    if (e instanceof SignInError) throw new HttpsError('invalid-argument', e.message)
    throw e
  }
  const BUSY_NOW = 'Too many links were sent just now. Try again later.'
  if (!(await underCaller('signin', req.rawRequest, LINKS_FROM_ONE))) throw new HttpsError('resource-exhausted', BUSY_NOW)
  // One address's sends, by its hash only: not twice within a minute, five an hour (signInMail.ts).
  const ref = db().doc(`limits/signin_${sha256(inboxOf(ask.email))}`)
  const may = await db().runTransaction(async (tx) => {
    const { ok, kept } = mayResend(((await tx.get(ref)).data()?.sentAt as number[] | undefined) ?? [], Date.now())
    if (ok) tx.set(ref, { sentAt: [...kept, Date.now()], at: Date.now() })
    return ok
  })
  if (!may || !(await underLimit('signin', SIGN_IN_A_DAY))) throw new HttpsError('resource-exhausted', BUSY_NOW)
  let link: string
  try {
    // A page from before D-537 can only use Firebase's code; it asks without `own`.
    link = ask.own ? codeLink(await makeCode(db(), ask.email), ask.url) : ownLink(await getAuth().generateSignInWithEmailLink(ask.email, { url: ask.url, handleCodeInApp: true }), ask.url)
  } catch (e) {
    logger.error('sign-in link not made', { code: (e as { code?: string }).code })
    throw new HttpsError('internal', LINK_NOT_SENT)
  }
  if (!(await sendMail(signInMail(ask.email, link, ask.lang)))) throw new HttpsError('unavailable', LINK_NOT_SENT)
  return { ok: true }
})

// The link opened: its code used up, the address's account found or made, and a token the browser signs in with. Runs as the
// one service account that may sign such tokens.
// More than an office opens; a code can't be guessed anyway, this only keeps the asking cheap.
const OPENED_FROM_ONE = { hour: 60, day: 200 }
export const useSignInLink = onCall({ cors: ORIGINS, maxInstances: 4, secrets: [RESEND_API_KEY], serviceAccount: `firebase-adminsdk-fbsvc@${PROJECT}.iam.gserviceaccount.com` }, async (req) => {
  const { code, email } = (req.data ?? {}) as { code?: unknown; email?: unknown }
  if (typeof email !== 'string' || !isAddress(email)) throw new HttpsError('invalid-argument', 'That address doesn’t look right.', { why: 'wrong' })
  if (!(await underCaller('open', req.rawRequest, OPENED_FROM_ONE))) throw new HttpsError('resource-exhausted', 'Too many tries just now. Try again later.')
  const took = await takeCode(db(), code, email)
  if (took === 'wrong') throw new HttpsError('invalid-argument', 'That’s not the address the link was sent to.', { why: 'wrong' })
  if (took === 'old') throw new HttpsError('failed-precondition', 'This link has been used or is too old. Send a new one.')
  try {
    return { token: await getAuth().createCustomToken(await accountOf(getAuth(), email.trim())) }
  } catch (e) {
    if (e instanceof OtherWay) throw new HttpsError('failed-precondition', e.message)
    logger.error('sign-in link not used', { code: (e as { code?: string }).code })
    throw new HttpsError('internal', 'The link didn’t sign you in. Send a new one.')
  }
})

// ---- Reading a link (D-515, link.ts): what a site says of itself, its preview picture kept beside its document ----
// An owner or editor asks for a document that is theirs to make: a new id, or a link of their own read again. The
// browser writes the summary itself (one undo step); a picture left by a write that never came is swept after a day.
// Logged by outcome and size only, never the address.

const MAY_ADD = ['owner', 'editor']

// Whether a person may once more in this minute, counted under `what`.
async function thisMinute(what: string, most?: number): Promise<boolean> {
  const ref = db().doc(`limits/${what}`)
  return db().runTransaction(async (tx) => {
    const { ok, kept } = mayLookNow(((await tx.get(ref)).data()?.times as number[] | undefined) ?? [], Date.now(), most)
    if (ok) tx.set(ref, { times: [...kept, Date.now()], at: Date.now() })
    return ok
  })
}

export const lookLink = onCall({ cors: ORIGINS, maxInstances: 4, timeoutSeconds: 30 }, async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in again.')
  const { wid, docId, url: raw } = (req.data ?? {}) as { wid?: unknown; docId?: unknown; url?: unknown }
  const ws = await workspaceOf(wid)
  if (!ws.memberIds.includes(uid) || !MAY_ADD.includes(ws.roles?.[uid] ?? '')) throw new HttpsError('permission-denied', 'Only owners and editors can add a link.')
  if (typeof docId !== 'string' || !DOC_ID.test(docId)) throw new HttpsError('invalid-argument', 'Which document?')
  let url: URL
  try {
    url = readAddress(raw)
  } catch (e) {
    throw new HttpsError('invalid-argument', e instanceof Error ? e.message : 'That isn’t a web address.')
  }
  const existing = await db().doc(`workspaces/${wid}/documents/${docId}`).get()
  if (existing.exists && (existing.get('kind') !== 'link' || existing.get('uid') !== uid)) throw new HttpsError('permission-denied', 'Only its author can read a link again.')
  // A person's minute, then the workspace's day.
  if (!(await thisMinute(`linkmin_${uid}`))) throw new HttpsError('resource-exhausted', 'Too many links just now. Try again in a minute.')
  if (!(await underLimit(`link_${wid}`, LOOKS_PER_DAY))) throw new HttpsError('resource-exhausted', 'This workspace has read enough links today. Try again tomorrow.')
  const began = Date.now()
  try {
    const looked = await lookAt(url)
    let thumbPath: string | undefined
    if (looked.picture) {
      const at = `workspaces/${wid}/documents/${docId}/`
      const bucket = getStorage().bucket()
      const [old] = await bucket.getFiles({ prefix: `${at}preview.` })
      await Promise.all(old.map((f) => f.delete({ ignoreNotFound: true })))
      thumbPath = `${at}preview.${looked.picture.ext}`
      await bucket.file(thumbPath).save(looked.picture.bytes, { contentType: looked.picture.type, resumable: false })
    }
    logger.info('link read', { ok: true, ms: Date.now() - began, picture: looked.picture?.bytes.length ?? 0, frameable: looked.frameable })
    return { title: looked.title, excerpt: looked.excerpt ?? null, siteName: looked.siteName ?? null, thumbPath: thumbPath ?? null, frameable: looked.frameable, duration: looked.duration ?? null, width: looked.width ?? null, height: looked.height ?? null, lookedAt: Date.now() }
  } catch (e) {
    const code = e instanceof LookError ? e.code : 'internal'
    logger.info('link read', { ok: false, code, ms: Date.now() - began })
    // Why, as a word the app can act on: a page that turns our reader away is still placed, named from its address.
    if (e instanceof LookError) throw new HttpsError(e.code === 'inside' || e.code === 'address' ? 'invalid-argument' : 'unavailable', e.message, { why: e.code })
    throw new HttpsError('internal', 'The site couldn’t be read. Try again.')
  }
})

// ---- The waitlist (D-429): an email for a product that isn't out yet, on it only once its owner confirmed (D-432) ----

export const joinWaitlist = onRequest({ cors: ORIGINS, maxInstances: 2, secrets: [RESEND_API_KEY] }, async (req, res) => {
  const form = siteForm(req, res, readWaitlistBody, WaitlistError)
  if (!form) return
  const { lang, said: entry } = form
  const id = `${entry.product}_${sha256(entry.email)}`
  const pending = db().doc(`waitlistPending/${id}`)
  const [on, was] = await db().getAll(db().doc(`waitlist/${id}`), pending)
  // On the list already, or written to a moment ago: the same answer, so nobody learns who is on it, and no second mail.
  if (on.exists || (was.exists && Date.now() - (was.data()!.sentAt as number) < RESEND_AFTER_MS)) {
    res.json({ ok: true })
    return
  }
  if (!(await underCaller('waitlist', req, FORMS_FROM_ONE)) || !(await underLimit('confirm', CONFIRMS_A_DAY))) {
    res.status(429).json({ error: inLang(BUSY, lang) })
    return
  }
  const token = randomBytes(32).toString('hex')
  await pending.set({ ...entry, tokenHash: sha256(token), askedAt: FieldValue.serverTimestamp(), sentAt: Date.now() })
  if (!(await sendMail(confirmMail(entry, id, token)))) {
    await pending.delete()
    res.status(502).json({ error: inLang(MAIL_FAILED, lang) })
    return
  }
  res.json({ ok: true })
})

// The button on the page the email links to: a press, so a mail scanner opening the link confirms nothing.
export const confirmWaitlist = onRequest({ cors: ORIGINS, maxInstances: 2 }, async (req, res) => {
  const form = siteForm(req, res, readConfirmBody, WaitlistError)
  if (!form) return
  const { lang, said: asked } = form
  const { id, token } = asked
  const pending = db().doc(`waitlistPending/${id}`)
  const list = db().doc(`waitlist/${id}`)
  const done = await db().runTransaction(async (tx) => {
    const [p, on] = await tx.getAll(pending, list)
    if (!p.exists) return false
    const d = p.data()!
    if (Date.now() - (d.sentAt as number) > PENDING_KEPT_MS) return false
    if (!timingSafeEqual(Buffer.from(d.tokenHash as string, 'hex'), Buffer.from(sha256(token), 'hex'))) return false
    if (!on.exists) tx.create(list, { email: d.email, product: d.product, lang: d.lang === 'de' ? 'de' : 'en', askedAt: d.askedAt, createdAt: FieldValue.serverTimestamp(), confirmedAt: FieldValue.serverTimestamp() })
    tx.delete(pending)
    return true
  })
  if (done) res.json({ ok: true })
  else res.status(410).json({ error: inLang(LINK_USED, lang) })
})

// Unconfirmed addresses go after 7 days, and the day counters with them.
export const sweepPending = onSchedule({ schedule: 'every day 04:30', timeZone: 'Europe/Berlin', region: FIRESTORE_REGION }, async () => {
  const DAY = 24 * 60 * 60 * 1000
  for (const [path, field, kept] of [['waitlistPending', 'sentAt', PENDING_KEPT_MS], ['limits', 'at', 2 * DAY], ['signInLinks', 'at', LINK_KEPT_MS]] as const) {
    // In pieces, and an end to them: what's left goes the next day.
    for (let i = 0; i < 25; i++) {
      const old = await db().collection(path).where(field, '<', Date.now() - kept).limit(400).get()
      await Promise.all(old.docs.map((d) => d.ref.delete()))
      if (old.size < 400) break
    }
  }
})

// A new name on a waitlist: one email to the lab (D-431). A failed send is logged and dropped: the name is kept either way.
export const tellWaitlist = onDocumentCreated({ document: 'waitlist/{id}', region: FIRESTORE_REGION, secrets: [RESEND_API_KEY] }, async (event) => {
  const entry = event.data?.data() as WaitlistEntry | undefined
  if (!entry?.email) return
  let count: number | null = null
  try {
    count = (await db().collection('waitlist').where('product', '==', entry.product).count().get()).data().count
  } catch {
    count = null
  }
  await sendMail(waitlistNotice(entry, count))
})

// ---- The contact form (D-432): sent to the lab, kept nowhere else ----

export const contact = onRequest({ cors: ORIGINS, maxInstances: 2, secrets: [RESEND_API_KEY] }, async (req, res) => {
  const form = siteForm(req, res, readContactBody, ContactError)
  if (!form) return
  const { lang, said } = form
  if (!(await underCaller('contact', req, FORMS_FROM_ONE)) || !(await underLimit('contact', CONTACTS_A_DAY))) {
    res.status(429).json({ error: inLang(BUSY, lang) })
    return
  }
  if (!(await sendMail(contactMail(said)))) {
    res.status(502).json({ error: inLang(CONTACT_FAILED, lang) })
    return
  }
  res.json({ ok: true })
})

// ---- Deleting an account (D-432, account.ts) ----

// What they wrote in a shared workspace stays for the others, without their name; what only they could see goes.
async function leaveNameless(wid: string, uid: string) {
  const ws = db().doc(`workspaces/${wid}`)
  const gone = async (q: FirebaseFirestore.Query, patch: Record<string, unknown>) => {
    const w = db().bulkWriter()
    for (const d of (await q.get()).docs) void w.update(d.ref, patch)
    await w.close()
  }
  for (const c of ['documents', 'agentChats', 'reports']) {
    const mine = await ws.collection(c).where('uid', '==', uid).get()
    for (const d of mine.docs) if (d.data().shared !== true) await db().recursiveDelete(d.ref)
  }
  for (const c of ['documents', 'reports', 'threads']) await gone(ws.collection(c).where('uid', '==', uid), { name: GONE_NAME })
  await gone(ws.collection('threads').where('lastUid', '==', uid), { lastName: GONE_NAME })
  for (const t of await ws.collection('threads').listDocuments()) await gone(t.collection('messages').where('uid', '==', uid), { name: GONE_NAME })
  await gone(ws.collection('labels').where('uid', '==', uid), { author: GONE_NAME })
  const used = await ws.collection('aiUsage').where('uid', '==', uid).get()
  await Promise.all(used.docs.map((d) => d.ref.delete()))
  await ws.collection('threadReads').doc(uid).delete()
  await ws.collection('members').doc(uid).delete()
  const config = await configRef(wid).get()
  if (((config.data()?.allowed as string[] | undefined) ?? []).includes(uid)) await configRef(wid).update({ allowed: FieldValue.arrayRemove(uid) })
  await rtdb().ref(`presence/${wid}/${uid}`).remove()
}

export const deleteAccount = onCall({ cors: ORIGINS, timeoutSeconds: 540 }, async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in again.')
  if (!isFresh(req.auth?.token.auth_time, Date.now())) throw new HttpsError('failed-precondition', 'Sign in again to delete your account.')
  const mine = await db().collection('workspaces').where('memberIds', 'array-contains', uid).get()
  const blocked = mine.docs.filter((d) => fateOf(d.data() as Workspace, uid) === 'blocked')
  if (blocked.length) {
    throw new HttpsError('failed-precondition', `You are the only owner of ${blocked.map((d) => `"${String(d.data().name)}"`).join(', ')}. Make someone else an owner, or delete it, first. Nothing was deleted.`)
  }
  for (const { ref, id: wid } of mine.docs) {
    // Judged again in the transaction: someone may have joined, or the other owner left, since.
    const fate = await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref)
      const ws = snap.exists ? (snap.data() as Workspace) : null
      const now = ws && fateOf(ws, uid)
      if (now === 'delete') tx.delete(ref)
      if (now === 'leave') tx.update(ref, { memberIds: FieldValue.arrayRemove(uid), [`roles.${uid}`]: FieldValue.delete() })
      return now
    })
    if (fate === 'blocked') throw new HttpsError('aborted', 'Someone changed a workspace meanwhile. Try again.')
    if (fate === 'delete') {
      await db().recursiveDelete(ref)
      const codes = await db().collection('inviteCodes').where('workspaceId', '==', wid).get()
      const asks = await db().collection('joinRequests').where('workspaceId', '==', wid).get()
      await Promise.all([...codes.docs, ...asks.docs].map((d) => d.ref.delete()))
    }
    if (fate === 'leave') await leaveNameless(wid, uid)
  }
  const asked = await db().collection('joinRequests').where('uid', '==', uid).get()
  await Promise.all(asked.docs.map((d) => d.ref.delete()))
  const email = req.auth?.token.email?.toLowerCase()
  if (email && req.auth?.token.email_verified) {
    const invites = await db().collection('invites').where('email', '==', email).get()
    await Promise.all(invites.docs.map((d) => d.ref.delete()))
  }
  // The lab's key (D-434): what they spent this month stays with a hash of their email till the month ends, so signing up
  // again doesn't start it over; their standing goes.
  await (await import('./ledger/lab')).rememberGone(db(), uid, req.auth?.token.email_verified ? req.auth?.token.email : undefined)
  // The agent on the server (D-434): their runs, chats and keys, and what was kept for them.
  for (const c of ['agentRuns', 'agentThreads']) {
    const w = db().bulkWriter()
    for (const d of (await db().collection(c).where('uid', '==', uid).get()).docs) {
      if (c === 'agentRuns') void w.delete(db().doc(`aiSecrets/run_${d.id}`))
      void w.delete(d.ref)
    }
    await w.close()
  }
  await Promise.all(['openai', 'anthropic'].map((p) => db().doc(`aiSecrets/user_${uid}_${p}`).delete()))
  await Promise.all([rtdb().ref(`agentLive/${uid}`).remove(), rtdb().ref(`agentCtl/${uid}`).remove()])
  await getStorage().bucket().deleteFiles({ prefix: `agent/${uid}/`, force: true }).catch((e) => logger.warn('agent files left', { error: String(e) }))
  await db().recursiveDelete(db().doc(`users/${uid}`))
  await getAuth().deleteUser(uid)
  return { ok: true }
})

// ---- The agent on the server (D-434, docs/specs/agent-server.md; agent/serve.ts, loaded when one of these runs) ----

// The project's web key (public by design): what a person's own session on the server signs in with. Set at the deploy.
const WEB_API_KEY = defineString('WEB_API_KEY', { default: '' })
const RUN_SECONDS = 1800
// A turn still going this long before the task's end is kept and goes on in the next task.
const RUN_MARGIN_MS = 6 * 60_000

async function agent() {
  const [serve, { bucketKeep }] = await Promise.all([import('./agent/serve'), import('./agent/keep')])
  const deps: AgentDeps = {
    db: db(),
    rtdb: rtdb(),
    keep: bucketKeep(() => getStorage().bucket()),
    web: { projectId: PROJECT, apiKey: process.env.FUNCTIONS_EMULATOR === 'true' ? 'demo' : WEB_API_KEY.value() },
    secret: AI_KEY_SECRET.value(),
    ...(process.env.OPENAI_API_BASE ? { openai: process.env.OPENAI_API_BASE } : {}),
    enqueue: async (run) => {
      await getFunctions().taskQueue('locations/europe-west1/functions/runAgent').enqueue({ run }, { dispatchDeadlineSeconds: RUN_SECONDS })
    },
    log: (what, more) => logger.info(what, more ?? {}),
  }
  return { serve, deps }
}

// A refusal in the person's own words; anything else is ours to look at, and says nothing of itself.
async function answered<T>(go: (a: Awaited<ReturnType<typeof agent>>) => Promise<T>): Promise<T> {
  const a = await agent()
  try {
    return await go(a)
  } catch (e) {
    if (e instanceof a.serve.BadAsk) throw new HttpsError('invalid-argument', e.message)
    if (e instanceof a.serve.NotAMember) throw new HttpsError('permission-denied', 'You are not in this workspace.')
    if (e instanceof a.serve.Refused) throw new HttpsError(e.code, e.message)
    logger.error('agent call broke', { error: scrub(String((e as Error)?.message ?? e)) })
    throw new HttpsError('internal', "That didn't work; try again.")
  }
}

type Signed = { auth?: { uid: string; token: { name?: string; auth_time?: number; email?: string; email_verified?: boolean } } }
const callerOf = (req: Signed) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in again.')
  const t = req.auth.token
  return { uid: req.auth.uid, ...(t.name ? { name: String(t.name).slice(0, 80) } : {}), ...(t.email ? { email: String(t.email).toLowerCase(), emailVerified: t.email_verified === true } : {}) }
}

const agentCall = { secrets: [AI_KEY_SECRET], cors: ORIGINS, memory: '512MiB' as const }
export const startAgent = onCall(agentCall, (req) => answered(({ serve, deps }) => serve.startAgentRun(callerOf(req), req.data, deps)))
export const tellAgent = onCall(agentCall, (req) => answered(({ serve, deps }) => serve.tellAgent(callerOf(req), req.data, deps)))
export const agentChanges = onCall(agentCall, (req) => answered(({ serve, deps }) => serve.agentChanges(callerOf(req), req.data, deps)))

export const setOwnKey = onCall(agentCall, (req) => {
  const who = callerOf(req)
  if (!isFresh(req.auth?.token.auth_time, Date.now())) throw new HttpsError('failed-precondition', 'Sign in again to change your key.')
  return answered(({ serve, deps }) =>
    serve.setOwnAgentKey(who, req.data, {
      ...deps,
      // A free call that proves the key works.
      check: async (key, p) =>
        (p === 'openai'
          ? await fetch(`${OPENAI}/models`, { headers: { Authorization: `Bearer ${key}` } })
          : await fetch('https://api.anthropic.com/v1/models', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } })
        ).status,
    }),
  )
})

export const runAgent = onTaskDispatched(
  { secrets: [AI_KEY_SECRET], timeoutSeconds: RUN_SECONDS, memory: '1GiB', cpu: 1, concurrency: 8, maxInstances: 10, retryConfig: { maxAttempts: 8, minBackoffSeconds: 5, maxBackoffSeconds: 60 }, rateLimits: { maxConcurrentDispatches: 60 } },
  async (req) => {
    const run = (req.data as { run?: unknown })?.run
    if (typeof run !== 'string' || !/^[A-Za-z0-9]{1,64}$/.test(run)) return
    const { serve, deps } = await agent()
    let worked: string
    try {
      worked = await serve.workRun(run, { ...deps, deadline: Date.now() + RUN_SECONDS * 1000 - RUN_MARGIN_MS })
    } catch (e) {
      // Another worker holds it: not a failure, the task is simply tried again later.
      if (e instanceof serve.Held) {
        logger.info('run held elsewhere', { run })
        throw new Error('held')
      }
      throw e
    }
    logger.info('run worked', { run, worked })
  },
)

// ---- A site's picture, kept over time (D-526, docs/specs/media.md §8f; shots.ts) ----
// The page is drawn by `drawSite`, a function apart with no rights here (functions-browser/), which only this one may call.

const DRAW_URL = process.env.FUNCTIONS_EMULATOR === 'true' ? `http://127.0.0.1:5001/${PROJECT}/europe-west1/drawSite` : `https://europe-west1-${PROJECT}.cloudfunctions.net/drawSite`

// Who this function is, said to `drawSite` by Google's own word for it; nothing on the emulator.
async function asOurselves(): Promise<Record<string, string>> {
  if (process.env.FUNCTIONS_EMULATOR === 'true') return {}
  const r = await fetch(`http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(DRAW_URL)}`, { headers: { 'Metadata-Flavor': 'Google' } })
  if (!r.ok) throw new Error(`no identity: ${r.status}`)
  return { authorization: `Bearer ${await r.text()}` }
}

async function drawn(url: string): Promise<ShotPicture> {
  const r = await fetch(DRAW_URL, { method: 'POST', headers: { 'content-type': 'application/json', ...(await asOurselves()) }, body: JSON.stringify({ url }), signal: AbortSignal.timeout(58_000) })
  const said = (await r.json().catch(() => ({}))) as { code?: unknown }
  if (r.ok) return readPicture(said)
  if (r.status !== 422) logger.error('the browser failed', { status: r.status })
  throw new HttpsError('unavailable', refusalOf(said.code), { code: typeof said.code === 'string' ? said.code : 'internal' })
}

export const siteShot = onCall({ cors: ORIGINS, maxInstances: 4, timeoutSeconds: 65, memory: '512MiB' }, async (req) => {
  const uid = req.auth?.uid
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in again.')
  let ask: ShotAsk
  try {
    ask = readShotAsk(req.data)
  } catch (e) {
    throw new HttpsError('invalid-argument', e instanceof ShotError ? e.message : 'That can’t be done.')
  }
  const ws = await workspaceOf(ask.wid)
  const ref = db().doc(`workspaces/${ask.wid}/documents/${ask.docId}`)
  const link = await ref.get()
  if (!link.exists || link.get('kind') !== 'link' || !ws.memberIds.includes(uid) || !mayShoot(uid, ws.roles?.[uid], link.data()!)) throw new HttpsError('permission-denied', 'Only its author, or an owner or editor once it’s shared, can change its pictures.')
  const shots = ref.collection('shots')
  const bucket = getStorage().bucket()

  if (ask.do === 'drop') {
    const { shot } = ask
    const gone = await db().runTransaction(async (tx) => {
      const all = (await tx.get(shots)).docs.map((d) => ({ ...(d.data() as Shot), id: d.id }))
      const one = all.find((s) => s.id === shot)
      if (!one) return null
      const left = newestShot(all.filter((s) => s.id !== shot))
      tx.delete(shots.doc(shot).collection('words').doc('body'))
      tx.delete(shots.doc(shot))
      tx.update(ref, { shot: left ?? FieldValue.delete(), updatedAt: Date.now() })
      return one
    })
    if (gone) await Promise.all([gone.path, gone.thumb].map((p) => bucket.file(p).delete({ ignoreNotFound: true })))
    return { ok: true }
  }

  const full = new HttpsError('failed-precondition', `A link keeps ${SHOTS_MAX} pictures. Delete one first.`, { code: 'full' })
  if ((await shots.count().get()).data().count >= SHOTS_MAX) throw full
  if (!(await thisMinute(`shotmin_${uid}`, SHOTS_PER_MINUTE))) throw new HttpsError('resource-exhausted', 'Too many pictures just now. Try again in a minute.')
  if (!(await underLimit(`shot_${ask.wid}`, SHOTS_PER_DAY))) throw new HttpsError('resource-exhausted', 'This workspace has taken enough pictures today. Try again tomorrow.')
  const began = Date.now()
  let p: ShotPicture
  if (ask.do === 'own') p = ask.picture
  else {
    let url: URL
    try {
      url = readAddress(link.get('url'))
    } catch (e) {
      throw new HttpsError('invalid-argument', e instanceof LookError ? e.message : 'That isn’t a web address.')
    }
    try {
      p = await drawn(url.toString())
    } catch (e) {
      logger.info('site shot', { ok: false, ms: Date.now() - began })
      if (e instanceof HttpsError) throw e
      throw new HttpsError('unavailable', refusalOf((e as Error).name === 'TimeoutError' ? 'slow' : ''))
    }
  }
  const one = shots.doc()
  const at = `workspaces/${ask.wid}/documents/${ask.docId}/shot-${one.id}`
  const [path, thumb] = [`${at}.${p.ext}`, `${at}-thumb.${p.thumbExt}`]
  const drop = () => Promise.all([path, thumb].map((f) => bucket.file(f).delete({ ignoreNotFound: true }))).catch(() => {})
  try {
    await Promise.all([bucket.file(path).save(p.bytes, { contentType: p.type, resumable: false }), bucket.file(thumb).save(p.thumb, { contentType: p.thumbType, resumable: false })])
    const name = await getAuth().getUser(uid).then((u) => u.displayName ?? u.email ?? '', () => '')
    await db().runTransaction(async (tx) => {
      const [now, count] = [await tx.get(ref), (await tx.get(shots.count())).data().count]
      // Deleted or taken back while the page was drawn.
      if (!now.exists || !mayShoot(uid, ws.roles?.[uid], now.data()!)) throw new HttpsError('not-found', 'The link is gone.')
      if (count >= SHOTS_MAX) throw full
      const shot: Shot = { at: Date.now(), uid, name: name.slice(0, 200), by: ask.do === 'own' ? 'person' : 'site', path, thumb, width: p.width, height: p.height, ...(p.covered && { covered: true }) }
      tx.set(one, shot)
      if (p.words) tx.set(one.collection('words').doc('body'), { text: p.words })
      tx.update(ref, { shot: newestShot([{ ...shot, id: one.id }]), updatedAt: Date.now() })
    })
  } catch (e) {
    await drop()
    if (e instanceof HttpsError) throw e
    logger.error('shot not kept', { name: (e as Error).name })
    throw new HttpsError('internal', 'The picture couldn’t be kept. Try again.')
  }
  logger.info('site shot', { ok: true, own: ask.do === 'own', ms: Date.now() - began, bytes: p.bytes.length, covered: p.covered })
  return { shot: one.id, covered: p.covered }
})

// ---- A recording written out (D-521, docs/specs/media.md §8e; writeOut.ts) ----

const WRITE_OUT_QUEUE = 'locations/europe-west1/functions/runWriteOut'
export const writeOut = onCall(agentCall, (req) => {
  const who = callerOf(req)
  return answered(async ({ deps }) => {
    const { startWriteOut } = await import('./writeOut')
    return startWriteOut(who, req.data, {
      ...deps,
      enqueue: async (job) => {
        await getFunctions().taskQueue(WRITE_OUT_QUEUE).enqueue({ ...job }, { dispatchDeadlineSeconds: RUN_SECONDS })
      },
    })
  })
})

// Once: what it has written is kept as it goes, and asking again is the person's.
export const runWriteOut = onTaskDispatched({ secrets: [AI_KEY_SECRET], timeoutSeconds: RUN_SECONDS, memory: '1GiB', cpu: 1, concurrency: 1, maxInstances: 5, retryConfig: { maxAttempts: 1 }, rateLimits: { maxConcurrentDispatches: 5 } }, async (req) => {
  const { workWriteOut } = await import('./writeOut')
  const { default: ffmpeg } = await import('ffmpeg-static')
  const wrote = await workWriteOut(req.data as Parameters<typeof workWriteOut>[0], {
    db: db(),
    secret: AI_KEY_SECRET.value(),
    openai: OPENAI,
    ffmpeg: ffmpeg as unknown as string,
    fetchFile: async (path, to) => void (await getStorage().bucket().file(path).download({ destination: to })),
    log: (what, more) => logger.info(what, more ?? {}),
    deadline: Date.now() + RUN_SECONDS * 1000 - 60_000,
  })
  logger.info('write out ended', { wrote })
})

// Runs left by a worker that died, own keys left behind, live nodes of runs that ended (agent/serve.ts).
export const sweepAgent = onSchedule({ schedule: 'every 5 minutes', timeZone: 'Europe/Berlin', secrets: [AI_KEY_SECRET, RESEND_API_KEY], memory: '512MiB' }, async () => {
  const { serve, deps } = await agent()
  await serve.closeStale(deps)
  // The lab's mails about its key (§10), each once.
  await (await import('./ledger/alerts')).labAlerts(db(), sendMail).catch((e) => logger.error('lab alerts', { error: (e as Error).message }))
})

// ---- The lab's key (D-434, ledger/lab.ts): what a person reads of it and agrees to; what a lab admin changes ----

export const labStatus = onCall({ cors: ORIGINS }, async (req) => {
  const who = callerOf(req)
  const { labStatus: status } = await import('./ledger/lab')
  return status(db(), who)
})

export const agreeToLab = onCall({ cors: ORIGINS }, async (req) => {
  const who = callerOf(req)
  const { agreeToLab: agree } = await import('./ledger/lab')
  await agree(db(), who.uid)
  return { ok: true }
})

// A lab admin, signed in within the hour, for anything that changes the lab's key (§10).
async function labAdmin(req: Signed) {
  const who = callerOf(req)
  const lab = await import('./ledger/lab')
  if (!(await lab.isLabAdmin(db(), who.uid))) throw new HttpsError('permission-denied', 'Only a lab admin does this.')
  if (!isFresh(req.auth?.token.auth_time, Date.now())) throw new HttpsError('failed-precondition', 'Sign in again to change this.')
  return { who, lab }
}
const labCall = async <T,>(go: () => Promise<T>) => {
  try {
    return await go()
  } catch (e) {
    const { LabRefused } = await import('./ledger/lab')
    if (e instanceof LabRefused) throw new HttpsError('invalid-argument', e.message)
    throw e
  }
}

export const setLab = onCall({ cors: ORIGINS }, async (req) => {
  const { who, lab } = await labAdmin(req)
  const d = (req.data ?? {}) as Record<string, unknown>
  return labCall(() => lab.setLab(db(), who.uid, lab.readLabPatch(d), typeof d.reason === 'string' ? d.reason : undefined))
})

export const setLabKey = onCall({ secrets: [AI_KEY_SECRET], cors: ORIGINS }, async (req) => {
  const { who, lab } = await labAdmin(req)
  const key = (req.data as { key?: unknown } | undefined)?.key
  if (key === '' || key === null) return labCall(() => lab.setLabKey(db(), who.uid, null, null)).then(() => ({ keyHint: null }))
  const clean = typeof key === 'string' ? key.trim() : ''
  if (!/^sk-(?!ant-)[A-Za-z0-9_-]{20,300}$/.test(clean)) throw new HttpsError('invalid-argument', "That doesn't look like an OpenAI API key.")
  const check = await fetch(`${OPENAI}/models`, { headers: { Authorization: `Bearer ${clean}` } })
  if (!check.ok) throw new HttpsError('failed-precondition', check.status === 401 ? "OpenAI didn't accept this key." : `OpenAI answered ${check.status}.`)
  const keyHint = `${clean.slice(0, 3)}…${clean.slice(-4)}`
  await labCall(() => lab.setLabKey(db(), who.uid, { ...encrypt(clean), setBy: who.uid, setAt: Date.now() }, keyHint))
  return { keyHint }
})

export const setLabPerson = onCall({ cors: ORIGINS }, async (req) => {
  const { who, lab } = await labAdmin(req)
  const d = (req.data ?? {}) as { uid?: unknown; blocked?: unknown; personCents?: unknown; reason?: unknown }
  if (typeof d.uid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(d.uid)) throw new HttpsError('invalid-argument', 'Who?')
  if (typeof d.reason !== 'string' || !d.reason.trim()) throw new HttpsError('invalid-argument', 'Say why: it goes in the audit log.')
  const personCents = d.personCents === undefined ? undefined : d.personCents === null ? null : typeof d.personCents === 'number' && Number.isInteger(d.personCents) && d.personCents >= 0 && d.personCents <= 10_000_000 ? d.personCents : undefined
  await labCall(() => lab.setLabPerson(db(), who.uid, d.uid as string, { ...(typeof d.blocked === 'boolean' ? { blocked: d.blocked } : {}), ...(personCents !== undefined ? { personCents } : {}) }, d.reason as string))
  return { ok: true }
})

export const inviteToLab = onCall({ cors: ORIGINS }, async (req) => {
  const { who, lab } = await labAdmin(req)
  const d = (req.data ?? {}) as { email?: unknown; on?: unknown }
  if (typeof d.email !== 'string') throw new HttpsError('invalid-argument', "That isn't an email address.")
  await labCall(() => lab.inviteToLab(db(), who.uid, d.email as string, d.on !== false))
  return { ok: true }
})

// The backoffice (D-434, §10): North Star's key this month in one read, and stopping a run paid by it.
export const labBoard = onCall({ cors: ORIGINS, memory: '512MiB' }, async (req) => {
  const who = callerOf(req)
  const lab = await import('./ledger/lab')
  if (!(await lab.isLabAdmin(db(), who.uid))) throw new HttpsError('permission-denied', 'Only a lab admin does this.')
  const { board } = await import('./ledger/board')
  return board(db(), getAuth())
})

export const labStopRun = onCall({ cors: ORIGINS }, async (req) => {
  const who = callerOf(req)
  const lab = await import('./ledger/lab')
  if (!(await lab.isLabAdmin(db(), who.uid))) throw new HttpsError('permission-denied', 'Only a lab admin does this.')
  const id = (req.data as { run?: unknown } | undefined)?.run
  if (typeof id !== 'string' || !/^[A-Za-z0-9]{1,40}$/.test(id)) throw new HttpsError('invalid-argument', 'Which run?')
  const run = (await db().doc(`agentRuns/${id}`).get()).data() as { uid: string; paidBy: string; status: string } | undefined
  if (!run || run.paidBy !== 'lab') throw new HttpsError('not-found', "No run of North Star's key by that id.")
  if (run.status !== 'running' && run.status !== 'queued') return { ok: true, already: run.status }
  const { audited } = await import('./ledger/audit')
  await audited(db(), async () => ({ entry: { what: 'lab key: run stopped', by: who.uid, to: { run: id, uid: run.uid } }, value: null }))
  await rtdb().ref(`agentCtl/${run.uid}/${id}/stop`).set(true)
  return { ok: true }
})

