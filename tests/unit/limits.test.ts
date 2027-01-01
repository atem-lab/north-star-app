// src/model/limits.ts and firestore.rules hold the same numbers (D-325): the rules can't import them, so this reads the
// rules and checks each limit against the line that enforces it. A change to either side fails here until both agree.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as L from '../../src/model/limits'
// Named apart from `L`: knip reads `L.X` as the only names `L` is used for, and would call the rest unused.
import { AUDIO_BYTES_MAX, SPOKEN_LINES_MAX, FILE_BYTES_MAX, OWN_TYPE_FIELDS_MAX, OWN_TYPE_ID_MAX, OWN_TYPE_NAME_MAX, OWN_TYPE_OPTION_MAX } from '../../src/model/limits'
import { base64Length } from '../../src/model/base64'

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
// Writing together's packets live in RTDB (D-426), as base64: its rules cap their length.
const rtdbRules = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8')
const base64Cap = (field: string) => num(rtdbRules, new RegExp(`"${field}": \\{\\s*"\\.validate": "newData\\.isString\\(\\) && newData\\.val\\(\\)\\.length > 0 && newData\\.val\\(\\)\\.length <= (\\d+)"`))

// A rules function's body: from `function name(` to the next function or match at its depth.
function body(name: string) {
  const start = rules.indexOf(`function ${name}(`)
  if (start < 0) throw new Error(`no function ${name} in firestore.rules`)
  const rest = rules.slice(start + 1)
  const end = rest.search(/\n\s{4}(function |match )/)
  return end < 0 ? rest : rest.slice(0, end)
}
// The number a pattern captures in a body; the pattern's one group is the number.
function num(src: string, re: RegExp) {
  const m = src.match(re)
  if (!m) throw new Error(`no match for ${re} in firestore.rules`)
  return Number(m[1])
}
const text = (field: string) => new RegExp(`isText\\(d\\.${field}, (\\d+)\\)`)
const opt = (obj: string, field: string) => new RegExp(`optText\\(${obj}, '${field}', (\\d+)\\)`)
const list = (path: string) => new RegExp(`${path.replace('.', '\\.')}\\.size\\(\\) <= (\\d+)`)

