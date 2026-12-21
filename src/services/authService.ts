import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { ADMIN_BOOTSTRAP_EMAIL } from '../config/commerce';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { ServiceResult, UserProfile } from '../types/app';

const MAX_NAME_LEN = 120;
const MAX_EMAIL_LEN = 254;
const MAX_PHONE_LEN = 30;
const MAX_PHOTO_URL_LEN = 500;
const UID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function sanitizePhotoUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return '';
  return trimmed.length <= MAX_PHOTO_URL_LEN ? trimmed : '';
}

function sanitizeFullName(
  displayName: string | null | undefined,
  email: string,
): string {
  const fallback = email.split('@')[0] || 'BETAEVO Member';
  const raw = (displayName && displayName.trim()) || fallback;
  return raw.slice(0, MAX_NAME_LEN);
}

async function checkIsAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (
    user.email &&
    user.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()
  ) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

async function loadUserProfileExtras(
  user: User,
): Promise<{ fullName?: string; phone?: string }> {
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return {};
    const data = snap.data() as { fullName?: string; phone?: string };
    return {
      fullName: typeof data.fullName === 'string' ? data.fullName : undefined,
      phone: typeof data.phone === 'string' ? data.phone : undefined,
    };
  } catch {
    return {};
  }
}

function toUserProfile(
  user: User,
  extras?: { fullName?: string; phone?: string; isAdmin?: boolean },
): UserProfile {
  const email = (user.email || '').trim().slice(0, MAX_EMAIL_LEN);
  return {
    id: user.uid,
    fullName: sanitizeFullName(extras?.fullName || user.displayName, email),
    email,
    phone: (extras?.phone || '').slice(0, MAX_PHONE_LEN),
    photoURL: sanitizePhotoUrl(user.photoURL) || null,
    isAdmin: Boolean(extras?.isAdmin),
  };
}

function mapAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters (8+ recommended).';
    case 'auth/requires-recent-login':
      return 'Please sign out and sign back in before changing your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method, or use Continue with Google.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please try again.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to authentication. Check your connection and retry.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for sign-in in Firebase Console yet.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'Unable to complete authentication right now. Please try again.';
  }
}

