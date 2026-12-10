# APEX FIT Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every user document (`/users/{userId}`) and all subcollection records (`plans`, `dailyLogs`, `activity`, `customWorkouts`, `workoutSessions`, `customFoods`, `coachMessages`) belong exclusively to the authenticated user whose `request.auth.uid === userId` and `request.auth.token.email_verified == true`.
2. **PII Isolation**: User documents contain private health metrics and email. List queries on `/users` are strictly denied (`allow list: if false`). Single-document reads are restricted strictly to `isOwner(userId)`.
3. **Master Gate**: Subcollection documents cannot be created unless the parent `/users/{userId}` document exists and belongs to the caller.
4. **Immutable Identity & Timestamps**: `uid`, `ownerId`, `createdAt`, and `generatedAt` cannot be modified after creation. All `createdAt`, `updatedAt`, `completedAt`, and feedback `timestamp` fields must equal `request.time`.
5. **Account Self-Deletion**: Verified owners may delete their own `/users/{userId}` document and their own subcollection records when exercising "Delete my account and data".
6. **Beta Feedback Privacy**: Signed-in verified users may only `create` entries in `/beta_feedback/{feedbackId}` where `userId == request.auth.uid`; reading, listing, updating, or deleting `/beta_feedback` is strictly denied (`allow read, update, delete: if false`).
7. **Bounded Arrays & Strings**: All strings and arrays enforce explicit `.size()` bounds to prevent resource exhaustion.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read on `/users/userA`.
2. Cross-user read on `/users/userB/dailyLogs/2026-12-08` or `/users/userB/activity/2026-12-08` by `userA`.
3. Cross-user `list` query on `/users` collection.
4. Unverified email write (`email_verified: false`) on `/users/userA`.
5. Shadow field injection (`{ isAdmin: true }` or `{ role: "admin" }`) on `/users/userA` create.
6. Identity spoofing (`ownerId: "userB"`) inside `/users/userA/plans/current` or `userId: "userB"` inside `/beta_feedback/fb1`.
7. Oversized document ID (`1500` chars) on `/users/userA/dailyLogs/{longId}`.
8. Client-forged `createdAt` or `timestamp` not matching `request.time`.
9. Mutating `uid` or `createdAt` during an update on `/users/userA`.
10. Unbounded array injection (`meals` with 200 items) on `/users/userA/dailyLogs/2026-12-08`.
11. Reading or listing `/beta_feedback` by any user (`userA` or `userB`).
12. Type poisoning on `/users/userA/workoutSessions/{id}` (`durationMinutes: "fast"`) or `/users/userA/activity/{date}` (`steps: "lots"`).
