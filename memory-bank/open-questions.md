# Open Questions

Format: `Q-xxx · priority (blocking | soon | later)`, with a recommendation where we have one.
Once answered → move to [decisions.md](decisions.md).

---

_Q-016–Q-018 were answered by D-139._

The agent's questions Q-019–Q-024 were answered by D-312.

---

_Q-025, Q-026 and Q-027 were answered in D-315; Q-028 (the onboarding's look) was answered by D-316._

---

_Q-029 (fields restricted on content shapes) was answered by D-335._

### Q-030 · later · Author fields bound to their writer (audit P2)
A task's `givenBy` and a sticky's `uid`/`author` can name someone else. Binding them to `request.auth.uid` on update
would refuse undoing a change to someone else's assignment (undo writes the old `givenBy` back). **Recommendation:**
leave open until undo can skip those fields; low risk (members only).

### Q-031 · later · Other model providers: Claude's API, subscriptions, a local harness
The user, 2026-10-31: could the agent use a Claude API key, a Claude or ChatGPT subscription, or a local harness
(Claude Code), and how do we know it stays as smart and informed? D-312 already says OpenAI first "behind a thin
adapter, other providers later". The loop talks to `AgentModel` (src/agent/contract.ts), but `providerItems`
(OpenAI's reasoning items) and `KnownModel.provider: 'openai'` are OpenAI's shape.
_(1) is answered by D-329 (docs/specs/agent-claude.md); left open: (2) ChatGPT's sign-in and (3) the local harness._
**Recommendation:** (1) an Anthropic adapter behind `AgentModel`, the person's own key as today (Anthropic allows
browser calls with its direct-browser header), its reasoning blocks replayed as OpenAI's are, `models.ts` per
provider; (2) subscriptions, checked 2026-10-31: Claude's sign-in is not allowed in our app (Anthropic's Claude Code legal page: no third party may offer Claude.ai login or route requests through Free/Pro/Max/Ultra credentials; only the unmodified Claude Code binary signed in by the person). But the plan can still pay: since 2026-10-07 Max, Ultra and Team include monthly API credits covering the Claude API when used with an API key from a linked Claude Console organisation (support.claude.com/en/articles/15036540; the June 15 credit pool that herdl.com and others reported was paused that day and never started). So a Max person makes a key in that organisation and pastes it as their own key, today's flow, spent from their plan's credits; no OAuth, nothing against the terms. Pro gets no credits. ChatGPT's plan can be used, through OpenAI's official "Sign in with ChatGPT" (DevDay 2026-09-29; developers.openai.com/siwc/quickstart: commercial partners by an interest form in a limited trial; "ChatGPT plan usage is available to all open-source partners", aimed at plugin and CLI authors; Plus and Pro users; Responses API scopes the person grants; the quickstart's code exchange is on a backend, which we lack until Blaze, PKCE without one not confirmed). Our repo is public with no licence, so not open source yet: a licence would be the user's call, then apply; never an unofficial Codex/Claude OAuth route (blocked or may break); (3) a local harness: Claude Code driving the open tab through a small local bridge (an MCP server on localhost speaking to the tab), the same `src/ops/` tools; it is also the one way a Claude subscription can drive the agent, since the person signs in to Claude Code itself; this reverses D-074's "not MCP, no server". The user, 2026-10-31: kept as an idea for the future, not now; one day it would let people connect their own local agents or harnesses (Claude Code, Codex, any MCP client). Smart and informed is held by
the evals, not by the provider: every provider and model runs the same suite (`--model anthropic:<id>`), three
times, with `fit` in models.ts written from it; nothing ships as `works well` without that run. After 25 and the
baseline.

_Q-032 (the kit's rules repeated in the live CSS) was answered by D-334._

_Q-033 (the backdrop faint on some screens) was closed by D-348: background strength in Settings → display._

_Q-034 (where the HUD's tools sit) was answered by D-343: the decks tool stays in the side nav._

_Q-035 (modals, dropdown panels, docked panels) was answered by D-387._

_Q-036 (the app's shell) was answered by D-412._

_Q-037 (ATEM's logo) was answered by D-433: `atem` in Michroma with a block cursor, typed (D-429's `A+EM` before it)._

_Q-038 (the agent on the server, its keys and limits) was answered by D-434._

### Q-039 · later · Links to atem-lab.com/contact, which is no page any more
The site removed `/contact` on 2026-12-05 (site commit 18f86c0): writing to ATEM is the home page's last screen, and the
site's 404 page forwards `/contact`, `/contact.html` and `/de/contact` there (topic kept), so nothing is broken today.
The app still names the old address: the legal links' "Contact" → `${SITE}/contact.html` and "Report content" →
`${SITE}/contact.html?topic=report` (src/ui/patterns/LegalLinks.tsx:10–11), and the sentence "Write to us from
atem-lab.com/contact if that's a mistake." (src/agent/ui/AgentSettings.tsx:272, functions/src/ledger/lab.ts:75 and :79).
**Recommendation:** point them straight at the form: `${SITE}/#talk` and `${SITE}/?topic=report#talk`, and the
sentence to `atem-lab.com/#talk` (functions need a deploy); then the site's forward is only for old links. The user,
2026-12-05: noted to fix later.

### Q-040 · later · Seeing errors and who did what (Sentry, request logs)
The user, 2026-12-06, after an unknown sign-up: something like Sentry that catches errors and people's problems, and a
log of who called what from which IP, as at their work. There is no app server, so the browser talks to Firebase
directly; only Google sees those requests. **Recommendation, in three parts, planned before any is built:** (1) errors:
Sentry's browser SDK (or a small error sink of our own through `callFunction`) loaded as a part after first load, never
message text, keys or document content in what it sends (D-434's rule); session replay off, or masking all text;
(2) who did what: Firestore's and RTDB's Data Access audit logs in Cloud Logging (they carry the caller's IP and the
Firebase user), plus our functions' own logs, read in the backoffice; costs by volume, so reads perhaps off; (3) abuse:
App Check on Firestore, RTDB, Storage and the functions. IPs are personal data: the privacy page (D-432) says so and how
long they are kept before any of it is on.

### Q-041 · soon · Situations: the dev page, the pictures, when (D-472)
docs/specs/situations.md §10. (1) The page: the gallery grown into it, or `situations.html` of its own.
(2) Pictures: in the repo, or CI's files with the accepted set kept apart. (3) Steps 2–5 before the refactor's letter
C, or beside it. **Recommendation:** the gallery grown (one dev page); pictures in the repo until a few hundred, then
apart; steps 2–5 before letter C, so C on is checked as it goes.
