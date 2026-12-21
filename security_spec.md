# BETAEVO Firestore Security Specification

## 1. Collections & Source of Truth
- `/users/{userId}` (`UserProfile`): Private authenticated user profile document containing PII (`email`, `fullName`, optional `photoURL`). Owned strictly by the matching Firebase Auth UID.

## 2. Data Invariants
1. No unauthenticated user may read or write any document.
2. Default-deny catch-all blocks all unlisted paths and operations.
3. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. Only verified users (`request.auth.token.email_verified == true`) may create or update their own `/users/{userId}` profile.
5. `uid` and `email` in the document must match the authenticated user's UID and verified token email and remain immutable on update.
6. `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update.
7. Shadow/extra keys (e.g., `role`, `isAdmin`, `isVerified`) are strictly rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
8. `allow list` on `/users` is explicitly denied (`false`) to prevent user enumeration and PII scraping.
9. All string fields enforce explicit minimum and maximum lengths matching `firebase-blueprint.json`.

## 3. Dirty Dozen Adversarial Payloads
1. **Unauthenticated read**: `GET /users/uid_alice` with `auth = null` -> DENIED.
2. **Cross-user PII read**: `GET /users/uid_alice` with `auth.uid = 'uid_bob'` -> DENIED.
3. **Collection enumeration (list)**: `LIST /users` with `auth.uid = 'uid_alice'` -> DENIED.
4. **Identity spoofing on create**: `CREATE /users/uid_bob` with `auth.uid = 'uid_alice'` -> DENIED.
5. **UID mismatch inside document**: `CREATE /users/uid_alice` with `{ uid: 'uid_bob', ... }` -> DENIED.
6. **Email spoofing / unverified account**: `CREATE /users/uid_alice` with `email_verified = false` or mismatched `email` -> DENIED.
7. **Shadow privilege field injection**: `CREATE /users/uid_alice` with extra `{ isAdmin: true, role: 'admin' }` -> DENIED.
8. **Shadow update field injection**: `UPDATE /users/uid_alice` with `{ fullName: 'Alice', isAdmin: true }` -> DENIED.
9. **Immutable field tampering**: `UPDATE /users/uid_alice` changing `createdAt`, `uid`, or `email` -> DENIED.
10. **Client-forged timestamp**: `CREATE /users/uid_alice` with `createdAt: '2020-01-01T00:00:00Z'` instead of server `request.time` -> DENIED.
11. **Oversized string poisoning**: `CREATE /users/uid_alice` with `fullName` length > 120 or `photoURL` length > 500 -> DENIED.
12. **Malicious photoURL protocol / ID poisoning**: `UPDATE /users/uid_alice` with `photoURL: 'javascript:alert(1)'` or document ID > 128 chars -> DENIED.
