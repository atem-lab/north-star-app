# Signing in: Google, Microsoft, or a link by email

Status: planned 2026-12-11 (D-474, replacing D-011's "Google only"); steps in §7; steps 1 to 3 built 2026-12-11, step 3's rule deployed.

The user, 2026-12-11: "email üzerinden giriş, google ya da microsoft olsun. GitHub'ı ve Apple'ı boşver." Three ways in,
all through Firebase Auth, which the app already uses: no password anywhere, no account form of our own.

## 1. The three ways

| Way | What the person does | Address confirmed? |
| --- | --- | --- |
| **Google** (as today) | `sign in with Google`, Google's page in the same tab (§8), picks an account, back | always |
| **Microsoft** | `sign in with Microsoft`, Microsoft's page in the same tab (§8; Outlook, Hotmail, Live, work and school accounts) | not always: Firebase marks it confirmed only when Microsoft says so |
| **A link by email** | types an address, `email me a link`, opens the mail, presses the link | always (having the mail is the proof) |

No password and no sign-up step: the first sign-in makes the account, as Google's does today.

## 2. The landing

The title, then the ways in, one under the other, at the size of today's button (`lg`):
- `sign in with Google` (the page's main button, as today);
- `sign in with Microsoft`;
- `sign in with email`: pressed, it turns into the address field in its place (`Field`, the keyboard in it) with
  `email me a link` beside it and `back` to the three buttons. Enter sends.

Sent: the field's place says **"Check your inbox. We sent a link to sam@example.com: open it in this browser. Not there in a minute? Look in your spam or junk folder, or on Microsoft 365, in quarantine."** with
`send again` (after 30 s) and `use another address`. The address is kept in this browser (`state/local.ts`, a new
key) until the link is used or a day has passed, so the link opened here needs nothing typed.

**The mail (D-504):** the built app asks our server for it (`sendSignInLink`, functions/src/signInMail.ts): Firebase
makes the link there (the admin SDK's `generateSignInWithEmailLink`), and our own mail carries it through Resend, from
`North Star <north-star@atem-lab.com>`, in the "Paper" look picked from `.demo/signin-mail/` (white, black ink, a black
square button, the name with North Star's colour cursor drawn as text and a coloured box, never a picture). Its words:
"Sign in to North Star" / "Here's your link to sign in." / the button / "It works once, for the next hour. Open it in
the browser where you asked for it, and you're in." / "This link signs in sam@example.com." / the link written out /
"Didn't ask for this? You can ignore it. Nobody can sign in without opening this link." / "North Star, by ATEM",
atem-lab.com, Impressum, Privacy; in German to a browser in German. The server takes a way back only to the app or
localhost, one address at most once a minute and five an hour (by its hash in `limits/`), a thousand a day in all;
a refusal is said in its words. The link in the mail is our own address, not Firebase's
(`ownLink`: the way back with `?signin=<code>` alone; the app puts Firebase's public key and the mode back beside the
code, `wholeLink` in auth.ts), since Microsoft 365 quarantined Firebase's mail as phishing for a sender and a link on
different domains, and Outlook.com junked ours while its link carried `apiKey=AIza…` (2026-12-17; SPF, DKIM and DMARC
all passed, SCL 5). Dev, the emulators and Firebase in memory keep Firebase's own mail, which they write
down instead of sending (signInDev.ts). Firebase's templates still send the address check (`confirmAddress`): its
sender name is North Star, the project's public name North Star (was "north-face"), its domain atem-lab.com once
Firebase has checked the DNS records (added 2026-12-17).

The link opens the app at `/?…&oobCode=…&mode=signIn` (Firebase's link, its continue address the page the person was
on, so a link opened signed out still goes on after: D-473). The app sees it at boot and signs in with it, the curtain
holding with its line (`signing in`), then goes on. Opened in another browser or on a phone, where the address isn't
kept: **"Which address was the link sent to?"** with the field and `sign in`: Firebase asks for it so a link sent to
someone else can't be used.

Waiting (D-453): the button that works is `working`; a failure stays under the ways in, in words, the button `ended="ill"`.
What a failure says:
- turning back from Google's or Microsoft's page: nothing; any other failure there is said on the landing once back (§8);
- the link used already, or older than its time (Firebase: about an hour): "This link has been used or is too old. Send
  a new one." with the field back;
- the address typed doesn't match the link's: "That's not the address the link was sent to.";
- the same address signed in another way before (Microsoft after Google with the same mail): "You've signed in with
  this address using Google. Use Google, then you can add Microsoft in Settings." (adding it: §4);
- offline: "Could not reach the server. Check your connection and try again." (as Google's today).

On the emulators the test people stay (Alice, Bob, Carol); the email way works there too, the emulator writes the link
into its log instead of mailing it, and the landing shows it under the field in dev only.

## 3. Loading

The landing is the first load, at its budget (193.0 of 193 KB). So only the three buttons are in it: what the email
way and Microsoft need (the field, Firebase's link functions, Microsoft's provider) is a part, `sign-in ways`
(`data/signIn.parts.ts`), asked for when the person points at or presses one of them, and at once when the address
holds a sign-in link. Google's button stays as it is. `check:bundle` holds the first load's budget; the part gets its
own.

## 4. Settings → account

Says how the person signs in (`Google`, `Microsoft`, `email link`, several when linked) under the name and address.
- **Address not confirmed** (only Microsoft can leave it so): "Your address isn't confirmed: invites to workspaces and
  North Star's key need it." with `confirm it` (Firebase sends a confirmation mail; the row says so).
- **Add a way** (`add Google`, `add Microsoft`): links it to this account (`linkWithPopup`), so either opens the same
  account. The email link needs no adding: an address confirmed by Google or Microsoft can always get a link.
- **Signing in again** (deleting the account, the backoffice, a key: functions take only a sign-in of the last minutes):
  the way the person signed in. Google's or Microsoft's window as today; for the email link, "We sent a link to
  sam@example.com: open it, then come back here." This tab waits for that sign-in (the browser's other tab signs the same
  person in afresh, which this tab sees) and goes on by itself; `cancel` stops waiting.

## 5. Rules and data

- **A request to join** carries the person's address so the owner sees who asks. Today the rule takes the sign-in's
  address without asking whether it is confirmed: with Google it always was. Now: an unconfirmed address is not sent
  (the request says the name only, and `address not confirmed` beside it for the owner). Rules and their tests change
  together; deployed when the user says so (D-322).
- **Invites** already ask for a confirmed address (`invited()`): unchanged. A person with an unconfirmed address
  invited by it is told on the workspaces page to confirm it.
- **Pictures:** only Google gives one (the presence rule takes only googleusercontent.com); Microsoft's and the email
  way's people are their initial in their colour, as anyone without a picture is today.
- **Functions:** they already go by a confirmed address and a recent sign-in, not by Google: unchanged.

## 6. What the user does in the consoles (before it is live)

1. Firebase console → Authentication → Sign-in method: **Email/Password** on, with **Email link (passwordless sign-in)**
   on (the password itself stays unused).
2. **Microsoft:** an app registration in Microsoft Entra (Azure portal → App registrations: any organisation's and
   personal accounts; the redirect address `https://north-star.atem-lab.com/__/auth/handler` (§8)), its
   client id and a secret into Firebase's Microsoft provider. The secret expires (at most two years): a date to note.
3. Authorized domains: `north-star.atem-lab.com` is there already (Google's popup uses it).
4. The mail's template (Authentication → Templates): the sender's name `North Star`, its words; later a sender on the
   lab's own domain.
5. atem-lab.com's privacy page names the three ways (its own session).

Until 1 and 2 are done the live landing shows only the ways that work: a flag per way in the env
(`VITE_SIGN_IN_WAYS=google,microsoft,email`), Google alone by default; the deploy reads it from the repo's Actions
variable `VITE_SIGN_IN_WAYS`.

Done 2026-12-11 (the console, by Claude in the user's Chrome): 1 (Email/Password on with the email link; the
password unused), 3 (checked), accounts linked by the same email (checked, the default). The email link tried for real the same day (localhost on the real
project): the mail came from Firebase, the link signed the user in to their existing Google account, now `Google or a
link by email`. Microsoft left for later (the user: no Azure directory for a personal account without a paid sign-up).

## 7. Steps

1. **The ways in** (§1–§3): the part, the landing's three ways and the email form, finishing a link at boot (the
   curtain's line, the other-browser question), the failures; the emulators' link in dev; the situations stage's
   `firebase/auth` grows the same functions; situations for each way, its waits and failures; unit tests for the
   errors' words and the kept address.
2. **Settings → account** (§4): how you sign in, confirming the address, adding a way, signing in again by the way
   you use (deleting, the backoffice, keys); situations.
3. **Rules** (§5): the join request with an unconfirmed address, the invite's note; `test:rules`; deploy when asked.
4. **Live** (§6): the user's console steps; the flag on; tried with a real mail and a real Microsoft account.

## 8. In the same tab, not a window (D-493, 2026-12-15)

The user, 2026-12-15: Google's sign-in opened in another window; "jira gibi yapalım". Google's and Microsoft's ways
go to their page in the same tab and come back (Firebase's `signInWithRedirect`), as Jira, Slack and Spotify do.
Settings' `add a way` and signing in again stay windows (a press there must not leave Settings).

- **What the person sees:** presses the way, the tab goes to Google's account list, picks one, comes back to the page
  it left, signed in, and goes on where it was going (D-473: the page asked for before, kept in this tab's session
  across the trip, `SESSION_KEY.signInAway`, taken once by the page after signing in). The page loads twice: before
  and on coming back (the second from the browser's cache). Back from Google by the back button: the landing as it
  was, its button no longer working. A failure there (an account with another way, no connection) is said under the
  ways in once back (`cameBack`, signInWays.ts, run at boot only when the tab is back from a sign-in page).
- **Firebase's helper pages on our own site:** Firebase's sign-in comes back through `/__/auth/handler` on its
  `authDomain`. On `north-star-db.firebaseapp.com`, another site, Safari and Firefox (and Chrome's partitioned storage)
  lose the result. So the helper pages are copied into `public/__/auth/` (`handler.html`, `handler.js`,
  `experiments.js`, `iframe.html`, `iframe.js`, from `https://north-star-db.firebaseapp.com/__/auth/<name>`; GitHub
  Pages serves `/__/auth/handler` from `handler.html`), and `/__/firebase/init.json`, which they read to check the key
  in their address, is written by the build from the build's config (vite.config.ts, never in the repo). The live
  build's `authDomain` is `north-star.atem-lab.com` (the repo's Actions variable `VITE_FIREBASE_AUTH_DOMAIN`). Google's
  screen then names our site instead of `north-star-db.firebaseapp.com`. Refresh the copies when Firebase changes them
  (rarely): the same five addresses.
- **Before it is live (the user, in the consoles):** Google Cloud console → APIs & Services → Credentials → the web
  client Firebase made ("Web client (auto created by Google Service)") → Authorized redirect URIs: add
  `https://north-star.atem-lab.com/__/auth/handler` (keep the firebaseapp.com one); then the repo's variable
  `VITE_FIREBASE_AUTH_DOMAIN` = `north-star.atem-lab.com`, then a deploy. Microsoft's app registration gets the same
  redirect address when it is made (§6). Local dev (`npm run dev`) signs in by the window as before: Firebase builds
  the helper pages' address only as https, so localhost can't host them, and a trip through the live site's loses the
  result in Chrome (another site); its `authDomain` is `north-star.atem-lab.com` too (.env.example). The emulators
  sign in as the test people.
- **Loading:** going there and coming back are in the sign-in ways' part (`signInCode`), fetched when the landing is
  idle and on pointing at a way; the first load keeps only where to go on to.
- **Not chosen:** Google's own in-page account box (FedCM, One Tap): it works reliably only with Google's own drawn
  button, in Chrome and Edge, and is held back for hours, then days after a person closes it; never Safari or Firefox.
  Google's page inside ours (a frame) is refused by Google itself.

## 9. The link's own code (D-537, 2026-12-25)

Firebase's email link is part of its password sign-in: one can't be on without the other, and the app has no passwords. So
the link's code is ours:

1. `sendSignInLink` makes a random code (32 bytes, `ns_…`), keeps only its hash with the hash of the address
   (`signInLinks/`, no client reads it) and mails `/…?signin=<code>`. The person sees nothing different.
2. Opened, the app sends the code and the address (kept in this browser, or asked for as before) to `useSignInLink`. It
   uses the code up (once, within the hour; five wrong addresses and it's gone), finds or makes the account with its
   address confirmed, and answers with a custom token the browser signs in with.
3. An account under that address that nobody ever confirmed and that has only a password is not the person's: it is
   deleted and theirs made new. One made by another provider and not confirmed is sent to that way.

An account made so has no provider of Firebase's: the app reads that as `a link by email` (`waysOf`, auth.ts). A link leads only to the app's own pages, with ids alone after `?` (`backTo`), and an address is plain ASCII: nothing a
stranger writes is read in the mail. The limits:
one address as before (`sam+x@` counts as `sam@`), one caller 20 an hour and 60 a day, and opens at most 60 an hour and
200 a day (a keyed hash of their address, gone after two days; an IPv6 network,
a /48, three times that; Gmail's dots don't make another address), all together 1,000 a day. Dev, the emulators and memory keep Firebase's own link. A built app on localhost
(`vite preview`) opens our link, but Google's way doesn't come back there (§8).

**Going live, in this order:** the functions (old pages still get Firebase's link, they don't ask with `own`) → a real link
tried → the app → an hour later, with no old link left to open, Email/Password off in the Firebase console
(Authentication → Sign-in method) → a real link tried again. Then `sendSignInLink`'s old half can go.
Checked by `npm run test:signin`, tests/unit/ownLink.test.ts, caller.test.ts.