const CASES: [keyof typeof L, () => number][] = [
  ['TITLE_MAX', () => num(body('validCard'), text('title'))],
  // A type's rule is written for what a rule may cost (no helper calls): its caps read as they are written there.
  ['OWN_TYPE_NAME_MAX', () => num(body('validCardType'), list('d.name'))],
  ['OWN_TYPE_MEANING_MAX', () => num(body('validCardType'), /d\.get\('meaning', ''\)\.size\(\) <= (\d+)/)],
  ['OWN_TYPE_FIELDS_MAX', () => num(body('validTypeFields'), list('fs'))],
  ['OWN_LIST_FIELDS_MAX', () => num(body('validRow'), /d\.values\.size\(\) <= (\d+)/) - 1],
  ['OWN_TYPE_ID_MAX', () => num(body('ownType'), /\[a-z0-9-\]\{1,(\d+)\}/)],
  ['BUNDLE_KEYS_MAX', () => num(body('validInstalled'), list('d.ids'))],
  ['CHANNEL_NAME_MAX', () => num(rules, /\[a-z0-9\]\[a-z0-9-\]\{0,(\d+)\}/) + 1],
  ['FOLDER_NAME_MAX', () => num(rules.slice(rules.indexOf('function validFolder(')), text('name'))],
  ['LONG_TEXT_MAX', () => num(body('validCard'), opt('d', 'body'))],
  ['TAGS_MAX', () => num(body('validCard'), list('d.tags'))],
  ['FILE_BYTES_MAX', () => num(body('validDoc'), /d\.kind == 'audio' \? \d+ : (\d+)/)],
  ['SPOKEN_LINES_MAX', () => num(body('writtenOut'), /b\.lines\.size\(\) <= (\d+)/)],
  ['AUDIO_BYTES_MAX', () => num(body('validDoc'), /d\.kind == 'audio' \? (\d+) :/)],
  ['PEAKS_MAX', () => num(body('validDoc'), list('d.peaks'))],
  ['ID_MAX', () => num(body('validCard'), /isText\(d\.pieceId, (\d+)\)/)],
  ['PACKAGE_MEMBERS_MAX', () => num(body('validCardsDoc'), list('d.memberIds'))],
  ['EMAIL_MAX', () => num(body('validMember'), opt('d', 'email'))],
  ['PHOTO_MAX', () => num(body('validMember'), opt('d', 'photo'))],
  ['COL_KEY_MAX', () => num(body('validTask'), /isText\(d\.col, (\d+)\)/)],
  ['WORKSPACE_NAME_KEPT_MAX', () => num(body('validName'), list('d.name'))],
  // A card's own fields are the app's to check since D-538 phase 4 step 5 (REGIONS_MAX, FACT_MAX); a row's address the rules'.
  ['URL_MAX', () => num(body('validFeatureRow'), opt('d.values', 'url'))],
  ['CATEGORY_MAX', () => num(body('validFeatureRow'), opt('d.values', 'category'))],
  ['EVIDENCE_TEXT_MAX', () => num(body('validEvidence'), text('text'))],
  ['SOURCE_MAX', () => num(body('validEvidence'), opt('d', 'source'))],
  ['LINK_LABEL_MAX', () => num(body('validEdge'), opt('d', 'label'))],
  ['AXIS_NOUN_MAX', () => num(body('validAxis'), opt('a', 'noun'))],
  ['UNIT_MAX', () => num(body('validMatrix'), opt('m', 'unit'))],
  ['PIECE_NAME_MAX', () => num(body('validPiece'), opt('d', 'name'))],
  ['SITE_NAME_MAX', () => num(body('validDoc'), opt('d', 'siteName'))],
  ['AUTHOR_NAME_MAX', () => num(body('validDoc'), text('name'))],
  ['CANVAS_NAME_MAX', () => num(body('validCanvas'), text('name'))],
  ['KICKER_MAX', () => num(body('validLabel'), opt('d', 'kicker'))],
  ['DESCRIPTION_MAX', () => num(rules, /optText\(request\.resource\.data, 'description', (\d+)\)/)],
  ['KANBAN_COLS_MAX', () => num(body('validKanban'), list('k.cols'))],
  ['BOX_NAMES_MAX', () => num(body('validKanban'), list('k.names'))],
  ['TASK_TITLE_MAX', () => num(body('validTask'), text('title'))],
  ['TASK_NOTES_MAX', () => num(body('validTask'), opt('d', 'notes'))],
  ['CHECKS_MAX', () => num(body('validTask'), list('d.checks'))],
  ['LABELS_MAX', () => num(body('validTask'), list('d.labels'))],
  ['CELL_TEXT_MAX', () => num(body('validCell'), text('value'))],
  ['CELL_NOTES_MAX', () => num(body('validCell'), opt('d', 'notes'))],
  ['VALUE_MAX', () => num(body('validCell'), text('value'))],
  ['MESSAGE_MAX', () => num(rules, /isText\(d\.text, (\d+)\)/)],
  ['MENTIONS_MAX', () => num(rules.slice(rules.indexOf('match /messages/')), list('d.mentions'))],
  ['AGENT_NOTES_MAX', () => num(rules, /b\.keys\(\)\.hasOnly\(\['text'\]\) && b\.text is string && b\.text\.size\(\) <= (\d+)/)],
  ['CHAT_ABOUT_MAX', () => num(body('validChat'), list('d.about'))],
  ['CHAT_MADE_MAX', () => num(body('validChat'), opt('d', 'made'))],
  ['CHAT_TOLD_MAX', () => num(body('validChat'), opt('d', 'told'))],
  ['CHANGE_KINDS_MAX', () => num(rules.slice(rules.indexOf('match /changes/')), list('d.kinds'))],
  ['SUMMARY_PIECES_CHARS', () => num(body('validSummary'), list('d.pieces'))],
  ['SUMMARY_CARDS_CHARS', () => num(body('validSummary'), list('d.cards'))],
]
// Bytes in the app, base64 in RTDB.
const BASE64_CASES: [keyof typeof L, () => number][] = [
  ['LIVE_PACKET_MAX', () => base64Cap('u')],
  ['LIVE_STATE_MAX', () => base64Cap('s')],
]

