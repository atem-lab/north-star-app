// How much the data may hold (D-325): text lengths and list sizes, in one place for the app (src/data/), the agent's
// layer (src/ops/) and the model. firestore.rules holds the same numbers (it can't import them):
// tests/unit/limits.test.ts reads the rules and fails when one of these and its rule disagree. Pure: no Firebase.

// Cards (D-187): a title; its notes (body) share the long-text cap.
export const TITLE_MAX = 200
// A workspace's own card type (D-499 §5.4, the Catalyst demo's slice, D-502): its id after `ct-`, its name, its meaning,
// its fields, a choice's values, and the fields one card keeps (`values`).
export const OWN_TYPE_ID_MAX = 40
export const OWN_TYPE_NAME_MAX = 30
export const OWN_TYPE_MEANING_MAX = 300
// A type's question on an empty card and its notes' hint (D-538 phase 4: `Who are they?`), as a bundle's file gives them;
// the app's only (a rule checking them would pass what a type's rule may cost, tests/rules.test.mjs R2).
export const OWN_TYPE_ASK_MAX = 60
export const OWN_TYPE_FIELDS_MAX = 24
export const OWN_TYPE_OPTIONS_MAX = 40
// One of a choice's values (its own limit, not a tag's, though the same length today).
export const OWN_TYPE_OPTION_MAX = 40
export const OWN_TYPES_MAX = 30
// A field of several values (D-538, `choices`): how many one card holds, and one of them typed freely (with given
// values, OWN_TYPE_OPTION_MAX).
export const CHOICES_MAX = 20
export const CHOICE_MAX = 60
// How many of a type's fields its card's face shows as rows (card-types.md §4.2), the rest in its panel.
export const OWN_FACE_ROWS_MAX = 2
// How many small facts its foot shows (§4.2, D-538 step 1.5): a plan's, then the fields said to stand there.
export const OWN_FACE_FOOT_MAX = 3
// A type's list inside (phase 4.2, card-types.md §3.3): a row's fields besides its name, and the rows one card holds.
export const OWN_LIST_FIELDS_MAX = 6
export const OWN_LIST_ROWS_MAX = 200
// The links a workspace's own type says its cards have (D-499 phase 5), one to a type.
export const OWN_LINKS_MAX = 8
// What a type's face counts (D-536): at most three numbers, each said in a few words.
export const OWN_COUNTS_MAX = 3
export const COUNT_WORDS_MAX = 24
// A block canvas (`create_block_canvas`): its blocks, a band's columns, a block's cards.
export const BLOCKS_MAX = 16
export const BAND_COLS_MAX = 6
export const BLOCK_CARDS_MAX = 12
export const LONG_TEXT_MAX = 20000
// A card's #tag, a competitor's region (D-056, D-145): one item in its list, and how many a list holds.
export const TAG_MAX = 40
export const REGION_MAX = 60
export const TAGS_MAX = 30
export const REGIONS_MAX = 20
// A document's id where another names it (a piece's plane, a sticky note's writer, a column's id).
export const ID_MAX = 128
// A package's members (D-239).
export const PACKAGE_MEMBERS_MAX = 60
// A member's entry (D-098): the address and picture their sign-in gave.
export const EMAIL_MAX = 320
export const PHOTO_MAX = 2000
// A competitor's short facts (pricing, audience) and any card's web address (D-164).
export const FACT_MAX = 2000
export const URL_MAX = 2000
// A link's site name, as the site gives it (D-515).
export const SITE_NAME_MAX = 200
// A document's file: an image or a PDF, and a recording (D-519); the bars its wave is drawn with.
export const FILE_BYTES_MAX = 10 * 1024 * 1024
export const AUDIO_BYTES_MAX = 50 * 1024 * 1024
// What is said in one (D-521): its lines, and the longest of them.
export const SPOKEN_LINES_MAX = 1500
export const SPOKEN_TEXT_MAX = 8000
export const PEAKS_MAX = 200
// A competitor feature's category (D-164).
export const CATEGORY_MAX = 100
// What a feature is judged on (D-133): one criterion.
export const CRITERION_MAX = 200
// Evidence (D-137): what was learned, and from whom.
export const EVIDENCE_TEXT_MAX = 2000
export const SOURCE_MAX = 200
// A link's own label (D-207).
export const LINK_LABEL_MAX = 200

// A person's name wherever it is kept beside what they made or were given: a document (D-232), a sticky note (D-257),
// a task's `assigneeName`, a member.
export const AUTHOR_NAME_MAX = 200

// A workspace's name, typed, renamed, made or imported (D-338; data/workspaces' `workspaceName`).
export const WORKSPACE_NAME_MAX = 80
// What the rules take for it (`validName`): older names were longer and stay until renamed, so what is copied from one
// (an invite's name) is cut here, not at 80.
export const WORKSPACE_NAME_KEPT_MAX = 200

// Pieces, canvases and text (D-176, D-302, D-194).
export const PIECE_NAME_MAX = 80
export const CANVAS_NAME_MAX = 60
// A folder of documents (D-415).
export const FOLDER_NAME_MAX = 80
// A channel's name in Talk (D-416), lowercase words joined by `-`.
export const CHANNEL_NAME_MAX = 40
export const KICKER_MAX = 60

// A workspace's "building" description.
export const DESCRIPTION_MAX = 1000

// Decks (D-251, D-268): columns, a column's name and its limit; named boxes when it holds cards.
export const KANBAN_COLS_MAX = 12
export const COL_NAME_MAX = 40
export const LIMIT_MAX = 99
export const BOX_NAMES_MAX = 40
// A deck's column key: a column's id, or a field's value a column or row stands for (a task's `col`, a box's col and row).
export const COL_KEY_MAX = 40
export const BOX_NAME_MAX = 40

