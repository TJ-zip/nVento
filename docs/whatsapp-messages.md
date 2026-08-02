# WhatsApp messages

How nVento composes payment reminders, and the formatting rules it must obey.

Delivery is by `wa.me` link and copy-to-clipboard, sent by the shopkeeper from his
own number, per D16. No automated sending, no Cloud API, no consent risk.

---

## WhatsApp formatting syntax

WhatsApp does not use Markdown. It uses its own syntax, and getting it wrong
leaves raw punctuation visible in the message.

| Effect | Syntax | Example |
|---|---|---|
| Bold | single asterisk | `*₹4,500*` |
| Italic | single underscore | `_pichhle mahine_` |
| Strikethrough | single tilde | `~₹5,000~` |
| Monospace | three backticks | ` ```12/03/2026``` ` |
| Bulleted list | hyphen + space at line start | `- Amul Butter` |
| Numbered list | number, dot, space | `1. Amul Butter` |

Two traps worth stating explicitly:

1. **Use a hyphen for bullets, never an asterisk.** An asterisk at the start of a
   line will be read as bold and will swallow the rest of the line.
2. **Amounts wrapped in asterisks must not have a space between the asterisk and
   the digits.** `* ₹4,500 *` renders as literal asterisks.

## Building the `wa.me` link

```
https://wa.me/<phone>?text=<url-encoded message>
```

- `<phone>` is country code plus number, digits only — no `+`, no spaces, no
  dashes. India: `919876543210`.
- The message must be URL-encoded. Newlines become `%0A`.
- Keep messages short. Very long URLs get truncated by some clients.

---

## Template — reminder to a customer who owes the shop

**English**

```
Namaste *Verma ji*,

This is a gentle reminder from *Sharma General Store*.

Amount pending: *₹4,500*
Since: _12 March_

Recent purchases:
- Aata 10kg — ₹450
- Refined Oil 5L — ₹850

Kindly clear it at your convenience. Thank you for your business.
```

**Hindi**

```
नमस्ते *वर्मा जी*,

*शर्मा जनरल स्टोर* की तरफ़ से एक विनम्र याद दिलाना।

बकाया राशि: *₹4,500*
तारीख़ से: _12 मार्च_

हाल की ख़रीद:
- आटा 10kg — ₹450
- रिफाइंड तेल 5L — ₹850

सुविधा अनुसार भुगतान कर दीजिए। धन्यवाद।
```

## Template — note to a supplier the shop owes

```
Namaste *Gupta Traders*,

From *Sharma General Store*.

Outstanding on our side: *₹12,000*

We will settle this by *5 August*. Please share the pending bill copies if any.

Thank you.
```

---

## Rules the composer must follow

1. **Language follows the recipient**, from `party.preferredLanguage`, not the
   shopkeeper's own toggle. A reminder in a language the recipient cannot read is
   worse than none.
2. **Always address by name.** Templates are only tolerated because they do not
   feel like templates.
3. **Bold exactly one thing: the amount.** Bolding everything bolds nothing.
4. **Tone is a polite nudge, never a threat.** These are relationships the
   shopkeeper depends on. "Gentle reminder", "at your convenience", and a thank
   you at the end are deliberate.
5. **Show the working.** Listing recent purchases prevents the reply "kis cheez
   ka paisa?" and the argument that follows.
6. **Always offer copy-to-clipboard alongside the link**, since some users prefer
   to paste into an existing chat rather than open a new one.
7. **Preview before sending.** The shopkeeper sees the exact rendered message
   first — same confirm-before-commit principle as voice entry, per D10.
