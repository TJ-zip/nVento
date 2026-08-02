# Data model

Sized for ~200 SKUs and ~30 entries per day in a single shop. Local-first.

Monetary values are stored as **integer paise**, never floats, to avoid rounding
errors accumulating in the ledger. Dates are ISO `YYYY-MM-DD`.

---

## product

The catalogue item.

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `name` | string | English display name, e.g. "Amul Butter" |
| `nameHi` | string? | Hindi name, for display and voice matching |
| `aliases` | string[] | Spoken variants the parser should match |
| `unit` | enum | `piece`, `kg`, `g`, `litre`, `ml`, `packet` |
| `packSize` | string? | e.g. "800g" — the field that disambiguates D12 |
| `category` | string? | |
| `sellPrice` | int | paise |
| `costPrice` | int | paise |
| `lowStockThreshold` | number | manual, per D13 |
| `expiryWarningDays` | number? | manual, per D13 |
| `tracksExpiry` | boolean | false for salt, true for dairy |
| `createdAt` | datetime | |

`packSize` exists specifically so "10 bread" can be detected as ambiguous when two
products share a name but differ in pack size.

## batch

A quantity of one product with a single expiry date. Only for products where
`tracksExpiry` is true.

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `productId` | string | |
| `expiryDate` | date | |
| `quantityRemaining` | number | |
| `receivedAt` | datetime | |

Sales consume the earliest-expiring batch first, so expiry alerts stay truthful.

## stockMovement

The append-only spine of the system. Stock on hand is derived by summing these,
never stored as a mutable number, so the books can always be reconstructed and
audited.

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `productId` | string | |
| `batchId` | string? | |
| `type` | enum | `purchase`, `sale`, `adjustment` |
| `quantity` | number | positive in, negative out |
| `unitPrice` | int | paise |
| `partyId` | string? | supplier or khata customer |
| `enteredBy` | string? | staff name, per Decision A1 |
| `source` | enum | `voice`, `manual` |
| `occurredAt` | datetime | |

`source` is recorded so voice accuracy can be measured during the pilot.

## party

One entity for both sides of the ledger, per D5.

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `name` | string | |
| `phone` | string | E.164 without `+`, e.g. `9198…` — required for `wa.me` |
| `type` | enum | `supplier`, `customer`, `both` |
| `preferredLanguage` | enum | `hi`, `en` — drives message language |
| `balance` | int | paise; positive = they owe the shop, negative = shop owes them |
| `notes` | string? | |

## payment

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `partyId` | string | |
| `direction` | enum | `received`, `paid` |
| `amount` | int | paise |
| `method` | enum | `cash`, `upi`, `other` |
| `note` | string? | |
| `occurredAt` | datetime | |

No partial-payment allocation against specific invoices, per D18. A payment moves
the party's running balance and appears in that party's history.

## expense

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `label` | string | e.g. "bijli bill" |
| `amount` | int | paise |
| `category` | string? | |
| `occurredAt` | datetime | |

Recurring expenses are deferred; the field shape above will support them later
without migration.

## shopSettings

| Field | Type | Notes |
|---|---|---|
| `shopName` | string | |
| `ownerName` | string | drives the "Good morning, Ramesh" greeting |
| `language` | enum | `hi`, `en` — default toggle position |
| `openingCashBalance` | int | paise, per D4 |
| `deadStockDays` | number | default 30, per D14 |
| `staffNames` | string[] | per Decision A1 |
| `lastBackupAt` | datetime? | drives the 7-day backup reminder, per Decision B1 |

---

## Derived values

None of these are stored; all are computed on read.

| Value | Derivation |
|---|---|
| Stock on hand | Sum of `stockMovement.quantity` for the product |
| Cash in hand | `openingCashBalance` + payments received − payments paid − expenses |
| Low stock | Stock on hand ≤ `product.lowStockThreshold` |
| Expiring soon | `batch.expiryDate` within `expiryWarningDays` and quantity > 0 |
| Dead stock | No `sale` movement in `deadStockDays`, stock on hand > 0 |
| Best sellers | Sale quantity grouped by product over a chosen window |
| Party balance | Opening + purchases/sales on credit − payments |
