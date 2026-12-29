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
(1) Claude's API on the person's own key is answered by D-329. Left open: (2) a subscription paying, (3) a local
harness. **Recommendation:** (2) never Claude's own sign-in (Anthropic's terms forbid it); a Max/Ultra/Team plan pays
through a key from its linked Console organisation, today's own-key flow; ChatGPT only through OpenAI's official
"Sign in with ChatGPT", once we have a backend and, for open-source use, a licence (the user's call). (3) Claude Code
driving the open tab through a small local MCP bridge over `src/ops/`: kept as an idea for later (the user,
2026-10-31). Every provider is held by the same evals, never `works well` without its run. The full research
(2026-10-31): docs/specs/agent-claude.md, "Q-031's research".

_Q-032 (the kit's rules repeated in the live CSS) was answered by D-334._

_Q-033 (the backdrop faint on some screens) was closed by D-348: background strength in Settings → display._

_Q-034 (where the HUD's tools sit) was answered by D-343: the decks tool stays in the side nav._

_Q-035 (modals, dropdown panels, docked panels) was answered by D-387._

_Q-036 (the app's shell) was answered by D-412._

_Q-037 (ATEM's logo) was answered by D-433: `atem` in Michroma with a block cursor, typed (D-429's `A+EM` before it)._

_Q-038 (the agent on the server, its keys and limits) was answered by D-434._

_Q-039 (links to atem-lab.com/contact) was answered by D-473: the site's form at `#talk`._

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

_Q-041 (situations: the page, the pictures, when) was answered in D-472: the user took the recommendations._

_Q-042 (card types made by people) was answered by D-499._

_Q-043 (media: pictures, video, sites and embeds) was answered by D-514: the user took the recommendations._

_Q-044 (the agent's inner screen) was answered by D-535: the user's own picks from `.demo/agent-live/`._

_Q-045 (media M5: a site's picture, kept over time) was answered by D-526: the user took the recommendations._

_Q-046 (bundles as data, Founder one of them) was answered by D-538: the user took the recommendations._

### Q-047 · later · Plans, payments and what each plan holds
The user, 2026-12-25: first roles and subscriptions (not paid, paid, and which paid plan, e.g. business, pro), then the
space for files by plan, per person or per workspace. Its own plan, later. **To decide then:** who pays (a person or a
workspace), the plans and their prices, what each holds (files, people, workspaces, the agent on North Star's key), what
happens over a limit and when a plan ends (read, never deleted at once), who takes the payments and VAT (a merchant of
record such as Paddle, or Stripe). **Recommendation:** the workspace pays; the plan is one field only the server writes, and
every limit is read from it in one place. Costs to plan by (2026-12-25): our Frankfurt bucket has no free part; a download
costs about $0.12 a GB; the Realtime Database gives 360 MB of downloads a day free, then $1 a GB.
