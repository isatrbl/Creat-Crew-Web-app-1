# Creat Crew Security Specification

## 1. Data Invariants
1. **PII Isolation**: User email addresses are stored exclusively in `/usersPrivate/{userId}` and are readable/writable only by the owning user (`request.auth.uid == userId`) or verified admins. Public artist profiles in `/profiles/{userId}` contain zero PII.
2. **Immutable Crew ID & Author Identity**: A user's auto-generated `crewId` (`^CC-[A-Z0-9]{6}$`) and `uid` cannot be modified once created. Every artwork and meetup must carry `authorId == request.auth.uid` on creation and cannot be reassigned.
3. **Referential & Atomic Integrity**: Artworks require an existing `/profiles/{request.auth.uid}` document on creation and must initialize `likesCount == 0`. Likes in `/artworks/{artworkId}/likes/{userId}` must atomically synchronize `likesCount` (+1 / -1) in the same batch using `existsAfter` / `getAfter`.
4. **Admin-Only Meetups**: Only verified administrators (`email_verified == true` and bootstrapped admin email or `/admins/{uid}` document) may create, update, or delete `/meetups/{meetupId}`.
5. **Server Timestamps & Strict Keys**: Every `createdAt` on create and `updatedAt` on update must equal `request.time`. All documents enforce `hasAll` and `hasOnly` key allowlists.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **PII Leak Read**: Non-owner user reads `/usersPrivate/{otherUserId}`.
2. **Shadow Admin Escalation**: Regular user creates `/admins/{selfUid}` or adds `role: 'admin'` to `/profiles/{selfUid}`.
3. **Spoofed Unverified Admin**: User with `email_verified: false` and matching admin email attempts to create `/meetups/{id}`.
4. **Identity Spoofing on Artwork**: User A creates `/artworks/{id}` with `authorId: userB_uid`.
5. **Orphaned Artwork Write**: User without a `/profiles/{uid}` document attempts to create `/artworks/{id}`.
6. **Inflated Initial Likes**: User creates `/artworks/{id}` with `likesCount: 999`.
7. **Desynced Like Without Batch**: User increments `artworks/{id}.likesCount` without creating `/artworks/{id}/likes/{uid}` atomically.
8. **Double Like Manipulation**: User attempts to increment `likesCount` when `/artworks/{id}/likes/{uid}` already exists.
9. **Crew ID Tampering**: User updates `/profiles/{uid}` trying to change `crewId` or `createdAt`.
10. **Non-Admin Meetup Creation**: Regular verified user attempts to post a meetup in `/meetups/{id}`.
11. **Oversized ID / Resource Poisoning**: Client writes `/artworks/aaa...200chars` or injects a 50KB `title` string.
12. **Blanket Query Scraping**: Client executes an unfiltered query against `/usersPrivate` or `/likes` for another user's records.
