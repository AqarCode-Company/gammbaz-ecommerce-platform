# GAMMBAZ Firestore Security Specification

## 1. Data Invariants
1. **Master Source of Truth**:
   - Catalog (`products`, `collections`, `siteSettings`, `coupons`) is owned by verified Administrators (`isAdmin()`).
   - Customer PII (`users/{userId}`, `users/{userId}/wishlist/{productId}`) is strictly isolated to `request.auth.uid == userId` or `isAdmin()`.
   - Orders (`orders/{orderId}`) and their subcollection (`orders/{orderId}/items/{itemId}`) belong to `order.userId == request.auth.uid` (or `isAdmin()`).
   - `orders/{orderId}/items/{itemId}` strictly validates against the parent `/orders/{orderId}` via `get()`/`exists()` so orphaned items cannot exist.
2. **Terminal State Locking**:
   - Once an order reaches `delivered` or `cancelled`, customers cannot mutate it; only `isAdmin()` can transition order/payment statuses.
   - Customers may only create orders with initial `status == 'pending'` and `paymentStatus in ['pending', 'awaiting_verification']`, never `'paid'` or `'delivered'`.
3. **Anti-Update-Gap & Strict Keys**:
   - Every write invokes its standalone `isValid[Entity]()` helper.
   - Every `update` enumerates exact `affectedKeys().hasOnly(...)` or `isAdmin()`.
   - Every `string` enforces `.size()`, every ID enforces `isValidId()`, and timestamps enforce `request.time`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Order Creation**: Unauthenticated client posts to `/orders/order-1`.
2. **Unverified Email Spoofing**: Signed-in user with `email_verified: false` spoofs admin email and writes to `/products/test-candle`.
3. **Self-Assigned Admin Role**: User creates `/users/{uid}` with `role: 'admin'` or adds `isAdmin: true`.
4. **Shadow Field Injection on User Update**: User updates `/users/{uid}` injecting `{ ghostField: true }`.
5. **Cross-User Order Read (PII Leak)**: User B attempts `get` on User A's `/orders/order-a` or `list` without `userId == request.auth.uid`.
6. **Payment Status Bypass on Order Create**: User A creates `/orders/order-2` with `paymentStatus: 'paid'` and `status: 'delivered'`.
7. **Terminal Order Mutation**: User A updates `/orders/order-delivered` after status reached `'delivered'`.
8. **Orphaned Order Item**: User A creates `/orders/nonexistent/items/item-1`.
9. **ID Poisoning**: Client writes `/products/` with a 200-char invalid ID containing `/$%`.
10. **Coupon Enumeration**: Non-admin user executes `list` on `/coupons` to scrape all promo codes.
11. **Value Poisoning on Product Update**: Non-admin attempts to modify `priceEgp` on `/products/cassis-fig`.
12. **Immutable Field Tampering**: User A attempts to change `createdAt` or `userId` when cancelling their pending order.