// Tasks (D-251, D-256): a title, notes, a checklist and its items, #labels and each label.
export const TASK_TITLE_MAX = 200
export const TASK_NOTES_MAX = LONG_TEXT_MAX
export const CHECKS_MAX = 50
export const CHECK_MAX = 200
export const LABELS_MAX = 20
export const LABEL_MAX = 40

// Matrices (D-204): a typed head's name, a text cell, a cell's note, a scale step's glyph and label.
export const MATRIX_NAME_MAX = 200
export const CELL_TEXT_MAX = 200
export const CELL_NOTES_MAX = LONG_TEXT_MAX
export const GLYPH_MAX = 4
export const STEP_LABEL_MAX = 40
// What one of an axis's entries is called, in the corner (D-204); a number cell's unit.
export const AXIS_NOUN_MAX = 40
export const UNIT_MAX = 20

// Tables (D-209): a column's own name; a rule's typed value (sources, D-268).
export const TABLE_COL_NAME_MAX = 40
export const VALUE_MAX = 200

// Threads (D-192): a message and its @mentions.
export const MESSAGE_MAX = 2000
export const MENTIONS_MAX = 20

// The agent's notes (D-312): their text goes into every prompt.
export const AGENT_NOTES_MAX = 8000
// The agent's saved chats (D-535): the cards one was about, what came of it, what it tells whoever was away.
export const CHAT_ABOUT_MAX = 40
export const CHAT_MADE_MAX = 160
export const CHAT_TOLD_MAX = 240
// What was said before in a conversation of Talk the agent is asked in, as it hears it.
export const TALK_BEFORE_MAX = 4000
// Why a job paused, as its checklist says it.
export const JOB_PAUSE_MAX = 200
// A card's name as a message or the agent's words name it (`[[id|name]]`, model/cardRefs.ts).
export const CARD_REF_NAME_MAX = 200
// A recipe the agent was taught, a line of its notes (D-535).
export const RECIPE_NAME_MAX = 60
export const RECIPE_STEPS_MAX = 400

// The change log (D-312): kinds and ids in one entry.
export const CHANGE_IDS_MAX = 100
export const CHANGE_KINDS_MAX = 20

// A workspace's picture for the workspaces page (D-338, `summary/main`): its first canvas's pieces and their cards, as
// numbers and letters; the strings' caps hold that many entries at their longest (22 and 13 characters).
export const SUMMARY_PIECES_MAX = 60
export const SUMMARY_CARDS_MAX = 300
export const SUMMARY_PIECES_CHARS = 1400
export const SUMMARY_CARDS_CHARS = 4000

// The workspace's people a picker lists (`@` mentions, given to, the deck's filter): the first by name.
export const MEMBERS_LISTED = 100
// What the agent reads beside the store, in the tab and on the server (D-434): the newest changes, the people by name.
export const CHANGES_READ = 300
export const MEMBERS_READ = 200
// Why a move the server asked of the screen didn't happen, as the tab answers it (database.rules.json's agentCtl/done).
export const MOVE_SAID_MAX = 300

// Writes in one batch of a write that has to be cut. Firestore itself has no cap on writes since March 2023, only 10 MiB
// a request; the browser's SDK takes a batch's docs in time that grows with their square, on the main thread, so a batch
// stays small unless being one is worth it.
export const WRITE_BATCH_MAX = 450

// What still goes as ONE batch, all or nothing, when a write and its undo have to land whole (D-369): past either, it's
// cut. Docs: about 4 s of frozen page for sets of 1000 (2 s at 750, 18 s at 2000). Bytes: the docs' JSON, well under
// Firestore's 10 MiB, which counts their index entries too.
export const ATOMIC_WRITE_MAX = 1000
export const ATOMIC_WRITE_BYTES = 4_000_000

// Own types a batch may make, retype or delete cards of (the card types' fix plan, P2b). A batch's rules read at most 20
// documents (a document read twice counts once); the workspace's doc is one (canEdit), and each own type whose card is
// made or turned into it is one more (firestore.rules' `typeThere`, `keepsType`): 19 is the ceiling the rules' tests
// hold (tests/rules.test.mjs, R1). 15 leaves 4 for what else a batch may read (a document's summary, a thread). The
// import cuts its batches by it; the ops, whose plans land as one batch with their undo, refuse past it.
export const OWN_TYPES_PER_BATCH = 15
// The ids a bundle installed records (D-538, model/installed.ts): one a type, its own and the app's it is.
export const BUNDLE_KEYS_MAX = 24

// Writing a document together (D-374, docs/specs/live-writing.md): a packet of changes (`edits/{eid}.u`, a Yjs update)
// and everything folded so far (`state.s`), in bytes; past the packet's cap a change is folded straight in. In RTDB
// (D-426) they travel as base64, so database.rules.json caps their base64 length (`base64Length`).
export const LIVE_PACKET_MAX = 65536
export const LIVE_STATE_MAX = 921600
// Folded once this many packets or bytes of them are waiting (a fresh open reads them all).
export const LIVE_FOLD_PACKETS = 200
export const LIVE_FOLD_BYTES = 300_000
// Packets one compaction deletes per update (one RTDB write, each child's rule read).
export const LIVE_DROP_BATCH = 400
// A caret's two positions in presence (`presence/…/doc.a`, `.h`, base64), and the document's id (database.rules.json).
export const CARET_MAX = 300

// The workspace key (D-427, `ai/config`): the editors the owners let use it, and the models it runs.
export const KEY_ALLOWED_MAX = 100
export const KEY_MODELS_MAX = 20
