/**
 * CHRONOVA v2 — Firebase Web App Configuration (Spark Plan / Free Tier)
 *
 * Replace the placeholder values below with your actual Firebase Web App config
 * from Firebase Console -> Project Settings -> General -> Your Apps -> Web App.
 *
 * IMPORTANT:
 * - Firebase Web App config values are public client identifiers (not secret server keys).
 * - Actual database security is strictly enforced by Firestore Security Rules (`firestore.rules`).
 * - Never add Admin SDK private keys, service account JSONs, or GitHub tokens here.
 */

export const FIREBASE_SDK_VERSION = '11.6.1';

/**
 * Email verification policy:
 * - true  (Recommended): Newly registered users must verify their email before accessing the dashboard.
 * - false: Users can enter the dashboard immediately while seeing a non-blocking verification banner.
 */
export const REQUIRE_EMAIL_VERIFICATION = true;

export const FIREBASE_CONFIG = Object.freeze({
  apiKey: 'AIzaSyDDvgBaCgRkinqCPlDCdcWZ_sNlDc4LseQ',
  authDomain: 'chronova-app-fdaaa.firebaseapp.com',
  projectId: 'chronova-app-fdaaa',
  messagingSenderId: '478699040183',
  appId: '1:478699040183:web:41d2a04faab3e403c10c32',
});

const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'messagingSenderId', 'appId'];

export function isFirebaseConfigured(config = FIREBASE_CONFIG) {
  if (!config || typeof config !== 'object') return false;
  return REQUIRED_KEYS.every((key) => {
    const val = config[key];
    return (
      typeof val === 'string' &&
      val.trim().length > 0 &&
      !val.includes('YOUR_') &&
      !val.includes('REPLACE_')
    );
  });
}
