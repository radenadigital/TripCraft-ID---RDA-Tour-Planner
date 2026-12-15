# Security Specification — TripCraft ID Archive & History

## 1. Data Invariants
1. Every document in `/trips/{tripId}` MUST belong to a verified authenticated user (`request.auth.uid == resource.data.ownerId` and `request.auth.token.email_verified == true` for writes).
2. Every document ID (`tripId`, `snapshotId`) MUST match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters long.
3. All `TripSummary` strings and numbers MUST stay strictly within defined bounds (`tripTitle <= 160`, `tripDestination <= 160`, `tripDays` 1..60, `payingPax` 2..10000, `finalGrandTotal >= 0`, etc.).
4. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` MUST equal `request.time`.
5. `/trips/{tripId}/snapshots/{snapshotId}` is ONLY valid when `snapshotId == 'current'`, its `ownerId` matches the parent `/trips/{tripId}` document (checked via `getAfter` on create and `get` on read/update/delete), and its nested arrays (`items.* <= 50`, `routes <= 20`, `itineraryDays <= 30`, `roster <= 100`) are strictly bounded and type-checked.
6. Unauthenticated users and non-owners receive `PERMISSION_DENIED` on all reads, lists, writes, and deletes.
7. List queries on `/trips` MUST be constrained by `resource.data.ownerId == request.auth.uid`; list queries on `/trips/{tripId}/snapshots` and `/businessProfiles` are disabled (`allow list: if false`).
8. `/businessProfiles/{userId}` contains PII (`email`, `phone`, `address`, bank details) and is strictly isolated to the verified user whose `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`. Base64 logo blobs are never stored in Firestore.

## 2. The "Dirty Dozen" Payloads (Adversarial Cases)
1. **Unauthenticated Create**: Creating `/trips/trip_1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: Creating `/trips/trip_1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: User A creates `/trips/trip_1` with `ownerId: "user_B"` -> `PERMISSION_DENIED`.
4. **Ghost / Shadow Field Injection**: User A creates `/trips/trip_1` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
5. **ID Poisoning**: User A creates `/trips/trip..$bad!!id` -> `PERMISSION_DENIED`.
6. **Timestamp Spoofing**: User A creates `/trips/trip_1` with client-forged `createdAt` (`Timestamp.fromMillis(0)`) instead of `request.time` -> `PERMISSION_DENIED`.
7. **Owner Mutation on Update**: User A updates `/trips/trip_1` changing `ownerId` to `"user_B"` -> `PERMISSION_DENIED`.
8. **CreatedAt Mutation on Update**: User A updates `/trips/trip_1` changing `createdAt` -> `PERMISSION_DENIED`.
9. **Mixed-Action / Unlisted Key Update**: User A updates `/trips/trip_1` modifying both `isArchived` and `tripTitle` in a single action or injecting an unknown field -> `PERMISSION_DENIED`.
10. **Cross-Tenant Read / List**: User B calls `get` or un-scoped `list` on User A's `/trips` -> `PERMISSION_DENIED`.
11. **Orphaned Snapshot Write**: User A creates `/trips/orphan_id/snapshots/current` without creating `/trips/orphan_id` in the same batch -> `PERMISSION_DENIED`.
12. **Array / Payload Exhaustion**: User A creates `/trips/trip_1/snapshots/current` with `routes` exceeding 20 elements or invalid element type `[123]` -> `PERMISSION_DENIED`.
