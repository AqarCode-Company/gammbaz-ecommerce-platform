/**
 * Security Rule Verification Matrix for GAMMBAZ Firestore Rules
 * Validates Dirty Dozen attack payloads against the hardened ruleset invariants.
 */

export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated Order Create', path: '/orders/order-1', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified Email Admin Spoof', path: '/products/test-1', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Self-Assigned Admin Role', path: '/users/u1', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow Field Injection on Profile', path: '/users/u1', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-User Order Read', path: '/orders/order-a', op: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'Payment Status Bypass on Order Create', path: '/orders/order-2', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Terminal Order Mutation', path: '/orders/order-delivered', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Orphaned Order Item Create', path: '/orders/missing/items/i1', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning on Product', path: '/products/bad$id', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Non-Admin Coupon List Enumeration', path: '/coupons', op: 'list', expected: 'PERMISSION_DENIED' },
  { name: 'Non-Admin Product Price Tampering', path: '/products/cassis-fig', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Immutable Field Tampering on Order', path: '/orders/order-1', op: 'update', expected: 'PERMISSION_DENIED' },
];
