# Memory Bank

The project's working memory. It lets any session (human or Claude) pick up exactly where the
last one stopped. `state.md`, `todo.md`, `decisions.md` and `open-questions.md` are auto-loaded (CLAUDE.md), so they stay small
(`npm run check:memory` holds their sizes, D-539); `todo-later.md`, the two logs and `decisions-1.0.md` are read on demand.

| File | Holds | Update when |
|---|---|---|
| [state.md](state.md) | The snapshot: date, what's live, what's going on now, blockers, notes for sessions | At the end of every work session or milestone |
| [todo.md](todo.md) | Everything still open, one `T-xxx` line each: in progress, next, waiting on money, to try | Work is found or finished (a done line is deleted, its record goes to state-history) |
| [todo-later.md](todo-later.md) | Small faults, later ideas, unsure leftovers | Same; an item moves to todo.md when picked |
| [decisions.md](decisions.md) | Current rules by topic, one line each with its D-number; a "rejected" list | A decision is made or reversed (edit the line it replaces) |
| [decisions-1.0.md](decisions-1.0.md) | 1.0's rules (code deleted, D-248), for when a feature comes back | A feature comes back: its line moves to decisions.md |
| [decisions-log.md](decisions-log.md) | Every decision in full (ADR-lite): what, why, alternatives, verification | Append each new `D-xxx` entry |
| [state-history.md](state-history.md) | What was done and verified, session by session | Work finishes (state.md keeps only the snapshot) |
| [open-questions.md](open-questions.md) | Unresolved questions, each with a recommendation | A question comes up or gets answered (answered → move to decisions.md) |

## Rules
- An open question, once answered, becomes a decision: remove it from `open-questions.md`, add
  `D-xxx` to `decisions-log.md` and its line to `decisions.md`, and update affected docs in `/docs` if needed.
- No entry may contradict a later one. A fully replaced decision gets `Superseded by D-yyy` in its header and a first
  line saying so (its old text stays below as the record); a partly changed one gets a `**Changed since (date):**`
  line under its header, or its outdated sentences rewritten in place with "(D-yyy)". A *Not yet* in a new entry also
  becomes a T-line in todo.md, so open work is found in one place. Numbers are
  never reused or removed: code and docs cite them.
- Keep `state.md` short and current. It is a snapshot, not a history; git has the history.
- decisions.md holds rules, never status: no "built", "pushed", "the user to see it"; no D-ranges (`D-239–D-245`
  cites only its ends for the check).
- Specs live in `/docs`: [PRODUCT](../docs/PRODUCT.md), [ARCHITECTURE](../docs/ARCHITECTURE.md),
  [DESIGN](../docs/DESIGN.md), [ROADMAP](../docs/ROADMAP.md).
