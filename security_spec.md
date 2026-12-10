# Security Specification — Uchaai Himalayan Village Homestays

## 1. Data Invariants
1. **No Self-Elevated Admin**: No user can create or modify `/admins/{uid}` or set `role: 'admin'` or `verificationStatus: 'approved'` on `/users` or `/hosts` unless already verified as an Admin.
2. **PII Isolation**: Private contact fields (`email`, `phone`, `emergencyContact`, `address`) live exclusively in `/users/{userId}/private/{docId}` and are readable only by `isOwner(userId)` or `isAdmin()`.
3. **Host Ownership Integrity**: A user cannot create, update, or delete a `homestay`, `room`, or `experience` with someone else's `hostId`. `rooms` must reference an existing `homestays/{homestayId}` owned by the same `hostId`.
4. **Verified Booking Creation**: A `booking` must reference an existing `homestays/{homestayId}`, must set `travellerId == request.auth.uid`, must start in `status == 'pending'` with `reviewed == false`, and cannot be created with `status == 'confirmed'` or `status == 'completed'`.
5. **Booking State Machine & Terminal Locking**:
   - Hosts can transition `pending -> confirmed | rejected`, or `confirmed -> completed | cancelled` (and propose alternative dates).
   - Travellers can transition `pending | confirmed -> cancelled`.
   - Once `status` is `rejected`, `cancelled`, or `completed`, non-admins cannot reopen or alter the booking status (except `reviewed: false -> true` atomically when submitting a verified review).
6. **Master Gate Messaging**: Messages in `/conversations/{conversationId}/messages/{messageId}` require `get(/databases/$(database)/documents/conversations/$(conversationId))` to verify `request.auth.uid` is either `travellerId` or `hostId`.
7. **Eligible Reviews Only**: A `review` can only be created if the referenced `bookings/{bookingId}` exists, belongs to `travellerId == request.auth.uid`, and has `status == 'completed'`.
8. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`.
9. **Query Enforcer**: Every `allow list` rule evaluates `resource.data` against `request.auth.uid`, `isAdmin()`, or public publication status (`status == 'published'`).

## 2. The "Dirty Dozen" Payloads (Attack Vectors Blocked by Rules)
1. **Admin Privilege Escalation**: `setDoc('/users/attacker', { uid: 'attacker', role: 'admin', ... })` -> `PERMISSION_DENIED` (role enum allows only `'traveller' | 'host'`).
2. **Self-Verifying Host Profile**: `setDoc('/hosts/attacker', { uid: 'attacker', verificationStatus: 'approved', ... })` -> `PERMISSION_DENIED` (`verificationStatus` must be `'pending'` on create).
3. **Ghost Field Shadow Update**: `updateDoc('/homestays/hs1', { pricePerNight: 2000, adminApproved: true, updatedAt: serverTimestamp() })` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)` + `keys().hasOnly(...)` rejects unknown keys).
4. **Email Spoofing Without Verification**: Auth token has `email: 'pankajn211@gmail.com'` and `email_verified: false` attempting admin read/write -> `PERMISSION_DENIED` (`isVerified()` enforces `email_verified == true`).
5. **Cross-User PII Read**: Non-owner `getDoc('/users/victim/private/info')` -> `PERMISSION_DENIED`.
6. **Booking Status Shortcutting**: Traveller creates booking with `status: 'confirmed'` -> `PERMISSION_DENIED`.
7. **Terminal Booking Mutation**: Host or traveller tries to reopen a `'completed'` or `'cancelled'` booking back to `'confirmed'` -> `PERMISSION_DENIED`.
8. **Orphaned Room Injection**: Host creates `/rooms/r1` pointing to non-existent or another host's `homestayId` -> `PERMISSION_DENIED`.
9. **Unauthorized Message Snooping**: Third-party user reads or lists `/conversations/c1/messages` where they are neither `travellerId` nor `hostId` -> `PERMISSION_DENIED`.
10. **Fake Review Without Completed Stay**: User creates `/reviews/rev1` referencing a `'pending'` or non-existent booking -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Document creation with a 300-character or special-character document ID (e.g. `id$poison`) -> `PERMISSION_DENIED` (`isValidId()` rejects).
12. **Blanket Collection Scraping**: Unauthenticated or non-participant `getDocs('/bookings')` or `getDocs('/reports')` -> `PERMISSION_DENIED` (`allow list` requires `resource.data` ownership or `isAdmin()`).
