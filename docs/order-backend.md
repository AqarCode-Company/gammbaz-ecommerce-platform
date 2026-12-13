# Cash-on-delivery order backend

The storefront is a static Vite build on Cloudflare Pages. Orders are handled by Pages Functions in `functions/`, which store orders and stock in a **Cloudflare D1** database bound to the project as `DB`. No payment gateway and no third-party credential are involved: every order is cash on delivery, and the only secret the deployment needs is the owner's admin allow-list.

## Why it is server-side

The browser never decides a price or a stock level.

- Prices come from `src/data/gammbazCatalog.ts`, the same catalog the storefront renders, evaluated inside the function.
- Delivery fees, the free-shipping threshold and coupons come from `INITIAL_SITE_SETTINGS` and `INITIAL_COUPONS` and are re-checked on the server.
- Stock lives in `inventory`. An order decrements it inside one D1 batch (a single SQLite transaction) together with the order and its line items. A `BEFORE UPDATE` trigger raises `insufficient_stock` if any decrement would cross zero, which aborts and rolls back the whole batch, so a cart can never be oversold and a failed order leaves nothing behind.
- Order numbers are the primary key, so a duplicate insert fails the batch and the function retries with a new number.

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/orders` | none | Place a cash-on-delivery order. Body: `{ customer: {name,email,phone,city,address,notes?}, items: [{productId, quantity}], couponCode? }`. Returns the order number and the server-computed totals. |
| `GET` | `/api/orders/{orderNumber}?contact=…` | none, but needs the contact used at checkout | Private order lookup. Returns status, totals and line items only when the email or phone matches the stored order. |
| `GET` | `/api/stock` | none | Remaining stock per product, so the storefront can show sold-out items. |
| `GET` | `/api/admin/orders?status=…` | Firebase ID token of an admin | Order queue for the studio. |
| `PATCH` | `/api/admin/orders/{orderNumber}` | Firebase ID token of an admin | Change status/payment status. Moving an order to `cancelled` returns its units to stock, once. |

Admin requests send `Authorization: Bearer <Firebase ID token>`. The function verifies the token signature against Google's public Firebase signing keys, checks the audience and issuer against `FIREBASE_PROJECT_ID`, then allows the call when the signed-in email is listed in `ADMIN_EMAILS`. No service account is used anywhere: the API only ever verifies public tokens.

## Tables

`orders` (one row per order, `order_number` primary key), `order_items` (line items with the price used at the time), and `inventory` (`product_id`, `stock`, `updated_at`). See `schema.sql`.

## Setup

```bash
wrangler d1 create gammbaz-orders            # paste the database_id into wrangler.toml
wrangler d1 execute gammbaz-orders --remote --file=./schema.sql
```

Cloudflare Pages environment variables (production and preview):

| Variable | Meaning |
|---|---|
| `FIREBASE_PROJECT_ID` | The Firebase project used for Google sign-in, e.g. `gammbaz-ecommerce`. |
| `ADMIN_EMAILS` | Comma-separated emails allowed to manage orders. |

`ADMIN_EMAILS` is a plain variable, not a secret; the Firebase Web values (`VITE_FIREBASE_*`) stay public and are only used for sign-in.

## Local verification

```bash
npm run typecheck
npm test        # runs the real schema against SQLite in memory
npm run build
```

The tests cover server-side pricing, coupons, free shipping, oversell rejection with a full rollback, two orders competing for the last unit, contact-gated lookup, admin listing, and restock-on-cancel being applied exactly once.

## Known limits

- Lookup is protected by the order number plus the contact used at checkout, with no rate limiting yet. Add a per-IP or per-order attempt limit before promoting the store widely.
- `inventory` starts from the catalog's stock numbers; adjust the rows when the studio's count differs.
- Email confirmations are not sent. The order number is shown on screen and can be tracked with the contact.
