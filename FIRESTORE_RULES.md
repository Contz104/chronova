# CHRONOVA v2 — Firestore Security Rules Guide

**Developer:** CONTZ104  
**Studio:** Starless Studio  
**Collection Path:** `users/{uid}/countdowns/{countdownId}`

Never deploy CHRONOVA with Firebase's default test-mode rules (`allow read, write: if true`). Use the strict production rules defined in [`firestore.rules`](./firestore.rules).

---

## Complete Security Rules

Copy and paste the following rules into **Firebase Console → Firestore Database → Rules**, then click **Publish**:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function isOwner(userId) {
      return request.auth != null && request.auth.uid == userId;
    }

    function isValidImageUrl(url) {
      return url == null ||
        (url is string &&
          url.size() <= 500 &&
          url.matches('^https?://.+'));
    }

    function isValidCountdownData(data) {
      return data.keys().hasAll([
          'title',
          'description',
          'targetDateTime',
          'category',
          'imageUrl',
          'createdAt',
          'status'
        ]) &&
        data.keys().hasOnly([
          'title',
          'description',
          'targetDateTime',
          'category',
          'imageUrl',
          'createdAt',
          'status'
        ]) &&
        data.title is string &&
        data.title.size() >= 2 &&
        data.title.size() <= 80 &&
        data.description is string &&
        data.description.size() >= 1 &&
        data.description.size() <= 400 &&
        data.targetDateTime is timestamp &&
        data.category is string &&
        data.category.size() >= 1 &&
        data.category.size() <= 40 &&
        isValidImageUrl(data.imageUrl) &&
        data.createdAt is timestamp &&
        data.status in ['active', 'completed'];
    }

    match /users/{userId}/countdowns/{countdownId} {
      allow read: if isOwner(userId);

      allow create: if isOwner(userId) &&
        isValidCountdownData(request.resource.data);

      allow update: if isOwner(userId) &&
        isValidCountdownData(request.resource.data) &&
        request.resource.data.createdAt == resource.data.createdAt;

      allow delete: if isOwner(userId);
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## What These Rules Enforce

1. **Authentication Mandatory:** Unauthenticated requests (`request.auth == null`) are rejected on every read, create, update, and delete.
2. **Strict Per-User Isolation:** A signed-in user with UID `A` can **only** access `users/A/countdowns/*`. Any attempt to read, modify, or delete `users/B/countdowns/*` is blocked at the database layer.
3. **Exact Schema Whitelist (`hasAll` + `hasOnly`):** Only the 7 documented fields (`title`, `description`, `targetDateTime`, `category`, `imageUrl`, `createdAt`, `status`) are accepted. Arbitrary or unexpected fields are rejected.
4. **Type & Size Validation:**
   - `title`: `string` (2–80 characters)
   - `description`: `string` (1–400 characters)
   - `targetDateTime`: Firestore `timestamp`
   - `category`: `string` (1–40 characters)
   - `imageUrl`: `null` or valid `http://` / `https://` URL (max 500 characters)
   - `createdAt`: Firestore `timestamp` (immutable after creation)
   - `status`: strictly `'active'` or `'completed'`
5. **Default-Deny Catch-All:** Every other collection or document path outside `users/{userId}/countdowns/{countdownId}` is explicitly denied.

---

## Optional: Enforce Verified Email at the Rules Layer

If you also want Firestore itself to reject writes from unverified email accounts (in addition to CHRONOVA's client-side verification gate), update `isOwner(userId)` to:

```javascript
function isOwner(userId) {
  return request.auth != null &&
    request.auth.uid == userId &&
    request.auth.token.email_verified == true;
}
```
