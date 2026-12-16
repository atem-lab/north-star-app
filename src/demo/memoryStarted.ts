// Firebase started in memory (D-494), and who is signed in listened to, as the app's boot does: imported second by the
// demo realm's and the gallery's entries, right after inMemory.ts chose memory and before anything that reads
// Firestore loads (data/store.ts makes it as it loads, from the Firebase started here).
import { startFirebase } from '../data/firebase'
import { startAuth } from '../data/auth'

startFirebase()
startAuth()
