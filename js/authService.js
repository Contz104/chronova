/**
 * CHRONOVA v2 — Firebase Email/Password Authentication Service
 * Strictly Email + Password only (no Google login, no display name, no profile picture).
 * Never stores passwords in Firestore or LocalStorage.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  const trimmed = String(email || '').trim();
  if (!trimmed) return 'Please enter your email address.';
  if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(password, isRegistration = false) {
  const raw = String(password || '');
  if (!raw) return 'Please enter your password.';
  if (isRegistration && raw.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (raw.length > 128) {
    return 'Password cannot exceed 128 characters.';
  }
  return null;
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) return 'Please confirm your password.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return null;
}

export function mapAuthError(error) {
  const code = error && typeof error.code === 'string' ? error.code : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'That email address format is not valid.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console yet.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in to perform this action.';
    default:
      return (error && error.message) || 'Authentication failed. Please try again.';
  }
}

export class AuthService {
  constructor({ auth, authSdk }) {
    this.auth = auth;
    this.sdk = authSdk;
  }

  onAuthChange(callback) {
    return this.sdk.onAuthStateChanged(this.auth, callback);
  }

  getCurrentUser() {
    return this.auth ? this.auth.currentUser : null;
  }

  async register(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    try {
      const credential = await this.sdk.createUserWithEmailAndPassword(
        this.auth,
        cleanEmail,
        password,
      );

      let verificationSent = false;
      try {
        await this.sdk.sendEmailVerification(credential.user);
        verificationSent = true;
      } catch {
        // Account created even if verification email throttled
      }

      return { ok: true, user: credential.user, verificationSent };
    } catch (error) {
      return { ok: false, error: mapAuthError(error), code: error?.code || '' };
    }
  }

  async login(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    try {
      const credential = await this.sdk.signInWithEmailAndPassword(
        this.auth,
        cleanEmail,
        password,
      );
      return { ok: true, user: credential.user };
    } catch (error) {
      return { ok: false, error: mapAuthError(error), code: error?.code || '' };
    }
  }

  async logout() {
    try {
      await this.sdk.signOut(this.auth);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapAuthError(error) };
    }
  }

  async sendPasswordReset(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    try {
      await this.sdk.sendPasswordResetEmail(this.auth, cleanEmail);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapAuthError(error), code: error?.code || '' };
    }
  }

  async resendVerificationEmail() {
    const user = this.getCurrentUser();
    if (!user) {
      return { ok: false, error: 'You must be signed in to verify your email.' };
    }
    try {
      await this.sdk.sendEmailVerification(user);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapAuthError(error) };
    }
  }

  async reloadCurrentUser() {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, user: null, error: 'No active user session.' };
    try {
      await this.sdk.reload(user);
      return { ok: true, user: this.auth.currentUser };
    } catch (error) {
      return { ok: false, user, error: mapAuthError(error) };
    }
  }
}
