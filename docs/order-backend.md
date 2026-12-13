# Cash-on-delivery order backend

The storefront is a static Vite build on Cloudflare Pages. Orders are handled by Pages Functions in `functions/`, which talk to Firestore in the `gammbaz-ecommerce` project (`me-central1`) through the REST API using a service account. No payment gateway is involved: every order is cash on delivery.

## Why it is server-side

The browser never decides a price or a stock level.

- Prices come from `src/data/gammbazCatalog.ts`, the same catalog the storefront renders, evaluated inside the function.
- Delivery fees and the free-shipping threshold come from `INITIAL_SITE_SETTINGS`; coupons come from `INITIAL_COUPONS` and are re-validated on the server.
- Stock lives in the `inventory/{productId}` collection. An order reserves stock by writing the new level in the same atomic Firestore commit that creates the order, with an `updateTime` precondition on every inventory document. If another order wins the race, the commit fails and the function retries with fresh stock; nothing is written twice.
- A client cannot create orders directly: `firestore.rules` keeps `create: if false` on `orders`, so the only path is this API.

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/orders` | none | Place a cash-on-delivery order. Body: `{ customer: {name,email,phone,city,address,notes?}, items: [{productId, quantity}], couponCode? }`. Returns the order number and the server-computed totals. |
| `GET` | `/api/orders/{orderNumber}?contact=…` | none, but needs the contact used at checkout | Private order lookup. Returns status, totals and line items only when the email or phone matches the stored order. |
| `GET` | `/api/stock` | none | Remaining stock per product, so the storefront can show sold-out items. |
| `GET` | `/api/admin/orders?status=…` | Firebase ID token of an admin | Order queue for the studio. |
| `PATCH` | `/api/admin/orders/{orderNumber}` | Firebase ID token of an admin | Change status/payment status. Moving an order to `cancelled` returns its units to stock. |

Admin requests send `Authorization: Bearer <Firebase ID token>`. The function verifies the token signature against Google's Firebase signing keys, checks the audience and issuer against the project, then allows the call when the user's email is listed in `ADMIN_EMAILS` or a document exists at `admins/{uid}`.

## Collections

- `orders/{orderNumber}` — `GMB-######` document id, fields exactly as `firestore.rules` validates them (`paymentMethod: 'cod'`, `paymentStatus: 'pending'`, `status: 'pending'` on creation).
- `orders/{orderNumber}/items/{productId}` — line items with the price used at the time of the order.
- `inventory/{productId}` — `{ productId, stock, updatedAt }`, created on first order from the catalog's starting stock.

## Configuration

Set these as Cloudflare Pages environment variables (encrypted), for both production and preview:

| Variable | Meaning |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | Full service-account JSON on one line. Server-side only. |
| `FIREBASE_PROJECT_ID` | Optional; defaults to the service account's project. |
| `ADMIN_EMAILS` | Comma-separated emails allowed to manage orders, e.g. the studio owner's Google account. |

The Firebase Web app values (`VITE_FIREBASE_*`) stay public and are only used for sign-in and for the admin screen.

## Local verification

```bash
npm run typecheck
npm test          # order pricing, stock, retry and lookup tests run against an in-memory Firestore double
npm run build
```

The tests cover server-side pricing, coupon validation, free shipping, oversell rejection, a lost stock race, contact-gated lookup, and stock restoration on cancellation.

## Known limits

- Lookup is protected by the order number plus the contact used at checkout, with no rate limiting yet. Add a per-IP or per-order attempt limit before promoting the store widely.
- `inventory` starts from the catalog's stock numbers; adjust them with a Firestore write (or extend the admin screen) when the studio counts differ.
- Email confirmations are not sent. The order number is shown on screen and can be tracked with the contact.
