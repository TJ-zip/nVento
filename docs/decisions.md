# Decision log

Every decision here came out of discovery. Where a decision has a consequence the
user should understand, the consequence is stated plainly rather than hidden.

---

## Product shape

### D1 — Kirana store first, one vertical only

Expiry dates and batch tracking are central to groceries and near-meaningless for
apparel. Building for "all small businesses" at once would produce a data model
that serves none of them well. Kirana first; generalise only after a shop is
using it daily.

### D2 — Item-wise sales, not a daily total

Recording *which* SKU sold is what makes best-sellers, dead stock and automatic
stock decrement possible. A daily lump-sum figure cannot produce any of them.

The cost is real: item-wise entry is more work at the counter. This is precisely
why voice entry is the flagship feature and not a gimmick — it is the thing that
makes item-wise recording survivable for a busy shopkeeper.

### D3 — No customer billing or invoicing

Purely internal record-keeping. The shop keeps billing wherever it does it today.
This removes GST invoice formatting, print layouts and bill numbering from scope.

### D4 — Cash in hand is computed, with a manual opening balance

The reference demo showed a static figure. The real behaviour: the user sets an
opening cash balance once, and from then on

```
cash in hand = opening + sales received − purchases paid − expenses paid
```

Sales are recorded pre-tax and post-discount, matching the demo.

### D5 — Both creditors and debtors

The shopkeeper owes his suppliers and is owed by his khata customers. One
`party` entity carries a signed running balance rather than two near-identical
features.

---

## Voice

### D6 — Web Speech API, with its limits disclosed

Built into the browser. No key, no account, no cost. Chosen deliberately over a
paid cloud API for the prototype.

**Consequence that must not be buried:** Chrome implements this by streaming
audio to Google's servers. Voice entry therefore requires internet and sends
audio off the device. Every other feature works offline. The pilot shop should be
told this.

**Consequence for browsers:** works on Chrome including Android Chrome, absent on
Firefox, unreliable on iOS Safari. The app detects support and falls back to
manual entry with a plain explanation instead of a broken button.

### D7 — Language toggle is a technical necessity

The Web Speech API accepts one language code per session — `hi-IN` or `en-IN`,
never both. There is no "detect automatically" option. The toggle must therefore
appear both on the dashboard and inside the voice window, because the person
speaking may be a staff member who does not read English.

### D8 — The parser must understand mixed speech

Real speech is "bees Amul butter, expiry pandrah March" — Hindi numbers and
grammar around English brand names. The parser handles Hindi numerals, Hindi
fractional quantities such as *dedh* and *dhai*, and Hindi and English month
names, so a correct entry results whichever way the toggle is set. Details in
[`voice-grammar.md`](voice-grammar.md).

### D9 — Four intents only

Stock-in, sales, payments received, expenses. Nothing else is voice-driven in v1.

### D10 — Confirm before save, always

Taken directly from the reference flow, and the single most important trust
decision in the product. Recognised speech is shown as editable fields with a
"heard" line quoting what was understood. Nothing reaches the books until the
user taps save. A non-technical user will abandon a tool that silently records
the wrong thing.

### D11 — Unknown product offers SKU creation, phrased as a question

When no product matches, the app does not silently invent an SKU. It asks, in the
user's language, whether to create one — framed around the input being unclear
rather than the user being wrong.

### D12 — Ambiguous product asks for the missing detail

If "10 bread" could mean the 800 g packet or the 400 g carton, the app asks
"please specify further — 800g packet?" and offers the candidates as large tap
targets. It never guesses.

---

## Alerts

### D13 — Thresholds are manual, not algorithmic

Low-stock level per product and expiry warning window are both set by hand.
Sales-velocity forecasting would be more clever and far less predictable; a
shopkeeper needs to understand why he is being warned.

### D14 — Dead stock defaults to 30 days without a sale

Adjustable later, fixed at 30 for v1.

### D15 — Alerts stay in the app

On-dashboard chips, matching the reference video's Expiring / Low stock / Expires
row, plus in-app notifications. No SMS, no automated WhatsApp pushes.

---

## WhatsApp

### D16 — `wa.me` links and copy-to-clipboard, not the Cloud API

The official WhatsApp Business Cloud API requires a Meta Business account, a
verified number, pre-approved templates, per-message fees and weeks of approval.
More importantly, **no opt-in consent framework exists yet**, and sending
automated reminders without consent carries real regulatory and account-ban risk.

So: the app composes the message and the shopkeeper sends it himself from his own
number, one tap. Free, immediate, no approvals, and consent is implicit because a
human chose to send it.

### D17 — Messages are written for the recipient and formatted for WhatsApp

Templates in [`whatsapp-messages.md`](whatsapp-messages.md), using WhatsApp's
actual formatting syntax, in the recipient's language.

### D18 — No partial payments; yes to history and running balance

A payment is recorded in full against a party. Each party shows its payment
history and current running balance.

---

## Platform

### D19 — Mobile-first from the first line of code

Most Indian shopkeepers have only a phone. Building desktop-first and adapting
later costs a rebuild; building mobile-first costs nothing extra now.

### D20 — Local-first persistent storage, not demo data

A real on-device database that survives refresh, restart and loss of network,
holding years of entries at this scale. Explicitly *not* throwaway seeded demo
data, because the target is a real pilot shop.

**Two consequences are unresolved and are tracked as Decision A and Decision B in
`PROJECT_STATUS.md`:** device-local data cannot be shared between owner and staff
without a backend, and it can be lost if the browser is cleared.

### D21 — Product only, no pricing or subscriptions

---

## Deferred scope

Agreed as valuable, deliberately not in v1:

- Profit and loss summary
- Average payment-receiving time
- Waste and damaged goods
- Recurring expenses
- Seasonal and cyclical demand trends, e.g. heavier grocery buying at month start
- Multi-branch — planned for v2
- Staff logins and per-user permissions
- GST reporting
- Barcode scanning

They are deferred because none of them mean anything until the shop is reliably
entering daily data. Get the entry loop right first.
