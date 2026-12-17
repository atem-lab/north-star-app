# Catalyst in North Star: the demo (D-502)

For the meeting with Datentreiber, 2026-12-18. Their Catalyst (github.com/Datentreiber-Org/Catalyst-MCP, Apache-2.0)
turns a company's text into their 12 business-model sections (`analyze-business-model`) and ideas aligned to them
(`ideate-use-case`); their Miro demo reads www.axelspringer.com/en/ into a Business Model / Case Canvas. North Star
does the same on its canvas, from the site's address, making the card types it lacks.

## What to type

1. Open a workspace, open the agent (the orb, ⌘J or `/`).
2. `/business-model www.axelspringer.com/en/`: four readers search the site itself, only it (the web search held to its
   domain), at once; then one preview: the card types made (Partner, Resource, Activity, Solution, Benefit, Channel,
   Relationship, Revenue, Cost or risk, each with what it means) and a new plane "<Company> business model" laid out
   as their canvas: Partners | Resources, Activities | Solutions, Benefits | Channels, Relationships | Customers; under
   it Revenues & advantages | Costs & risks. Every card's notes keep its sentence and the page it came from. Apply.
3. `/business-ideas` (or `/business-ideas 3 about advertising`): AI ideas under the canvas, each linked to the card it
   grows from, the reason on the link and in its notes. Apply.
4. Worth showing: a card's panel (its type's fields, a Revenue's amount), ⌘Z taking the whole canvas back in one step,
   the badge colours, the canvas being a real plane (focus, drag, link, comment).

## Before it works on the real app

- **The rules must be deployed** (`npm run test:rules`, then `npm run deploy:rules`): until then Firestore refuses
  `cardTypes/` and `cards/`, and the apply fails. Asked first (CLAUDE.md). The card-types session is changing
  firestore.rules now (its step 2.2): deploy once its change is committed, or from 93f5707b's rules.
- An OpenAI key: the person's own (Settings → agent) or the workspace's (D-427).
- The two new listeners and the bundle are over their baselines (the user's call, D-502's *Not yet*): check:bundle and
  measure:loads fail in CI until raised.

## If the network or the key fails: the stand-in

`npm run situations`, then http://localhost:5290/workspaces/pazar?person=owner&agentStub=1: Firebase in memory and the
dev stub, no key, no network. The same two commands play the same steps on the real components (the types, the canvas,
the ideas, the preview, apply, undo), with made-up statements ("Partners 1") from `.example` pages: it shows the
mechanics, never real facts about the company.

## Not yet

- A run on a real key, timed, on axelspringer.com and two other sites (their pages decide how full the canvas is).
- A card's face doesn't show its type's own fields yet (D-499 phase 2's face slots); the panel does.
