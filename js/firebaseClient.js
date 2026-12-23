/**
 * CHRONOVA v2 — Firebase Client Initialization (Spark Plan / Free Tier)
 * Loads the official Firebase modular JavaScript SDK from Google's gstatic ESM CDN
 * so CHRONOVA stays 100% static and GitHub Pages compatible with zero build tools.
 */

import {
  FIREBASE_CONFIG,
  FIREBASE_SDK_VERSION,
  isFirebaseConfigured,
} from './firebaseConfig.js?v=3.0';

const CDN_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;

let cachedContext = null;
let initPromise = null;

export function getFirebaseCdnUrls() {
  return Object.freeze({
    app: `${CDN_BASE}/firebase-app.js`,
    auth: `${CDN_BASE}/firebase-auth.js`,
    firestore: `${CDN_BASE}/firebase-firestore.js`,
  });
}

/**
 * Lazily initializes Firebase App, Auth (with local browser persistence), and Firestore.
 * Returns { ready, app, auth, db, authSdk, firestoreSdk, error }.
 */
export async function initFirebase() {
  if (cachedContext) return cachedContext;
  if (initPromise) return initPromise;

  if (!isFirebaseConfigured(FIREBASE_CONFIG)) {
    cachedContext = {
      ready: false,
      configured: false,
      app: null,
      auth: null,
      db: null,
      authSdk: null,
      firestoreSdk: null,
      error:
        'Firebase configuration placeholders detected. Follow FIREBASE_SETUP.md to add your Firebase Web App config to js/firebaseConfig.js.',
    };
    return cachedContext;
  }

  initPromise = (async () => {
    try {
      const urls = getFirebaseCdnUrls();
      const [appSdk, authSdk, firestoreSdk] = await Promise.all([
        import(urls.app),
        import(urls.auth),
        import(urls.firestore),
      ]);

      const existingApps = appSdk.getApps();
      const app =
        existingApps.length > 0
          ? existingApps[0]
          : appSdk.initializeApp(FIREBASE_CONFIG);

      const auth = authSdk.getAuth(app);
      try {
        await authSdk.setPersistence(auth, authSdk.browserLocalPersistence);
      } catch {
        // Fallback to default SDK persistence if browser blocks IndexedDB/localStorage persistence
      }

      const db = firestoreSdk.getFirestore(app);

      cachedContext = {
        ready: true,
        configured: true,
        app,
        auth,
        db,
        authSdk,
        firestoreSdk,
        error: null,
      };
      return cachedContext;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to initialize Firebase SDK. Please check your internet connection.';
      return {
        ready: false,
        configured: true,
        app: null,
        auth: null,
        db: null,
        authSdk: null,
        firestoreSdk: null,
        error: message,
      };
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}
