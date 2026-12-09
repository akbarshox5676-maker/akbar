# Firestore Security Specification

## 1. Data Invariants
- Every user profile document at `/users/{userId}` must belong strictly to the authenticated user (`uid == request.auth.uid == userId`).
- Sensitive PII (`email`) is isolated in `/users/{userId}/private/{docId}` and is readable/writable solely by the owning user.
- Timestamps (`createdAt`, `updatedAt`) must match `request.time`, and `createdAt` + `uid` + `provider` remain immutable after creation.
- List queries across `/users` are disallowed (`allow list: if false`) so user directories cannot be scraped.

## 2. Adversarial Payloads (Dirty Dozen)
1. Unauthenticated read on `/users/uid1`.
2. Unauthenticated write on `/users/uid1`.
3. Cross-user read on `/users/uid2/private/info` as `uid1`.
4. Identity spoofing create on `/users/uid1` with `uid: "uid2"`.
5. Unverified email write (`email_verified: false`).
6. Shadow field injection (`isAdmin: true`) on profile create.
7. Oversized `displayName` (> 60 chars) resource poisoning.
8. Invalid rating outside `[100, 3500]` or non-integer rating.
9. Updating immutable `createdAt` or `uid` field.
10. Client-forged timestamp (`createdAt != request.time`).
11. Oversized document ID (`> 128` chars) or invalid characters in `userId`.
12. Collection-wide `list` query on `/users`.
