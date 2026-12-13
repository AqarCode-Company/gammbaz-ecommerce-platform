# GAMMBAZ storefront

This branch is a storefront preview, not a live shop. It does not accept orders, process payments, submit contact forms, or collect newsletter sign-ups. It ships no credentials and does not deploy Firebase resources.

## Run it

Use Node 24.12 or a newer Node 24 release. npm is the package manager for this branch.

```sh
npm ci
npm run dev
```

For a production-style preview:

```sh
npm run typecheck
npm run lint:rules
npm test
npm run build
npm start
```

`npm run build` creates the frontend in `dist/`. It does not start the backend. `npm start` serves the built storefront and read-only API on the same origin. Open `http://localhost:3000`, or configure `PORT`. A static-only host needs an SPA rewrite to `index.html` for frontend routes and will not run `/api`; the recommended setup for this preview is a Node web service with build command `npm ci && npm run build` and start command `npm start`. No host has been provisioned.

- `src/`: React pages, components, state and Firebase client services
- `src/data/`: starter catalog and site settings
- `public/`: storefront images, icons and social assets
- `server/`: Express application, Node entry point, read-only currency endpoint and HTTP tests
- `firestore.rules`: candidate access rules, not verified in the emulator or deployed

By default, the preview uses the bundled catalog. No Firebase or payment key is needed. For isolated Firebase staging only, copy `.env.example` to `.env`, use the approved project's Web app settings, enable Google sign-in, and add the exact staging hostname to Firebase Auth. Set `VITE_FIREBASE_DATABASE_ID` only for an intended named database. Confirm the correct database and admin UID before applying rules; the `firebase.json` template targets the default database unless edited to specify another one. Register the approved verified user's UID in `admins/{uid}` from the Firebase console, not from browser code. GitHub ownership does not create a Firebase admin. Do not copy the old AI Studio project settings or point a preview at production customer data.

## Before accepting real orders

1. Confirm the organization-owned Firebase project/database, first admin Google identity and production hostname. Verify rules and customer isolation with the Firebase Emulator Suite before deploying. The rule lint and HTTP tests are not a substitute. The old review notes in `docs/` describe the starting design, not current policy.
2. Add a trusted order API with persistent storage. Use the same catalog, coupons and shipping settings as the admin UI; calculate totals on the server, reserve stock transactionally, support safe retries, and connect confirmed orders to fulfillment. Use authenticated tracking or a private guest tracking token instead of access by order number alone.
3. Launch with cash on delivery only after the order and shipping flow is verified. If card/Fawry is required, confirm the merchant account and methods first, then implement hosted payment, signed webhooks, reconciliation and refund handling in staging. No payment variables switch on processing in this branch.
4. Connect a real support inbox and newsletter provider before restoring the forms. Set retention, consent/unsubscribe, and abuse controls before accepting customer data. Confirm published prices, shipping, returns and contact details before launch. Remove the preview `noindex` only as part of the production cutover.

## Orders (cash on delivery)

Checkout posts to Pages Functions under `functions/`, which price the cart from the same catalog the storefront uses, reserve stock in Firestore atomically and store the order. Customers pay the courier; no payment gateway is involved. Order status is visible with the order number plus the email or phone used at checkout, and the studio manages fulfilment from the admin screen.

Configuration, endpoints and the Firestore layout are documented in [docs/order-backend.md](docs/order-backend.md). Required environment variables: `FIREBASE_SERVICE_ACCOUNT`, optionally `FIREBASE_PROJECT_ID` and `ADMIN_EMAILS`.
