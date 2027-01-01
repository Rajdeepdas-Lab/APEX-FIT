import { Capacitor } from '@capacitor/core';
import {
  getRedirectResult,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

/**
 * Firebase Authentication helpers for web, PWA, and Android APK / WebView.
 *
 * IMPORTANT FOR DEPLOYMENT:
 * Every production or preview hostname where Google Sign-In is opened —
 * including `aplex-fit.netlify.app` (and any custom domain or Capacitor/WebView
 * origin) — MUST be added under:
 *   Firebase Console -> Authentication -> Settings -> Authorized domains
 * Otherwise Firebase rejects sign-in with `auth/unauthorized-domain`.
 */

export const LOCAL_GUEST_UID = 'beta_guest_local';
const LOCAL_GUEST_FLAG_KEY = 'apexfit_local_beta_guest_v1';
const REDIRECT_PENDING_KEY = 'apexfit_google_redirect_pending_v1';

export interface AppSessionUser {
  uid: string;
  displayName: string;
  email: string;
  isAnonymous: boolean;
  isLocalBeta: boolean;
  firebaseUser: User | null;
}

export interface AuthUiError {
  code: string;
  title: string;
  message: string;
  hostname?: string;
  developerHint?: string;
  canRetryRedirect?: boolean;
}

export function extractFirebaseAuthCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const raw = String((error as { code?: unknown }).code || '').trim();
    if (raw) return raw;
  }
  const msg = error instanceof Error ? error.message : String(error || '');
  const match = msg.match(/\((auth\/[a-z0-9-]+)\)/i) || msg.match(/\b(auth\/[a-z0-9-]+)\b/i);
  return match ? match[1].toLowerCase() : 'auth/unknown';
}

export function getCurrentHostname(): string {
  if (typeof window === 'undefined') return 'this domain';
  return window.location?.hostname || window.location?.origin || 'this domain';
}

export function formatAuthError(error: unknown): AuthUiError {
  const code = extractFirebaseAuthCode(error);
  const hostname = getCurrentHostname();

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        title: 'Domain not authorized yet',
        message: `Google Sign-In is blocked on "${hostname}" (auth/unauthorized-domain). You can continue right now as a Guest / Beta Tester below.`,
        hostname,
        developerHint: `Add "${hostname}" (for example, aplex-fit.netlify.app) in Firebase Console -> Authentication -> Settings -> Authorized domains.`,
      };
    case 'auth/popup-blocked':
      return {
        code,
        title: 'Sign-in popup was blocked',
        message:
          'Your browser or webview blocked the Google popup window. Tap "Sign in via redirect" or continue as Guest / Beta Tester.',
        canRetryRedirect: true,
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        title: 'Sign-in was cancelled',
        message:
          'The Google sign-in window closed before finishing. Tap "Continue with Google" to try again, use redirect sign-in, or continue as Guest / Beta Tester.',
        canRetryRedirect: true,
      };
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return {
        code,
        title: 'Browser sign-in restricted',
        message:
          'This mobile webview or browser blocks popup cookies/storage. Try redirect sign-in or tap "Continue as Guest / Beta Tester" to start immediately.',
        canRetryRedirect: true,
      };
    case 'auth/network-request-failed':
      return {
        code,
        title: 'Network connection error',
        message:
          'Could not reach Google Sign-In. Check your internet connection and retry, or continue as Guest / Beta Tester.',
      };
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return {
        code,
        title: 'Sign-in provider not enabled',
        message:
          'This sign-in option is not enabled in Firebase Console yet. Use "Continue as Guest / Beta Tester" to test the app immediately.',
        developerHint:
          'Enable Google and/or Anonymous sign-in under Firebase Console -> Authentication -> Sign-in method.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        title: 'Account uses another method',
        message:
          'An account with this email already exists using a different sign-in provider.',
      };
    default: {
      const rawMsg =
        error instanceof Error && error.message
          ? error.message
          : 'Could not complete sign-in. Please try again.';
      const lower = rawMsg.toLowerCase();
      if (
        lower.includes('could not reach cloud firestore backend') ||
        lower.includes('client is offline') ||
        lower.includes('unavailable')
      ) {
        return {
          code: 'firestore/unavailable',
          title: 'Cloud sync temporarily offline',
          message:
            'Could not reach Cloud Firestore right now. Check your internet connection and retry, or continue in offline Guest mode below.',
        };
      }
      return {
        code,
        title: 'Sign-in could not complete',
        message: `${rawMsg} You can retry or tap "Continue as Guest / Beta Tester" below.`,
        canRetryRedirect: true,
      };
    }
  }
}

export function isMobileOrEmbeddedAuthEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (isStandalone) return true;

  const ua = (window.navigator?.userAgent || '').toLowerCase();
  const isAndroidWebView = /\bwv\b/.test(ua) || (/android/.test(ua) && /version\/[\d.]+/.test(ua));
  const isInAppBrowser = /(fban|fbav|instagram|line|whatsapp|snapchat|wv)/i.test(ua);
  return isAndroidWebView || isInAppBrowser;
}

export function setRedirectPending(pending: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (pending) {
        window.sessionStorage.setItem(REDIRECT_PENDING_KEY, '1');
      } else {
        window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function isRedirectPending(): boolean {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function activateLocalBetaGuest(): AppSessionUser {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOCAL_GUEST_FLAG_KEY, '1');
    }
  } catch {
    // Ignore storage errors
  }
  return {
    uid: LOCAL_GUEST_UID,
    displayName: 'Beta Tester',
    email: '',
    isAnonymous: true,
    isLocalBeta: true,
    firebaseUser: null,
  };
}

export function clearLocalBetaGuest(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(LOCAL_GUEST_FLAG_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function isLocalBetaGuestActive(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(LOCAL_GUEST_FLAG_KEY) === '1';
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function buildAppSessionUser(firebaseUser: User | null): AppSessionUser | null {
  if (firebaseUser) {
    return {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName || (firebaseUser.isAnonymous ? 'Beta Tester' : 'Athlete'),
      email: firebaseUser.email || '',
      isAnonymous: firebaseUser.isAnonymous,
      isLocalBeta: firebaseUser.isAnonymous,
      firebaseUser,
    };
  }
  if (isLocalBetaGuestActive()) {
    return {
      uid: LOCAL_GUEST_UID,
      displayName: 'Beta Tester',
      email: '',
      isAnonymous: true,
      isLocalBeta: true,
      firebaseUser: null,
    };
  }
  return null;
}

export async function resolvePendingGoogleRedirect(): Promise<{
  user: User | null;
  error: AuthUiError | null;
}> {
  try {
    const result = await getRedirectResult(auth);
    setRedirectPending(false);
    if (result?.user) {
      clearLocalBetaGuest();
    }
    return { user: result?.user ?? null, error: null };
  } catch (err) {
    setRedirectPending(false);
    return { user: null, error: formatAuthError(err) };
  }
}

export async function signInWithGoogleSmart(options?: {
  forceRedirect?: boolean;
}): Promise<{ redirected: boolean }> {
  const forceRedirect = Boolean(options?.forceRedirect);

  if (forceRedirect || isMobileOrEmbeddedAuthEnvironment()) {
    setRedirectPending(true);
    try {
      await signInWithRedirect(auth, googleProvider);
      return { redirected: true };
    } catch (err) {
      setRedirectPending(false);
      throw err;
    }
  }

  try {
    await signInWithPopup(auth, googleProvider);
    clearLocalBetaGuest();
    return { redirected: false };
  } catch (popupErr) {
    const code = extractFirebaseAuthCode(popupErr);
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      setRedirectPending(true);
      try {
        await signInWithRedirect(auth, googleProvider);
        return { redirected: true };
      } catch (redirectErr) {
        setRedirectPending(false);
        throw redirectErr;
      }
    }
    throw popupErr;
  }
}

export async function signInAsGuestOrBeta(): Promise<AppSessionUser> {
  try {
    const cred = await signInAnonymously(auth);
    clearLocalBetaGuest();
    return {
      uid: cred.user.uid,
      displayName: 'Beta Tester',
      email: '',
      isAnonymous: true,
      isLocalBeta: true,
      firebaseUser: cred.user,
    };
  } catch {
    // Graceful fallback when Firebase Anonymous Auth is disabled or domain is not yet authorized
    return activateLocalBetaGuest();
  }
}

export async function signOutSession(): Promise<void> {
  clearLocalBetaGuest();
  setRedirectPending(false);
  if (auth.currentUser) {
    await signOut(auth);
  }
}
