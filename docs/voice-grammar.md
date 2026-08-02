# Voice grammar

What a user can say, and how nVento turns it into a record.

Four intents only, per D9. Every result passes through a confirmation screen
before it is saved, per D10.

---

## The interaction, start to finish

1. User taps the mic. The card reads **"Bolo, likh dete hain"**.
2. A language toggle sits in the window itself — हिं / EN — because the person
   speaking may not read English.
3. Prompt text shows an example so the user knows the shape of a valid sentence.
4. Recording, then **"Transcribing and parsing…"**.
5. A **HEARD** line quotes the raw transcript verbatim, in quotes and italics.
6. Parsed values appear as **editable fields** — product, quantity, expiry.
7. **Record again** or **Save to inventory**.

Step 5 matters more than it looks: showing the raw transcript is how the user
learns what the app can and cannot hear, and how he learns to trust it.

---

## Intent 1 — Stock in

> "20 Amul butter, expiry 15 March 2027"
> "bees Amul butter, expiry pandrah March"
> "das kilo chawal Sharma ji se"

Extracted: quantity, unit, product, expiry date (optional), supplier (optional).

## Intent 2 — Sale

> "sold 2 Parle-G"
> "do Parle-G bik gaya"
> "5 kilo aata Verma ji ko udhaar"

Extracted: quantity, unit, product, customer and credit flag (optional).
Decrements the earliest-expiring batch first.

## Intent 3 — Payment received

> "Verma ji gave 2000 rupees"
> "Verma ji se do hazaar mile"

Extracted: party, amount, method if stated.

## Intent 4 — Expense

> "bijli bill 1500"
> "paid 500 for transport"

Extracted: label, amount.

---

## Numbers the parser must know

Speech recognition in `hi-IN` returns Hindi numerals as words. These are required
vocabulary, not optional polish.

| Spoken | Value | | Spoken | Value |
|---|---|---|---|---|
| ek | 1 | | solah | 16 |
| do | 2 | | sattrah | 17 |
| teen | 3 | | atharah | 18 |
| chaar | 4 | | unnees | 19 |
| paanch | 5 | | bees | 20 |
| chhah | 6 | | pachees | 25 |
| saat | 7 | | tees | 30 |
| aath | 8 | | chalees | 40 |
| nau | 9 | | pachaas | 50 |
| das | 10 | | sau | 100 |
| gyarah | 11 | | hazaar | 1,000 |
| barah | 12 | | lakh | 100,000 |
| terah | 13 | | | |
| chaudah | 14 | | **aadha** | 0.5 |
| pandrah | 15 | | **dedh** | 1.5 |
| | | | **dhai** | 2.5 |
| | | | **paune** | ×0.75 |
| | | | **sava** | +0.25 |
| | | | **saadhe** | +0.5 |

`dedh kilo` and `dhai kilo` are everyday kirana speech. A parser that cannot
handle them will feel broken on day one.

## Units

| Spoken | Canonical |
|---|---|
| kilo, kg, kilogram | `kg` |
| gram, gm, g | `g` |
| litre, liter, ltr | `litre` |
| ml | `ml` |
| packet, pouch, pack | `packet` |
| piece, pcs, nag, adad | `piece` |
| darjan, dozen | `piece` × 12 |
| peti, carton, box | `piece` × pack size |

## Dates

Accepted: "15 March 2027", "pandrah March", "March 2027", "next month",
"agle mahine", "15/03/2027".

Month names in both languages. A month with no year resolves to the next
occurrence of that month, never a past date — a stock item does not arrive
already expired. A month with no day resolves to the last day of that month,
which is how printed packaging expiry usually reads.

---

## When the parser is unsure

### No product match — offer to create it (D11)

> **EN:** "We couldn't find that product. What you said wasn't clear to us — should we create a new item called *Amul Butter*?"
> **हिं:** "यह सामान नहीं मिला। आपने जो कहा वह हमें साफ़ नहीं सुनाई दिया — क्या *Amul Butter* नाम से नया सामान बनाएँ?"

Actions: **Yes, create it** / **No, let me say it again**.

The wording puts the fault on the app's hearing, never on the user.

### Ambiguous product — ask for the missing detail (D12)

If "10 bread" matches both an 800 g packet and a 400 g carton:

> **EN:** "Please specify further — 800g packet?"
> **हिं:** "थोड़ा और बताइए — 800g वाला पैकेट?"

Candidates are shown as large tap targets. The app never picks one silently.

### Unsure of the number

Quantity field is left empty and focused, with a number pad open. Everything else
stays filled, so the user fixes one thing rather than starting over.

### Nothing heard

A plain message and a **Record again** button. No error codes.

---

## Browser support and fallback

| Browser | Behaviour |
|---|---|
| Chrome, desktop and Android | Full support |
| Edge | Full support |
| Safari, iOS | Unreliable — treat as unsupported |
| Firefox | Not supported |

Where unsupported, the mic is replaced with a manual entry form and one honest
sentence explaining that voice needs Chrome. The app must never present a mic
button that cannot work.

**Voice requires internet.** Chrome streams audio to Google's servers for
recognition. When offline, the mic is disabled with an explanation, and manual
entry continues to work normally, because everything else is local.