// Limits the rules can't hold, each with why: they bound an item inside a list or map (Firestore rules can't loop over
// one), or Firestore itself. The client and the ops enforce them.
const CLIENT_ONLY: Partial<Record<keyof typeof L, string>> = {
  OWN_TYPE_ASK_MAX: "a type's question and hint: a rule checking them would pass what a type's rule may cost (R2)",
  TAG_MAX: "a card's #tag, inside the tags list",
  REGION_MAX: "a competitor's region, inside the regions list",
  // D-538 phase 4 step 5: a card's own fields in `values` are the app's to check, whatever its type.
  REGIONS_MAX: "a competitor's regions, a field in a card's values",
  FACT_MAX: "a competitor's short facts, fields in a card's values",
  CRITERION_MAX: "a feature's criterion, inside the criteria list",
  COL_NAME_MAX: "a deck column's name, inside the kanban's cols list",
  LIMIT_MAX: "a deck column's limit, inside the cols list",
  BOX_NAME_MAX: "a box's name, inside the kanban's names list",
  CHECK_MAX: 'a checklist item, inside the checks list',
  LABEL_MAX: 'a #label, inside the labels list',
  MATRIX_NAME_MAX: "a typed head's name, inside an axis's items",
  GLYPH_MAX: "a scale step's glyph, inside the steps list",
  STEP_LABEL_MAX: "a scale step's label, inside the steps list",
  TABLE_COL_NAME_MAX: "a table column's name, inside the cols list",
  CHANGE_IDS_MAX: 'ids in one change entry: the rules cap the joined string (6600), not the count',
  WRITE_BATCH_MAX: 'how a cut write is cut: the SDK slows with a batch\'s square, not a rule',
  ATOMIC_WRITE_MAX: 'docs in a write kept whole, for the page\'s sake, not a rule',
  ATOMIC_WRITE_BYTES: 'bytes in a write kept whole, under Firestore\'s 10 MiB, not a rule',
  OWN_TYPES_PER_BATCH: 'under the 20 reads a batch\'s rules may make, held by tests/rules.test.mjs (R1: 19 go, 20 don\'t) and tests/unit/ownTypeReads.test.ts',
  MEMBERS_LISTED: 'how many people a picker loads, not data',
  CHANGES_READ: 'how many changes the agent reads, not data',
  MEMBERS_READ: 'how many people the agent reads, not data',
  SPOKEN_TEXT_MAX: "a line of a recording's words, inside the lines list: the server cuts it (functions/src/writeOut.ts), and so does an import",
  MOVE_SAID_MAX: "RTDB's agentCtl rule, held by tests/rules.test.mjs",
  KEY_ALLOWED_MAX: 'setWorkspaceAi imports it (D-434: ai/config is written by the functions only)',
  KEY_MODELS_MAX: 'setWorkspaceAi imports it (D-434: ai/config is written by the functions only)',
  WORKSPACE_NAME_MAX: "the fields' cap; the rules' validName takes up to WORKSPACE_NAME_KEPT_MAX (older names kept)",
  SUMMARY_PIECES_MAX: 'pieces in a workspace summary: the rules cap the joined string (SUMMARY_PIECES_CHARS), not the count',
  LIVE_FOLD_PACKETS: 'when a writer folds the packets, not data',
  LIVE_FOLD_BYTES: 'when a writer folds the packets, not data',
  LIVE_DROP_BATCH: 'how a compaction cuts its deletes, not a rule',
  CARET_MAX: 'a caret in presence: database.rules.json, checked in tests/unit/liveText.test.ts',
  SUMMARY_CARDS_MAX: 'cards in a workspace summary: the rules cap the joined string (SUMMARY_CARDS_CHARS), not the count',
  OWN_TYPE_OPTIONS_MAX: "a choice's values, inside the fields list: the rules check they are a list, their count is past what a rule may cost (the app cleans them, ownTypes.ts)",
  OWN_TYPE_OPTION_MAX: "one of a choice's values, inside the fields list: the app cleans it (ownTypes.ts)",
  CHOICES_MAX: "a card's values in a field of several, inside its values map: rules can't loop over a map (the app cleans them, ops/ownCards.ts, model/clean.ts)",
  CHOICE_MAX: "one of a card's values in a field of several, inside its values map (the app cleans them)",
  OWN_FACE_ROWS_MAX: "a field's place, inside the fields list: the app keeps it (ownTypes.ts)",
  OWN_FACE_FOOT_MAX: "a field's place, inside the fields list: the app keeps it (ownTypes.ts)",
  OWN_LINKS_MAX: "a type's links: no room in what its rule may cost (validCardType); the app's reader holds it (ownTypes.ts' linksOf)",
  OWN_COUNTS_MAX: "what a type counts (D-536) is named, not checked, as `holds` is: the app's reader holds it (counts.ts' countsOf)",
  COUNT_WORDS_MAX: "a count's words: read by counts.ts' countsOf, as the rest of a count",
  OWN_LIST_ROWS_MAX: "rows in one card's list: counting docs is beyond a rule (create_list_row holds it)",
  OWN_TYPES_MAX: 'how many types the agent may make in a workspace: counting docs is beyond a rule',
  TALK_BEFORE_MAX: 'what the agent hears of a conversation: never written',
  JOB_PAUSE_MAX: "why a job paused, inside the chat's job: validJob's optText(j, 'paused', 200)",
  CARD_REF_NAME_MAX: "a card's name inside a message's text, whose length the rules cap",
  RECIPE_NAME_MAX: "a line of the agent's notes, whose length the rules cap",
  RECIPE_STEPS_MAX: "a line of the agent's notes, whose length the rules cap",
  BLOCKS_MAX: 'one op\'s size (create_block_canvas), not data',
  BAND_COLS_MAX: 'one op\'s layout (create_block_canvas), not data',
  BLOCK_CARDS_MAX: 'one op\'s size (create_block_canvas), not data',
}