async function syncUserProfileDocument(
  user: User,
  fallbackName?: string,
): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  if (!UID_PATTERN.test(user.uid) || user.uid.length > 128) return;

  const email = user.email.trim();
  if (
    email.length < 3 ||
    email.length > MAX_EMAIL_LEN ||
    !EMAIL_PATTERN.test(email)
  ) {
    return;
  }

  const fullName = sanitizeFullName(fallbackName || user.displayName, email);
  const photoURL = sanitizePhotoUrl(user.photoURL);
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        fullName,
        email,
        phone: '',
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      fullName,
      photoURL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export const authService = {
  isConfigured(): boolean {
    return true;
  },

  getCurrentFirebaseUser(): User | null {
    return auth.currentUser;
  },

  hasPasswordProvider(): boolean {
    return Boolean(
      auth.currentUser?.providerData.some((p) => p.providerId === 'password'),
    );
  },

  async getIdToken(): Promise<string | null> {
    const user = auth.currentUser;
    if (!user) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  },

  subscribeToAuth(callback: (user: UserProfile | null) => void): () => void {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        callback(null);
        return;
      }
      const [isAdmin, extras] = await Promise.all([
        checkIsAdmin(firebaseUser),
        loadUserProfileExtras(firebaseUser),
      ]);
      callback(toUserProfile(firebaseUser, { ...extras, isAdmin }));
    });
  },

  async updateCustomerProfile(
    fullName: string,
    phone: string,
  ): Promise<ServiceResult> {
    const user = auth.currentUser;
    if (!user) {
      return { ok: false, configured: true, message: 'Please sign in first.' };
    }
    const cleanName = fullName.trim().slice(0, MAX_NAME_LEN);
    const cleanPhone = phone.trim().slice(0, MAX_PHONE_LEN);
    if (!cleanName) {
      return {
        ok: false,
        configured: true,
        message: 'Name cannot be empty.',
      };
    }

    try {
      await updateProfile(user, { displayName: cleanName });
      if (user.emailVerified && user.email) {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            fullName: cleanName,
            phone: cleanPhone,
            photoURL: sanitizePhotoUrl(user.photoURL),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            uid: user.uid,
            fullName: cleanName,
            email: user.email,
            phone: cleanPhone,
            photoURL: sanitizePhotoUrl(user.photoURL),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      return {
        ok: true,
        configured: true,
        message: 'Profile updated successfully.',
      };
    } catch (error) {
      return {
        ok: false,
        configured: true,
        message: mapAuthError(error),
      };
    }
  },

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<ServiceResult> {
    const user = auth.currentUser;
    if (!user || !user.email) {
      return { ok: false, configured: true, message: 'Please sign in first.' };
    }
    if (!this.hasPasswordProvider()) {
      return {
        ok: false,
        configured: true,
        message:
          'Password changes apply to email/password accounts. Your account uses Google Sign-In.',
      };
    }
    if (newPassword.length < 6) {
      return {
        ok: false,
        configured: true,
        message: 'New password must be at least 6 characters long.',
      };
    }

    try {
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);
      return {
        ok: true,
        configured: true,
        message: 'Your password has been updated.',
      };
    } catch (error) {
      return {
        ok: false,
        configured: true,
        message: mapAuthError(error),
      };
    }
  },

  async signInWithEmail(
    email: string,
    password: string,
  ): Promise<ServiceResult & { user: UserProfile | null }> {
    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      const isAdmin = await checkIsAdmin(credential.user);
      const extras = await loadUserProfileExtras(credential.user);
      const profile = toUserProfile(credential.user, { ...extras, isAdmin });
      try {
        await syncUserProfileDocument(credential.user);
      } catch {
        // Logged via handleFirestoreError; keep valid Auth session active.
      }
      return {
        ok: true,
        configured: true,
        user: profile,
        message: 'Signed in successfully.',
      };
    } catch (error) {
      return {
        ok: false,
        configured: true,
        user: null,
        message: mapAuthError(error),
      };
    }
  },

  async signUpWithEmail(
    fullName: string,
    email: string,
    password: string,
  ): Promise<ServiceResult & { user: UserProfile | null }> {
    try {
      const cleanName = fullName.trim().slice(0, MAX_NAME_LEN);
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      if (cleanName) {
        await updateProfile(credential.user, { displayName: cleanName });
      }
      const profile = toUserProfile(credential.user, {
        fullName: cleanName,
        isAdmin: false,
      });
      try {
        await syncUserProfileDocument(credential.user, cleanName);
      } catch {
        // Logged via handleFirestoreError; keep valid Auth session active.
      }
      return {
        ok: true,
        configured: true,
        user: profile,
        message: 'Account created successfully.',
      };
    } catch (error) {
      return {
        ok: false,
        configured: true,
        user: null,
        message: mapAuthError(error),
      };
    }
  },

  async requestPasswordReset(email: string): Promise<ServiceResult> {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return {
        ok: true,
        configured: true,
        message:
          'Password reset email sent. Check your inbox (and spam folder) for instructions.',
      };
    } catch (error) {
      return {
        ok: false,
        configured: true,
        message: mapAuthError(error),
      };
    }
  },

  async signInWithGoogle(): Promise<ServiceResult & { user: UserProfile | null }> {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const isAdmin = await checkIsAdmin(credential.user);
      const extras = await loadUserProfileExtras(credential.user);
      const profile = toUserProfile(credential.user, { ...extras, isAdmin });
      try {
        await syncUserProfileDocument(credential.user);
      } catch {
        // Logged via handleFirestoreError; keep valid Auth session active.
      }
      return {
        ok: true,
        configured: true,
        user: profile,
        message: 'Signed in successfully.',
      };
    } catch (error) {
      return {
        ok: false,
        configured: true,
        user: null,
        message: mapAuthError(error),
      };
    }
  },

  async signOut(): Promise<void> {
    await firebaseSignOut(auth);
  },
};
