// Firebase started for the evals' emulator modes, before src/data/store.ts loads: it makes Firestore from an app already
// started (in the app, src/app/boot.ts starts it). Imported first by evals/emulator.ts.
import { startFirebase } from '../src/data/firebase'

startFirebase()
