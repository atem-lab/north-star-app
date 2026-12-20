// The UI is built from the kit (D-326, docs/foundation-audit-2026-10-31.md): outside src/ui, counts what the kit already
// is (a raw <button>, <input>, <textarea>, an own role="dialog" or portal; in CSS a bracket drawn by hand, a caps label
// declared by hand, the old `small`/`button` composes) and fails when a file has more than scripts/kit-baseline.json
// allows. The baseline only shrinks: moving an area onto the kit lowers it (`--write`), and a count under its baseline
// is refused until that is done, so freed room can't be used again. A line that truly needs its own
// says why with `// kit-ok: why` (TSX) or `/* kit-ok: why */` (CSS). `--admit <rule>` takes today's hits of a rule that's
// new into the baseline once (the rule then only stops new ones).
// Behaviour too (D-391, docs/specs/shared-code.md R4.1), the `code` rules: what has one shared home and got written
// again by hand: a key or pointer listener on the window (ui/foundation: useEscapeLayer, useDismiss, dragPointer,
// pressDrag, panPointer, keysTaken), a frame loop (motion.ts' tween), local or session storage (state/local.ts), a text or list cut
// at a typed number in model/, ops/ or data/ (model/limits.ts), a raw <button>/<input>/<textarea> inside the kit's
// patterns (its primitives), a view telling a piece kind apart by name outside its folder (the kind record, R4.7). They
// look in .ts too, and inside src/ui. Today's are in the baseline and counted apart.
//   npm run check:kit            check
//   npm run check:kit -- --list  print every hit, file by file
//   npm run check:kit -- --write lower the baseline to today's counts (never raises it)
import fs from 'node:fs'
import path from 'node:path'
import { root, walk } from './lib.mjs'
import { TYPE_NAME } from './kit-type-name.mjs'

