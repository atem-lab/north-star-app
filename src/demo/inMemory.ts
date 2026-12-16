// The first module of the pages with no Firebase of their own, the demo realm and the gallery (D-494,
// docs/specs/demo-seam.md): the backend's ports answered by Firebase in memory, the cast's `you` signed in (in the
// demo's word for them, "You"), nothing kept past the page. What each shows is planted by whoever shows it (a world,
// src/memory/world.ts). Imported first, before anything reads a port: it imports none itself. The page starts
// Firebase after, as the app's boot does. In the demo's build its config has already made memory the backend
// (vite.demo.config.ts); choosing it here says so on the dev server.
import { chooseBackend } from '../data/backend/choose'
import { memory, memoryBackend } from '../memory'
import { CAST, DEMO_USER } from './fixtures/cast'

memory.host = { ...memory.host, people: [{ ...CAST.you, name: DEMO_USER.name }] }
memory.host.session.set('person', CAST.you.uid)
chooseBackend(memoryBackend)
