# Signing in: Google, Microsoft, or a link by email

Status: planned 2026-12-11 (D-474, replacing D-011's "Google only"); steps in §7; steps 1 to 3 built 2026-12-11, step 3's rule deployed.

The user, 2026-12-11: "email üzerinden giriş, google ya da microsoft olsun. GitHub'ı ve Apple'ı boşver." Three ways in,
all through Firebase Auth, which the app already uses: no password anywhere, no account form of our own.

## 1. The three ways

| Way | What the person does | Address confirmed? |
| --- | --- | --- |
| **Google** (as today) | `sign in with Google`, Google's window, picks an account | always |
| **Microsoft** | `sign in with Microsoft`, Microsoft's window (Outlook, Hotmail, Live, work and school accounts) | not always: Firebase marks it confirmed only when Microsoft says so |
| **A link by email** | types an address, `email me a link`, opens the mail, presses the link | always (having the mail is the proof) |

No password and no sign-up step: the first sign-in makes the account, as Google's does today.

## 2. The landing

The title, then the ways in, one under the other, at the size of today's button (`lg`):
- `sign in with Google` (the page's main button, as today);
- `sign in with Microsoft`;
- `sign in with email`: pressed, it turns into the address field in its place (`Field`, the keyboard in it) with
  `email me a link` beside it and `back` to the three buttons. Enter sends.

Sent: the field's place says **"Check your inbox. We sent a link to sam@example.com: open it in this browser."** with
`send again` (after 30 s) and `use another address`. The address is kept in this browser (`state/local.ts`, a new
key) until the link is used or a day has passed, so the link opened here needs nothing typed.

The link opens the app at `/?…&oobCode=…&mode=signIn` (Firebase's link, its continue address the page the person was
on, so a link opened signed out still goes on after: D-473). The app sees it at boot and signs in with it, the curtain
holding with its line (`signing in`), then goes on. Opened in another browser or on a phone, where the address isn't
kept: **"Which address was the link sent to?"** with the field and `sign in`: Firebase asks for it so a link sent to
someone else can't be used.

Waiting (D-453): the button that works is `working`; a failure stays under the ways in, in words, the button `ended="ill"`.
What a failure says:
- the popup closed: nothing (as today);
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
   personal accounts; the redirect address Firebase gives, `https://north-star-db.firebaseapp.com/__/auth/handler`), its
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