const baselinePath = path.join(root, 'scripts/kit-baseline.json')
// The kit itself and tests. The dev-only gallery, its examples and the demo realm's stage are read too (D-400: the
// repeats of round 2 had gathered where no check looked), counted apart as the dev pages.
const skip = [/^src\/ui\//, /\.test\.tsx?$/]
const dev = (file) => /^src\/(?:gallery|demo)\//.test(file) || /\.gallery\.tsx$/.test(file)

const RULES = {
  tsx: [
    ['button', /<button\b/g],
    ['input', /<input\b/g],
    ['textarea', /<textarea\b/g],
    ['dialog', /role="dialog"/g],
    ['portal', /createPortal\(/g],
    // D-338's round: a menu hosted by hand (the kit's ContextMenu, Menu or InPlaceMenu hosts PromptPanel), a `[verb]`'s brackets drawn
    // in spans (Button, or Button `look` inside a target), a text cap typed as a number (model/limits.ts).
    ['menuHost', /<(?:MenuPanel|PromptPanel)\b/g],
    ['bracketSpan', /<span[^>]*>\s*[[\]]\s*<\/span>/g],
    ['rawLimit', /maxLength=\{\d+\}/g],
    // D-508: a glyph alone filled at rest (every icon button is filled only when pointed at; at most one primary, with
    // words), and a key written into a button's hover words (keys are shown only in `?` and the lessons, D-344, D-355).
    ['filledGlyph', /<Button\b[^>]*\bicon\b[^>]*\btone="primary"|<Button\b[^>]*\btone="primary"[^>]*\bicon\b/g],
    ['keyInWord', /title=\{?[`'"][^`'"]*\((?:⌘|⇧|Enter|Esc|Backspace|Delete|\d|-)[^)]*\)[`'"]/g],
    // D-528: an icon drawn in place: every icon comes from the catalog (src/ui/icons), by its meaning. A picture that
    // isn't an icon (a canvas's map, a cursor, a link's line) says so with `// kit-ok: a picture…`. The kit too.
    ['rawIcon', /<svg\b/g, /^src\/ui\/icons\//],
    // D-358: a card's colour under its old second name (CARD_TONE, ui/foundation/cardTone.ts).
    ['typeAccent', /\bTYPE_ACCENT\b/g],
  ],
  css: [
    ['bracket', /content:\s*['"][[\]]['"]/g],
    ['caps', /text-transform:\s*uppercase/g],
    ['small', /composes:\s*\w+\s+from\s+['"][^'"]*Button\.module\.css['"]/g],
    // D-338's round: numbers made by a CSS counter (the kit's Num), a piece's graphite drawn by hand (PieceCard).
    ['counter', /counter-increment\s*:/g],
    ['pieceSurface', /background:\s*var\(--piece\)\s*;/g],
    // D-358: a card's face or edge drawn by hand (its type's tint, its colour down the left): CardFace, CardRow in
    // src/views/workspace/cards/, where they're allowed.
    ['cardFace', /var\(--card-tint\)/g, /^src\/views\/workspace\/cards\//],
    ['cardEdge', /inset var\(--(?:w-card-edge|line-w-bold)\) 0 0 var\(--(?:type|tone)\b/g, /^src\/views\/workspace\/cards\//],
    // D-377: a scroll bar styled by hand (global.css draws them all, from the --scroll-* tokens): in Chrome it silently
    // brings the system's bar back on that element. The kit too: see `everywhere`.
    ['scrollbar', /::-webkit-scrollbar|scrollbar-(?:width|color)\s*:/g],
    // D-384: "on" written again (the line under a pressed control): it's written once, in Button.module.css, and everything
    // that can be on composes it.  The kit too: see `everywhere`.
    ['onLook', /inset 0 calc\(-1 \* var\(--line-w\)\) 0 var\(--(?:accent|button-on)/g],
    // D-387, D-393: a corner L drawn by hand. A surface is round with a line, what's selected has Marks, a console is a
    // pill: nothing draws its own L's, and the token they were sized by is gone. The kit too: see `everywhere`.
    ['cornerMark', /var\(--corner-mark\)/g],
    // D-482: a window's or a menu's head on paper drawn by hand (Window's head, PromptPanel's `head` with MenuHead), and
    // a menu's frame put on by hand (PromptFrame is the kit's: Menu, ContextMenu, InPlaceMenu, the finder hold it).
    ['paperHead', /background:\s*var\(--paper\)/g],
    ['menuFrame', /composes:\s*frame\s+from\s+['"][^'"]*PromptFrame\.module\.css['"]/g],
  ],
}

// Behaviour written by hand (D-391): [name, pattern, where it's at home (exempt), where it looks (unset: all of src)].
// A comment line is never counted.
RULES.code = [
  ['windowKeys', /\b(?:window|document)\.addEventListener\(\s*['"](?:key|pointer|mouse|wheel|click|contextmenu)/g, /^src\/ui\/foundation\//],
  // A loop: the frame's own function handed back to requestAnimationFrame (a one-off passes an arrow). The backdrop's
  // loop is the kit's, so src/backdrop has none of its own.
  ['rafLoop', /requestAnimationFrame\(\s*[A-Za-z_$][\w$.]*\s*\)/g, /^src\/ui\/foundation\//],
  ['storage', /\b(?:local|session)Storage\./g, /^src\/state\/local\.ts$/],
  // D-453: "loading…", "saving…" written where something waits. Waiting is shown by the kit (Soft, Loading, Light,
  // `<Button working>`), which is its home.
  ['waitWord', /\b(?:loading|saving|sending|checking|deleting|importing|exporting|uploading|packing|thinking|asking|reading|opening)\b[^'"`<{}\n]*(?:…|\.\.\.)/gi, /^src\/ui\//],
  ['rawCut', /\.slice\(0,\s*\d{2,}\)|\.length\s*(?:>=?|<=?)\s*\d{2,}/g, /^src\/model\/limits\.ts$/, /^src\/(?:model|ops|data)\//],
  // The raw element's homes are the primitives that are it.
  ['kitRaw', /<(?:button|input|textarea)\b/g, /^src\/ui\/primitives\/(?:Button|Checkbox|Chip|Field|Tabs|Slider)\.tsx$/, /^src\/ui\//],
  // R4.7: a view telling a piece kind apart by its name, outside that kind's own folder and the kind record
  // (canvas/pieceKinds.tsx): what a kind draws, its dock, setup, console, box and finder are the record's, so a new kind
  // is one entry there and not a hunt through the views.
  ['kindSwitch', /[!=]==\s*'(?:matrix|table|documents|document|kanban|timeline)'(?!\w)|case\s+'(?:matrix|table|documents|document|kanban|timeline)'\s*:/g, /^src\/views\/workspace\/(?:matrix|table|deck|documents)\/|^src\/views\/workspace\/canvas\/pieceKinds\.tsx$/, /^src\/views\//],
  // D-458: code that comes later is a part, declared in a `*.parts.ts` file (state/part.ts): one way to wait for it, to
  // fail, to be fetched ahead, and measured. A type written `import('…').X` is not a load.
  ['laterCode', /(?<![:<]\s?)\bimport\(|\blazy\(/g, /\.parts\.ts$/],
  // D-458: a live read is a source (data/live.ts): shared by everyone who reads the same key, answered the same three
  // ways, measured. The hooks built on it (data/hooks.ts) are its home; a listener written by hand is none of that.
  // One-time reads are counted with them: each is a wait someone sees and nothing measures.
  ['rawRead', /\b(?:onSnapshot|getDocs?|getDocFromCache|getDocsFromServer|getCountFromServer|onValue|onChildAdded|onChildRemoved|httpsCallable|getBlob|getBytes|getDownloadURL)\(/g, /^src\/data\/(?:hooks|live|reads|firebase)\.ts$|^src\/memory\//],
  // D-458: a write is made through data/writes.ts (counted: where it went, how many times), or through `tracked` for
  // the workspace's own content. The Realtime Database's writers have everyday names (`set`, `update`, `remove`), so
  // there it is the import that is refused.
  ['rawWrite', /\b(?:setDoc|updateDoc|deleteDoc|addDoc|writeBatch|uploadBytes|uploadBytesResumable|uploadString|deleteObject)\(|import \{[^}]*\b(?:set|update|remove|push|runTransaction|onDisconnect)\b[^}]*\} from '(?:firebase|[./]*\/?backend)\/database'/g, /^src\/data\/writes\.ts$|^src\/memory\//],
  // D-458: a failure that vanishes. In the data layer a failure nobody waits for is handed to `noted(what)`
  // (state/loads.ts), which says it once in the console; anything else goes on to whoever asked.
  ['silentFail', /\.catch\(\(\) => \{\}\)/g, undefined, /^src\/data\//],
  // D15 (docs/specs/demo-seam.md): Firebase is reached only through the backend's ports (data/backend/), so a page can
  // answer them with Firebase in memory instead; one path for every page, no made-up one beside it.
  ['rawBackend', /(?:from\s+|import\()'firebase\/[a-z]+'/g, /^src\/data\/backend\/|^src\/memory\//],
  // A made-up data path beside the real one (a demo flag, a setter for a demo's lists): a page with no Firebase plants
  // a world in Firebase in memory instead (src/memory/world.ts).
  ['demoPath', /\b(?:isDemo|setDemo[A-Z]\w*|__northStarDemo)\b/g, /^$/],
  // A request made with fetch: counted where it is made, through state/net.ts' `request(what)`.
  ['rawFetch', /(?<![\w.$])fetch\(/g, /^src\/state\/net\.ts$/],
  // D-499 (docs/specs/card-types.md, phase 1): a card type told apart by its name (a test, a case, a map keyed by the
  // six): read what the type has from its definition (model/cardTypes.ts: typeDef, typeMap, its abilities, relations,
  // panel), so a type someone makes works everywhere. Its home is the Founder pack and the ids' union in cards.ts;
  // made-up data in the dev pages and Firebase in memory names types as data, not as a test; so does the agent's stand-in
  // model (agent/devStub*), which plays a model writing a type's word. The forms it catches: scripts/kit-type-name.mjs.
  ['typeName', TYPE_NAME, /^src\/model\/(?:cards\.ts|packs\/)|^src\/(?:demo|gallery|memory|situations)\/|^src\/agent\/devStub|\.gallery\.tsx$|\.situation\.ts$/],
]
const HINT = {
  windowKeys: 'a key or pointer listener on the window: use ui/foundation (useEscapeLayer, useDismiss, pressDrag, dragPointer, panPointer, keysTaken)',
  rafLoop: "a frame loop by hand: use ui/foundation/motion.ts' tween()",
  waitWord: 'a waiting word written by hand ("loading…"): show it with the kit (docs/specs/waiting.md): Soft for what isn\'t there yet, Loading for a line, <Button working>, Light',
  storage: 'local or session storage by hand: use state/local.ts (readLocal, readLocalJson, keepLocal, readSession, keepSession)',
  rawCut: 'a cut at a typed number: name it in model/limits.ts and import it',
  kitRaw: 'a raw element inside the kit: build the pattern from the primitives (Button, Field, Checkbox…)',
  laterCode: 'code loaded later by hand (import(), lazy()): declare it as a part in a *.parts.ts file beside what uses it (state/part.ts, docs/specs/loads.md), then part.load() in a handler or <PartView> to draw it',
  rawRead: 'a read from the server written by hand: in a component read it with the query hooks (data/hooks.ts: useQuery, useDoc, usePaged); elsewhere with data/reads.ts (fetchDoc, fetchDocs, fetchFile, watchDoc, watchQuery, watchValue…), a server function with callFunction (data/firebase.ts): measured, and a live one says what a failure does (docs/specs/loads.md)',
  rawWrite: "a write to the server written by hand: the workspace's own content goes through tracked() (data/history.ts: its undo step, and refused while the workspace is not whole); anything else through data/writes.ts (putDoc, patchDoc, dropDoc, addOne, newBatch, sendFile, rtSet, rtUpdate, rtRemove…), which counts it",
  silentFail: "a failure thrown away with .catch(() => {}): hand it to noted('what was being done') (state/loads.ts) if nobody waits for it, so it is said once in the console; else let it go on to whoever asked",
  rawBackend: "Firebase imported by hand: import it from its port (data/backend/firestore, auth, database, app, functions, storage), which every page answers with its own adapter (docs/specs/demo-seam.md)",
  demoPath: "a made-up data path (isDemo, a setDemo…, __northStarDemo): plant what the page shows in Firebase in memory (src/memory/world.ts: plant, plantMore) and let the app's own data code read it (docs/specs/demo-seam.md)",
  rawFetch: "a bare fetch(): make the request with state/net.ts' request(what)(url, init), which counts it (its name and how long it took, never what was sent)",
  typeName: "a card type told apart by its name: read it from the type's definition (model/cardTypes.ts: typeDef(type).abilities, .lists, .panel, .relations, .role; typeMap for a value per type), or say why with kit-ok",
  kindSwitch: "a piece kind told apart by its name in a view: read it from the kind record (canvas/pieceKinds.tsx: PIECE_KINDS, kindRecord, LensTools, LensSetup), or say why with kit-ok",
}
const isCode = (name) => name in HINT
// Where the code rules never look: tests.
const codeSkip = [/\.test\.tsx?$/, /\.d\.ts$/]

// Rules that hold inside the kit as well, where the others don't look.
const everywhere = new Set(['scrollbar', 'onLook', 'cornerMark', 'rawIcon'])

const skipped = (file) => skip.some((r) => r.test(file))

function count(file) {
  const kinds = file.endsWith('.css') ? ['css'] : file.endsWith('.tsx') ? ['tsx', 'code'] : ['code']
  const lines = fs.readFileSync(path.join(root, file), 'utf8').split('\n')
  const hits = []
  lines.forEach((line, i) => {
    if (/kit-ok/.test(line)) return
    for (const kind of kinds)
      for (const [name, re, home, scope] of RULES[kind]) {
        if (home?.test(file)) continue
        if (kind === 'code') {
          if (codeSkip.some((r) => r.test(file)) || (scope && !scope.test(file)) || /^\s*(?:\/\/|\*|\/\*)/.test(line)) continue
        } else if (skipped(file) && !everywhere.has(name)) continue
        for (const _ of line.matchAll(re)) hits.push({ name, line: i + 1, text: line.trim() })
      }
  })
  return hits
}

const files = walk('src', /\.(tsx?|module\.css)$/)
const now = {}
const all = {}
for (const f of files) {
  const hits = count(f)
  if (!hits.length) continue
  all[f] = hits
  now[f] = hits.reduce((m, h) => ((m[h.name] = (m[h.name] ?? 0) + 1), m), {})
}

const args = process.argv.slice(2)
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : null

if (args.includes('--list')) {
  for (const [f, hits] of Object.entries(all)) {
    console.log(f)
    for (const h of hits) console.log(`  ${h.line} ${h.name}: ${h.text.slice(0, 110)}`)
  }
}

// A rule just added: today's hits of it go into the baseline, once, so it stops only new ones (`--admit menuHost`).
const admit = args.flatMap((a, i) => (a === '--admit' ? [args[i + 1]] : []))
if (admit.length && baseline) {
  for (const [f, c] of Object.entries(now))
    for (const k of admit) if (c[k] && !baseline[f]?.[k]) (baseline[f] ??= {})[k] = c[k]
  const sorted = Object.fromEntries(Object.keys(baseline).sort().map((k) => [k, baseline[k]]))
  fs.writeFileSync(baselinePath, JSON.stringify(sorted, null, 2) + '\n')
  console.log(`check:kit: admitted today's ${admit.join(', ')} into the baseline`)
  process.exit(0)
}

if (args.includes('--write')) {
  // Never raises: a file's count is today's or its baseline's, whichever is lower; a file not in the baseline is taken
  // as it is only when there is no baseline yet.
  const next = {}
  for (const [f, c] of Object.entries(now)) {
    const was = baseline?.[f]
    if (baseline && !was) continue
    const kinds = {}
    for (const [k, n] of Object.entries(c)) {
      const m = was ? Math.min(n, was[k] ?? 0) : n
      if (m) kinds[k] = m
    }
    if (Object.keys(kinds).length) next[f] = kinds
  }
  const sorted = Object.fromEntries(Object.keys(next).sort().map((k) => [k, next[k]]))
  fs.writeFileSync(baselinePath, JSON.stringify(sorted, null, 2) + '\n')
  const total = Object.values(sorted).reduce((s, c) => s + Object.values(c).reduce((a, b) => a + b, 0), 0)
  console.log(`check:kit: baseline written, ${total} hand-made in ${Object.keys(sorted).length} files`)
  process.exit(0)
}

if (!baseline) {
  console.error('check:kit: no scripts/kit-baseline.json yet (npm run check:kit -- --write)')
  process.exit(1)
}

const over = []
const under = []
for (const [f, c] of Object.entries(now))
  for (const [k, n] of Object.entries(c)) {
    const allowed = baseline[f]?.[k] ?? 0
    if (n > allowed) over.push(`${f}: ${k} ${n} (baseline ${allowed})`)
  }
for (const [f, c] of Object.entries(baseline))
  for (const [k, n] of Object.entries(c)) if ((now[f]?.[k] ?? 0) < n) under.push(`${f}: ${k} ${now[f]?.[k] ?? 0} (baseline ${n})`)

// Hand-made UI and behaviour by hand are counted apart: the first is at 0 and stays there.
const sum = (pick) => {
  let n = 0
  const files = new Set()
  for (const [f, c] of Object.entries(now)) for (const [k, v] of Object.entries(c)) if (pick(k, f)) ((n += v), files.add(f))
  return [n, files.size]
}
const [ui, uiFiles] = sum((k, f) => !isCode(k) && !dev(f))
const [code, codeFiles] = sum((k, f) => isCode(k) && !dev(f))
const [devs, devFiles] = sum((_, f) => dev(f))
if (over.length) {
  const hints = [...new Set(over.map((o) => o.split(': ')[1].split(' ')[0]).filter(isCode))].map((k) => `  ${k}: ${HINT[k]}`)
  console.error(
    `check:kit: more by hand than the baseline allows (use the kit in src/ui, D-326, or the shared code, D-391; or say why with kit-ok):\n  ${over.join('\n  ')}` +
      (hints.length ? `\n${hints.join('\n')}` : ''),
  )
  process.exit(1)
}
// Less than the baseline allows: the room that was freed is taken away at once (the user, 2026-12-03: what was put
// right must not be done again in the place it left). Until the baseline is lowered, nothing passes.
if (under.length) {
  console.error(`check:kit: less by hand than the baseline says, which is good; lower the baseline so it stays so (npm run check:kit -- --write):\n  ${under.join('\n  ')}`)
  process.exit(1)
}
console.log(
  `check:kit: ${ui} hand-made left in ${uiFiles} files; behaviour by hand: ${code} in ${codeFiles} files; the dev pages (gallery, examples, demo): ${devs} in ${devFiles} files (in the baseline, only shrinks)`,
)
