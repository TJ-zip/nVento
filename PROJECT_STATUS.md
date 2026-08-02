# Project status

**Last updated:** 2 August 2026
**Phase:** Discovery complete, awaiting two decisions before build
**Repository:** `TJ-zip/nVento`
**Application code written:** none

---

## 1. Where things stand

Discovery is done. The product is defined in enough detail to build, with two
exceptions recorded in section 3, both of which are consequences of the
"local and offline" requirement colliding with other requirements.

No framework has been chosen and installed yet, no dependencies added, no
environment variables required so far.

## 2. What is decided

### Audience and scale

| Question | Answer |
|---|---|
| Business type | Kirana store |
| Users | Owner plus a few staff |
| Scale target | ~200 SKUs, ~30 entries per day |
| Branches | Single shop in v1; multi-branch is v2 |
| Purpose of build | A real pilot shop, not a demo |

### Scope of record-keeping

| Question | Answer |
|---|---|
| Sales granularity | Item-wise, so stock decrements automatically |
| Customer billing/invoicing | Out of scope — purely internal record-keeping |
| Cash in hand | Manual figure in the demo; computed sales − purchases − expenses is wanted as a feature |
| Money direction | Both — the shopkeeper has creditors (he owes) and debtors (he is owed) |

### Voice

| Question | Answer |
|---|---|
| Languages | Hindi and English |
| Language toggle | Required in v1, including inside the voice window |
| Speech engine | Web Speech API (browser built-in) |
| Intents covered | Stock-in, sales, payments received, expenses — these four only |
| Unknown product | Offer to create a new SKU, phrased as a question because the input was unclear |
| Ambiguous match | Prompt for the missing detail, e.g. "please specify further — 800g packet?" |

### Alerts

| Question | Answer |
|---|---|
| Low-stock threshold | Manually set per product |
| Expiry warning window | Manually set |
| Dead stock | Default 30 days without a sale |
| Delivery | In-app only, plus in-app notifications |

### Vendors and WhatsApp

| Question | Answer |
|---|---|
| Method | `wa.me` click-to-chat link plus a copy-to-clipboard button |
| Official Cloud API | Not now — no consent framework in place |
| Message style | Crafted for the recipient, using WhatsApp's own formatting rules |
| Partial payments | Not in v1 |
| Per-vendor history | Yes — payment history and a running balance |

### Product

| Question | Answer |
|---|---|
| Phone-friendly | Yes, from the start |
| Storage | Local and offline |
| Branding | Logo designed in-repo; see `docs/assets/logo.svg` |
| Pricing/subscription | Out of scope — product only |
| First three features | Voice entry, dashboard with alerts, vendor dues with WhatsApp |

## 3. Open decisions — these block the build

### Decision A — how do owner and staff share the books?

Browser-local storage lives on one device. If the owner and each staff member use
their own phones, each phone keeps its own separate books and the owner's
dashboard will never show what staff entered. There is no way around this without
a server.

- **A1 — One shared shop device.** A counter phone or tablet everyone uses. Each
  entry is tagged with a staff name chosen from a list. No logins, no passwords.
  Fully offline. **Recommended for v1.**
- **A2 — Real multi-device sync.** Requires a hosted database, a network
  connection, and an account you would need to create. Contradicts the offline
  requirement.

**Status: awaiting your decision.**

### Decision B — how are the pilot shop's books protected from loss?

Browser storage can be wiped by clearing browser data, and is lost with the
device. For a real shop this is a serious risk.

- **B1 — Manual backup.** A prominent Backup button exporting the whole database
  to a file, a reminder if no backup has been taken in 7 days, and a Restore
  function. No backend, no accounts. **Recommended for v1.**
- **B2 — Cloud backup/sync.** Safer, but needs a backend and an account.

**Status: awaiting your decision.**

## 4. Known constraints discovered during discovery

1. **Voice entry cannot be offline.** Chrome implements the Web Speech API by
   streaming microphone audio to Google's servers and returning text. It is free
   and needs no key, but it needs a working internet connection, and audio leaves
   the device. All other features will work fully offline. This must be disclosed
   to the pilot shop.
2. **Browser support for speech is uneven.** Good on Chrome, including Android
   Chrome. Absent in Firefox. Unreliable on iOS Safari. The app must detect this
   and fall back to manual entry rather than appearing broken.
3. **One language per recognition session.** The Web Speech API cannot listen for
   Hindi and English simultaneously, which is why the in-window language toggle is
   necessary. Mixed speech such as "bees Amul butter" will be handled by teaching
   the parser Hindi numerals and month names, so either toggle position yields a
   correct entry.

## 5. Verification performed

- Repository inspected before any change: `TJ-zip/nVento`, default branch `main`,
  public, created 30 July 2026, containing only `sample.md` (12 bytes). No
  framework, no `package.json`, no CI, no deployment configuration.
- Reference video inspected: 576×1024, 30.02 s, 29.98 fps. Ten frames sampled and
  read to extract the interaction flow. The audio track was not transcribed, as no
  audio tooling was available in the working environment; conclusions are drawn
  from on-screen text only.
- No tests have been run, because no code exists to test.
- No deployment has been verified; no deployment tooling is connected to this
  session.

## 6. Next actions

1. You answer Decision A and Decision B above.
2. This branch is reviewed and merged.
3. Scaffold chosen and installed, mobile-first, with the data model in
   `docs/data-model.md`.
4. Build in this order: voice entry, then dashboard and alerts, then vendor dues
   and WhatsApp.
5. Pilot with one real shop, watching specifically for speech accuracy in a noisy
   shop and whether staff trust the confirm step.