// A workspace's own type: the numbers its rule holds more than once (the card types' fix plan, P2).
describe("an own type's limits in firestore.rules", () => {
  it("a type's plural is as long as its name", () => expect(num(body('validCardType'), list('d.plural'))).toBe(OWN_TYPE_NAME_MAX))
  it("a field's label is as long as a type's name", () => expect(num(body('validTypeField'), /f\.label\.matches\('\(\?s\)\.\{1,(\d+)\}'\)/)).toBe(OWN_TYPE_NAME_MAX))
  it('its id, by path and by card, the same pattern', () => {
    expect(num(body('validCardType'), /\[a-z0-9-\]\{1,(\d+)\}/)).toBe(OWN_TYPE_ID_MAX)
    expect(num(body('ownType'), /\[a-z0-9-\]\{1,(\d+)\}/)).toBe(OWN_TYPE_ID_MAX)
  })
  // Rules can't loop: every place the fields list may hold is written out, the last one the limit's.
  it('every field up to the limit is checked, none past it', () => {
    const at = [...rules.matchAll(/validTypeField\(fs\[(\d+)\]\)/g)].map((m) => Number(m[1]))
    expect(new Set(at)).toEqual(new Set(Array.from({ length: OWN_TYPE_FIELDS_MAX }, (_, i) => i)))
  })
  it("a card keeps a value for each of its type's fields at most", () => expect(num(body('validCardsDoc'), list('d.values'))).toBe(OWN_TYPE_FIELDS_MAX))
})

// A file's own size, held by Storage's rules too.
it("a file's limits in storage.rules", () => {
  const storage = readFileSync(new URL('../../storage.rules', import.meta.url), 'utf8')
  const mb = [...storage.matchAll(/request\.resource\.size <= (\d+) \* 1024 \* 1024/g)].map((m) => Number(m[1]) * 1024 * 1024)
  expect(mb).toEqual([FILE_BYTES_MAX, AUDIO_BYTES_MAX])
})

describe('limits match firestore.rules', () => {
  for (const [name, read] of CASES) it(name, () => expect(L[name]).toBe(read()))
  for (const [name, read] of BASE64_CASES) it(`${name} (base64 in database.rules.json)`, () => expect(base64Length(L[name] as number)).toBe(read()))
  // A new limit is either checked against its rule above or says here why the rules can't hold it.
  it('every limit is checked or says why not', () => {
    const covered = new Set<string>([...CASES.map(([n]) => n), ...BASE64_CASES.map(([n]) => n), ...Object.keys(CLIENT_ONLY)])
    expect(Object.keys(L).filter((n) => !covered.has(n))).toEqual([])
  })
})

// P10 (card types review): an own type's id pattern and a choice's value are read from their own limits.
describe("own types' limits where they're used", () => {
  it("an own type's id is ct- and up to OWN_TYPE_ID_MAX letters", async () => {
    const { isOwnTypeId } = await import('../../src/model/ownTypes')
    expect(isOwnTypeId(`ct-${'a'.repeat(OWN_TYPE_ID_MAX)}`)).toBe(true)
    expect(isOwnTypeId(`ct-${'a'.repeat(OWN_TYPE_ID_MAX + 1)}`)).toBe(false)
  })
  it("a choice's value is cut at OWN_TYPE_OPTION_MAX", async () => {
    const { optionsOf } = await import('../../src/model/ownTypes')
    expect(optionsOf(['x'.repeat(OWN_TYPE_OPTION_MAX + 9)])[0]).toHaveLength(OWN_TYPE_OPTION_MAX)
  })
})
