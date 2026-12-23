# CHRONOVA v2 — Firebase Setup Guide (Spark Free Plan)

**Developer:** CONTZ104  
**Studio:** Starless Studio  
**Repository:** https://github.com/Contz104/chronova

This beginner-friendly guide walks you through connecting **CHRONOVA v2** to **Firebase Authentication** and **Cloud Firestore** on the **100% Free Spark Plan** — no credit card or billing account required.

---

## Why Cloud Functions and Firestore TTL Are Excluded

CHRONOVA is designed to stay strictly within the **Firebase Spark Plan (Free)**:

- **Cloud Functions** require upgrading to the **Blaze (pay-as-you-go)** billing plan.
- **Firestore TTL (Time-to-Live)** automated server policies are unnecessary here and avoided so you never need paid background jobs.
- **Firebase Storage** is excluded (event cover images use lightweight optional URLs).

Instead, CHRONOVA runs a **free, lightweight client-side automatic cleanup system** that detects expired countdowns locally and deletes their Firestore documents using the signed-in user's own permissions, with offline retry recovery.

---

## Step 1 — Create a Firebase Project (Spark Free Plan)

1. Go to the Firebase Console: https://console.firebase.google.com/
2. Sign in with your Google account.
3. Click **Create a project** (or **Add project**).
4. Enter a project name, for example: `chronova-app`.
5. On the Google Analytics screen, you may toggle **Enable Google Analytics** **OFF** (not needed and keeps setup faster).
6. Click **Create project** and wait until it finishes, then click **Continue**.

---

## Step 2 — Verify You Are on the Spark Plan (Free)

1. In the bottom-left sidebar of Firebase Console, confirm the plan badge reads **Spark** (Free).
2. **Do NOT click Upgrade** and **do NOT attach a billing account**.

---

## Step 3 — Register a Firebase Web App

1. On the Project Overview page, click the **Web icon (`</>`)** to add a web app.
2. Enter an App nickname: `CHRONOVA Web`.
3. Leave **"Also set up Firebase Hosting"** **UNCHECKED** (CHRONOVA deploys for free on **GitHub Pages**).
4. Click **Register app**.
5. Firebase will display a `firebaseConfig` object similar to this:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
```

6. Keep this tab open or copy those 5 values for Step 8.
7. Click **Continue to console**.

---

## Step 4 — Enable Email/Password Authentication

1. In the left sidebar, click **Build → Authentication**.
2. Click **Get started**.
3. Open the **Sign-in method** tab.
4. Click **Email/Password**.
5. Toggle **Email/Password** to **Enabled** (leave *Email link (passwordless sign-in)* disabled).
6. Click **Save**.
7. Do **not** enable Google Login or other providers — CHRONOVA uses clean Email + Password accounts only.

### Authorize Your GitHub Pages Domain

1. Still inside **Authentication**, open the **Settings** tab → **Authorized domains**.
2. Confirm `localhost` is already listed.
3. Click **Add domain** and enter:
   ```text
   contz104.github.io
   ```
4. Click **Add**.

---

## Step 5 — Email Verification Setup

CHRONOVA automatically calls `sendEmailVerification(user)` when a new user registers.

1. In **Authentication → Templates → Email address verification**, you can optionally customize the sender name to `CHRONOVA — Starless Studio`.
2. Users will receive a verification link in their inbox (check Spam/Junk folder if it does not appear within 1 minute).
3. In `js/firebaseConfig.js`, `REQUIRE_EMAIL_VERIFICATION` defaults to `true`, which requires users to verify their email before accessing the protected dashboard.

---

## Step 6 — Create Cloud Firestore Database

1. In the left sidebar, click **Build → Firestore Database**.
2. Click **Create database**.
3. Choose the **Standard edition** (free Spark tier) and select the database region closest to your users (for Malaysia / Singapore, choose **`asia-southeast1` (Singapore)**).
4. Choose **Start in production mode** (never leave unrestricted test-mode rules active).
5. Click **Create**.

---

## Step 7 — Configure Firestore Security Rules

1. Inside **Firestore Database**, click the **Rules** tab.
2. Open the file `firestore.rules` (or `FIRESTORE_RULES.md`) in this repository and copy the complete ruleset.
3. Paste it into the Firebase Console Rules editor, replacing the default rules.
4. Click **Publish**.

---

## Step 8 — Add Your Firebase Configuration to CHRONOVA

1. Open `js/firebaseConfig.js` in this repository.
2. Replace the placeholder strings in `FIREBASE_CONFIG` with the 5 values from Step 3:

```js
export const FIREBASE_CONFIG = Object.freeze({
  apiKey: 'YOUR_ACTUAL_API_KEY',
  authDomain: 'your-project.firebaseapp.com',
  projectId: 'your-project',
  messagingSenderId: '1234567890',
  appId: '1:1234567890:web:abcdef123456',
});
```

3. Save the file, commit, and push to `main`:
   ```bash
   git add js/firebaseConfig.js
   git commit -m "chore: add Firebase Web App configuration"
   git push origin main
   ```
4. GitHub Actions will automatically redeploy `https://contz104.github.io/chronova/` in ~15 seconds.

> **Security Note:** The Web App `firebaseConfig` values identify your Firebase project to the browser and are intentionally public in client-side web apps. Real data protection is enforced by Firebase Authentication and your strict `firestore.rules`. Never commit Firebase Admin SDK private keys or service account JSON files.

---

## Step 9 — Test Registration & Login

1. Open https://contz104.github.io/chronova/ (or run locally via `npx serve .`).
2. Click **Register**, enter your email and password (minimum 6 characters), and confirm your password.
3. Check your email inbox and click the Firebase verification link.
4. Return to CHRONOVA and click **I've Verified — Continue** (or sign in again).
5. Verify your protected dashboard loads showing your email address and **Cloud Synced** indicator.

---

## Step 10 — Test Cross-Device Sync (Laptop ↔ Mobile)

1. **On your laptop:** Create a countdown (e.g., *My Birthday*). Confirm it appears immediately and shows **Cloud Synced**.
2. **On your mobile phone:** Open https://contz104.github.io/chronova/ and log in with the **same email and password**.
3. *My Birthday* appears automatically within ~1 second!
4. Edit or delete the countdown on mobile and watch it update live on your laptop without refreshing the page.

---

## Step 11 — Monitor Your Free Spark Quota

1. In Firebase Console, open **Firestore Database → Usage**.
2. Track your daily usage against the Spark Plan free limits:
   - **Document Reads:** 50,000 / day
   - **Document Writes:** 20,000 / day
   - **Document Deletes:** 20,000 / day
   - **Stored Data:** 1 GiB total
3. See `DATABASE_USAGE.md` for details on how CHRONOVA keeps daily reads and writes near zero.
