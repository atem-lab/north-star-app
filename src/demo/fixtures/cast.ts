// The one cast of made-up people (D-494, docs/specs/demo-seam.md): everyone a page with no Firebase shows, the same
// person under the same id everywhere: the situations' stage signs them in (`?person=`), the fixtures give them work.
// Imports nothing: the stage reads it as it starts, before anything of the app's has loaded.
export const CAST = {
  you: { uid: 'demo', name: 'Sam Kaya', email: 'sam@example.com' },
  ayla: { uid: 'u-ayla', name: 'Ayla Demir', email: 'ayla@example.com' },
  jonas: { uid: 'u-jonas', name: 'Jonas Weber', email: 'jonas@example.com' },
  lena: { uid: 'u-lena', name: 'Lena Hoffmann', email: 'lena@example.com' },
  noor: { uid: 'u-new', name: 'Noor Haddad', email: 'noor@example.com' },
  ines: { uid: 'u-invited', name: 'Ines Costa', email: 'ines@example.com' },
  arda: { uid: 'u-asking', name: 'Arda Yıldız', email: 'arda@example.com' },
}

// The one watching a demo, in the demo's own word for them: the cast's `you`.
export const DEMO_USER = { uid: CAST.you.uid, name: 'You' }

// The cast as Firebase in memory names them (a workspace's members are named from it), the watcher as "You".
export const CAST_PEOPLE = Object.values(CAST).map((p) => (p.uid === DEMO_USER.uid ? { ...p, name: DEMO_USER.name } : p))
