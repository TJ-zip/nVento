<p align="center">
  <img src="docs/assets/logo.svg" alt="nVento" width="120" />
</p>

<h1 align="center">nVento</h1>

<p align="center"><em>Bolo, likh dete hain.</em><br/>Speak. We'll write it down.</p>

---

## What this is

nVento is an inventory and ledger tool for small Indian retail — starting with the
kirana store. It is built for a shopkeeper who is not comfortable with software,
who is busy at the counter, and who currently keeps stock in his head and dues in
a notebook.

The core idea is that **the shopkeeper should not have to type.** He speaks a
sentence in Hindi or English, nVento parses it, shows him what it understood, and
he taps once to confirm.

> "20 Amul butter, expiry 15 March 2027" → Amul Butter | 20 | 15/03/2027 → **Save**

## Status

**Pre-build.** This branch contains the product definition only. No application
code has been written yet. See [`PROJECT_STATUS.md`](PROJECT_STATUS.md) for what
is decided, what is open, and what happens next.

## The three things v1 must do

1. **Voice entry** — record stock-in, sales, payments and expenses by speaking.
2. **Dashboard with alerts** — low stock, approaching expiry, dead stock.
3. **Vendor dues with one-tap WhatsApp reminders** — a ready-to-send message and
   a `wa.me` link.

Everything else — P&L, average payment-receiving time, waste and damage,
recurring expenses, seasonal trends, multi-branch — is deliberately deferred.
See [Deferred scope](docs/decisions.md#deferred-scope).

## Design principles

These are binding constraints, not preferences.

- **Nothing is saved without confirmation.** Voice output is always shown as
  editable fields before it touches the books. The user is never surprised.
- **One screen, one job.** No dense toolbars, no nested menus, no settings the
  user must find to get started.
- **Big targets, few of them.** The primary action on any screen is unmistakable.
- **Words, not jargon.** "Paise aane hain" beats "Accounts Receivable".
- **The phone is the computer.** Mobile-first from the first line of code.
- **It must work when the shop's internet is bad.** Local-first storage, with a
  documented exception for speech recognition (see below).

## Key constraints worth knowing up front

| Constraint | Consequence |
|---|---|
| Web Speech API is browser-built-in and free | No API key, no account, no per-minute cost |
| Web Speech API in Chrome sends audio to Google | **Voice entry is not offline.** Everything else is |
| Web Speech API takes one language per session | The Hindi/English toggle is technically required, not cosmetic |
| Browser-local storage is per-device | Owner and staff cannot share books without a backend |
| Browser-local storage can be cleared by the user | Manual backup/restore is a v1 safety requirement |

## Documentation

| Document | Purpose |
|---|---|
| [`PROJECT_STATUS.md`](PROJECT_STATUS.md) | Current state, open decisions, next actions |
| [`docs/decisions.md`](docs/decisions.md) | Every product decision and its reasoning |
| [`docs/data-model.md`](docs/data-model.md) | Entities, fields and relationships |
| [`docs/voice-grammar.md`](docs/voice-grammar.md) | What the user can say and how it is parsed |
| [`docs/whatsapp-messages.md`](docs/whatsapp-messages.md) | Message templates and WhatsApp formatting rules |

## Name

**nVento** — from *inventory* and *inventar*. The lowercase `n` and the capital
`V` are intentional; the V doubles as the downward tick in the logo.
