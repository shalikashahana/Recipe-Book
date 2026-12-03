import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  firebaseAuth,
  googleProvider,
  isFirebaseConfigured,
} from '../lib/firebase';

const GUEST_STORAGE_KEY = 'rb_guest_mode';

const AuthContext = createContext(null);

function createAuthError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function readGuestFlag() {
  try {
    return window.sessionStorage.getItem(GUEST_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeGuestFlag(enabled) {
  try {
    if (enabled) {
      window.sessionStorage.setItem(GUEST_STORAGE_KEY, 'true');
    } else {
      window.sessionStorage.removeItem(GUEST_STORAGE_KEY);
    }
  } catch {
    // Ignore sessionStorage restrictions in private browsing environments
  }
}

function formatUser(firebaseUser) {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName: firebaseUser.displayName || '',
    photoURL: firebaseUser.photoURL || '',
    emailVerified: Boolean(firebaseUser.emailVerified),
  };
}

function assertFirebaseReady() {
  if (!isFirebaseConfigured || !firebaseAuth) {
    throw createAuthError(
      'auth/not-configured',
      'Firebase login is not configured yet.'
    );
  }
}

/**
 * Provides Firebase Authentication state, guest mode, and login helpers
 * to the entire Recipe Book React application.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured && firebaseAuth));
  const [isGuest, setIsGuest] = useState(() => readGuestFlag());

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      setUser(null);
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, (firebaseUser) => {
      if (firebaseUser) {
        // Real authenticated session overrides guest mode
        writeGuestFlag(false);
        setIsGuest(false);
        setUser(formatUser(firebaseUser));
      } else {
        setUser(null);
        setIsGuest(readGuestFlag());
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = useCallback(async () => {
    assertFirebaseReady();
    if (!googleProvider) {
      throw createAuthError(
        'auth/not-configured',
        'Google sign-in is not available right now.'
      );
    }

    const credential = await signInWithPopup(firebaseAuth, googleProvider);
    writeGuestFlag(false);
    setIsGuest(false);
    const nextUser = formatUser(credential.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const loginWithEmail = useCallback(async (email, password) => {
    assertFirebaseReady();
    const cleanedEmail = (email || '').trim();
    if (!cleanedEmail) {
      throw createAuthError('auth/missing-email', 'Please enter your email address.');
    }
    if (!password) {
      throw createAuthError('auth/missing-password', 'Please enter your password.');
    }

    const credential = await signInWithEmailAndPassword(
      firebaseAuth,
      cleanedEmail,
      password
    );
    writeGuestFlag(false);
    setIsGuest(false);
    const nextUser = formatUser(credential.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signupWithEmail = useCallback(async (email, password, name = '') => {
    assertFirebaseReady();
    const cleanedName = (name || '').trim();
    const cleanedEmail = (email || '').trim();

    if (!cleanedName) {
      throw createAuthError(
        'auth/missing-name',
        'Please enter your name to create an account.'
      );
    }
    if (!cleanedEmail) {
      throw createAuthError('auth/missing-email', 'Please enter your email address.');
    }
    if (!password) {
      throw createAuthError('auth/missing-password', 'Please enter a password.');
    }

    const credential = await createUserWithEmailAndPassword(
      firebaseAuth,
      cleanedEmail,
      password
    );

    if (cleanedName) {
      await updateProfile(credential.user, { displayName: cleanedName });
    }

    writeGuestFlag(false);
    setIsGuest(false);
    const nextUser = {
      ...formatUser(credential.user),
      displayName: cleanedName || credential.user.displayName || '',
    };
    setUser(nextUser);
    return nextUser;
  }, []);

  const resetPassword = useCallback(async (email) => {
    assertFirebaseReady();
    const cleanedEmail = (email || '').trim();
    if (!cleanedEmail) {
      throw createAuthError(
        'auth/missing-email',
        'Enter your email address first so we know where to send the reset link.'
      );
    }

    await sendPasswordResetEmail(firebaseAuth, cleanedEmail);
  }, []);

  const continueAsGuest = useCallback(() => {
    writeGuestFlag(true);
    setIsGuest(true);
  }, []);

  const logout = useCallback(async () => {
    writeGuestFlag(false);
    setIsGuest(false);

    if (firebaseAuth) {
      await signOut(firebaseAuth);
    }
    setUser(null);
  }, []);

  const getIdToken = useCallback(async (forceRefresh = false) => {
    if (!firebaseAuth?.currentUser) {
      return null;
    }
    return firebaseAuth.currentUser.getIdToken(forceRefresh);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isGuest,
      isFirebaseConfigured,
      loginWithGoogle,
      loginWithEmail,
      signupWithEmail,
      resetPassword,
      logout,
      continueAsGuest,
      getIdToken,
    }),
    [
      user,
      loading,
      isGuest,
      loginWithGoogle,
      loginWithEmail,
      signupWithEmail,
      resetPassword,
      logout,
      continueAsGuest,
      getIdToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook for accessing Firebase auth state and actions inside components.
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
