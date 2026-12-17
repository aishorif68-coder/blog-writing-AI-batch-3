# WriteGenius AI Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A `UserAccount` document at `/users/{userId}` can only be created for `request.auth.uid == userId`, must start on `planId == 'free'`, `credits == 50`, `totalGenerations == 0`, `status == 'active'`, and `role == 'user'` (unless created by a verified admin).
2. A non-admin user can never increase their own `credits`, escalate their `role`, change `planId`, or modify `status`. Only credit deductions (`incoming().credits <= existing().credits && incoming().credits >= 0`) and profile/favorite updates are permitted for owners.
3. Users can only read, list, update, or delete their own `documents`, `generationHistory`, `creditTransactions`, `subscriptionRequests`, `chatSessions`, and `chatSessions/{sessionId}/messages`.
4. `chatSessions/{sessionId}/messages/{messageId}` enforces the Master Gate by verifying ownership on the parent `/chatSessions/{sessionId}` document via `get()`.
5. `subscriptionPlans`, `toolConfigs`, and `siteContent` are publicly readable for pricing/tool/landing display, and strictly writable only by verified admins (`isAdmin()`).
6. `contactMessages` allows validated public inquiry submissions (`status == 'new'`) and restricts all read/list/update/delete operations strictly to verified admins (`isAdmin()`).
7. All document IDs match `^[a-zA-Z0-9_\-]+$` with length <= 128, all strings enforce explicit `.size()` bounds, and all `createdAt`/`updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Payloads
1. **Self-Granted Credits on Signup**: Creating `/users/u1` with `{ credits: 99999, planId: 'business', role: 'admin' }` -> `PERMISSION_DENIED`.
2. **Self-Escalating Role on Update**: Updating `/users/u1` with `{ role: 'admin' }` -> `PERMISSION_DENIED`.
3. **Self-Incrementing Credits on Update**: Updating `/users/u1` from `credits: 40` to `credits: 500` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated `u2` reading `/users/u1` -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field Injection**: Creating `/documents/d1` with extra unexpected key `{ isApproved: true }` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating `/documents/${'x'.repeat(300)}` -> `PERMISSION_DENIED`.
7. **Timestamp Spoofing**: Creating `/documents/d1` with backdated client `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Cross-User Document Hijack**: Authenticated `u2` creating `/documents/d2` with `userId: 'u1'` -> `PERMISSION_DENIED`.
9. **Unauthorized Credit Grant Transaction**: Authenticated `u1` creating `/creditTransactions/tx1` with `{ type: 'grant', amount: 1000 }` -> `PERMISSION_DENIED`.
10. **Non-Admin Pricing Tampering**: Authenticated `u1` updating `/subscriptionPlans/pro` with `{ monthlyPrice: 0 }` -> `PERMISSION_DENIED`.
11. **Non-Admin Contact PII Scraping**: Authenticated `u1` listing `/contactMessages` -> `PERMISSION_DENIED`.
12. **Chat Subcollection Ownership Bypass**: Authenticated `u2` creating `/chatSessions/s1/messages/m1` where `/chatSessions/s1` belongs to `u1` -> `PERMISSION_DENIED`.
