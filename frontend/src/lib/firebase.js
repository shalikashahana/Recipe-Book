import { getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';

/**
 * Public Firebase web configuration read from Vite environment variables.
 * Never store private/secret keys in frontend code or .env files prefixed with VITE_.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

// Firebase requires apiKey, projectId, and appId to initialize safely.
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let firebaseApp = null;
let firebaseAuth = null;
let googleProvider = null;

// Guard initialization so empty .env values never crash the app during local setup.
if (isFirebaseConfigured) {
  try {
    firebaseApp =
      getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    firebaseAuth = getAuth(firebaseApp);

    // Let Firebase manage durable sessions across browser refreshes (never store tokens manually).
    setPersistence(firebaseAuth, browserLocalPersistence).catch((error) => {
      console.warn('Could not enable local Firebase persistence:', error?.message || error);
    });

    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (error) {
    console.warn('Firebase initialization skipped:', error?.message || error);
    firebaseApp = null;
    firebaseAuth = null;
    googleProvider = null;
  }
}

export { firebaseApp, firebaseAuth, googleProvider };
