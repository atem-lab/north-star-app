// The only entry point to Firebase. All DB access goes through src/data/ (CLAUDE.md).
// The web config is public by design; security lives in firestore.rules / database.rules.json.
// Here: the app and the sign-in, all the landing needs (D-451). Firestore and the Realtime Database are store.ts',
// loaded with the first signed-in page; Functions and Storage load when something asks (below).
import { initializeApp, type FirebaseApp } from './backend/app'
import { connectAuthEmulator, getAuth, type Auth } from './backend/auth'
import type { Functions } from './backend/functions'
import type { FirebaseStorage } from './backend/storage'
import { firebaseFunctions, firebaseStorage } from './data.parts'
import { loadBegan } from '../state/loads'
import { faulty } from '../situations/faults'

const env = import.meta.env

// `npm run dev:emu`: talk to local emulators with a `demo-` project, so nothing can reach production.
export const useEmulators = env.VITE_USE_EMULATORS === 'true'

const config = useEmulators
  ? {
      apiKey: 'demo-key',
      authDomain: 'localhost',
      projectId: 'demo-north-star',
      databaseURL: 'http://127.0.0.1:9010?ns=demo-north-star-default-rtdb',
      storageBucket: 'demo-north-star.appspot.com',
      appId: 'demo-app',
    }
  : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      databaseURL: env.VITE_FIREBASE_DATABASE_URL,
      // Projects made since late 2024 get a `<project>.firebasestorage.app` bucket.
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || (env.VITE_FIREBASE_PROJECT_ID && `${env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`),
      appId: env.VITE_FIREBASE_APP_ID,
    }

export const isConfigured = Boolean(config.apiKey && config.projectId)

type Services = { app: FirebaseApp; auth: Auth }

// Our Cloud Functions live next to the Realtime Database (D-079).
const REGION = 'europe-west1'

// An HTTP function's address (the workspace key's `ai`, D-427): the emulator's on 5001, else the region's.
export function functionUrl(name: string): string | null {
  const project = firebase?.app.options.projectId
  if (!project) return null
  return useEmulators ? `http://127.0.0.1:5001/${project}/${REGION}/${name}` : `https://${REGION}-${project}.cloudfunctions.net/${name}`
}

// The onboarding's demo realm (demo.html, D-315): its own page in a sealed frame, drawing the real components on made-up
// data. demo.html sets the flag before any module loads, so nothing there ever reaches Firebase.
export const isDemo = typeof window !== 'undefined' && (window as { __northStarDemo?: boolean }).__northStarDemo === true

// Null until boot starts it (`startFirebase`, src/app/boot.ts), and without the VITE_FIREBASE_* vars, so the UI can
// still render (e.g. local design work); always in the demo realm and the gallery, which never start it.
export let firebase: Services | null = null

export function startFirebase() {
  if (firebase || !isConfigured || isDemo) return
  firebase = init()
}

function init(): Services {
  const app = initializeApp(config)
  const auth = getAuth(app)
  if (useEmulators) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  return { app, auth }
}

// Cloud Functions (the workspace key, D-079) and Storage (documents' files, D-232) are parts of their own (D-451): each
// loads the first time something asks for it, so neither is in the first load nor in a page that never calls them.
let functions: Promise<Functions> | null = null
let storage: Promise<FirebaseStorage> | null = null

function functionsOf(): Promise<Functions> {
  if (!firebase) return Promise.reject(new Error('Firebase is not configured'))
  const { app } = firebase
  return (functions ??= firebaseFunctions.load().then(({ getFunctions, connectFunctionsEmulator }) => {
    const f = getFunctions(app, REGION)
    if (useEmulators) connectFunctionsEmulator(f, '127.0.0.1', 5001)
    return f
  }))
}

// A callable function's answer; a refusal comes back as an Error in the function's own words (never the SDK's code).
// The one way a server function is called (check:kit's `rawRead` refuses `httpsCallable` anywhere else), counted in
// the loads list by its name and how long it took, never by what was sent (D-458). `timeout`: for one that may take
// longer than the SDK waits.
export async function callFunction<T>(name: string, data: unknown, fallback: string, opts: { timeout?: number } = {}): Promise<T> {
  const answered = loadBegan('call', `function: ${name}`)
  try {
    const [f, { httpsCallable }] = await Promise.all([functionsOf(), firebaseFunctions.load()])
    const go = () => httpsCallable(f, name, opts)(data)
    const got = (await (import.meta.env.DEV ? faulty('call', `function: ${name}`, go) : go())).data as T
    answered()
    return got
  } catch (e) {
    answered({ failed: true })
    throw new Error((e as Error)?.message || fallback)
  }
}

export function storageOf(): Promise<FirebaseStorage> {
  if (!firebase) return Promise.reject(new Error('Firebase is not configured'))
  const { app } = firebase
  return (storage ??= firebaseStorage.load().then(({ getStorage, connectStorageEmulator }) => {
    const s = getStorage(app)
    if (useEmulators) connectStorageEmulator(s, '127.0.0.1', 9199)
    return s
  }))
}
