/**
 * Translates Firebase Auth error codes into calm, plain-English messages.
 * Never exposes raw Firebase error codes (like "auth/wrong-password") to users.
 */

const FIREBASE_ERROR_MESSAGES = {
  'auth/wrong-password':
    'That password does not match this account. Please try again or reset your password.',
  'auth/invalid-credential':
    'Incorrect email or password. Please check both fields and try again.',
  'auth/invalid-login-credentials':
    'Incorrect email or password. Please check both fields and try again.',
  'auth/user-not-found':
    'No account was found with that email. Try creating an account instead.',
  'auth/email-already-in-use':
    'An account already exists with that email. Try logging in instead.',
  'auth/weak-password':
    'Please choose a stronger password with at least 6 characters.',
  'auth/invalid-email':
    'Please enter a valid email address (for example, name@example.com).',
  'auth/missing-email': 'Please enter your email address first.',
  'auth/missing-password': 'Please enter your password.',
  'auth/network-request-failed':
    'Could not connect to the login service. Check your internet connection and try again.',
  'auth/popup-closed-by-user':
    'Google sign-in was closed before finishing. Click again whenever you are ready.',
  'auth/cancelled-popup-request':
    'Another Google sign-in window was already open. Please try again.',
  'auth/popup-blocked':
    'Your browser blocked the Google sign-in window. Please allow popups for this site and try again.',
  'auth/too-many-requests':
    'Too many attempts in a short time. Please wait a minute and try again.',
  'auth/user-disabled':
    'This account has been disabled. Please reach out for help.',
  'auth/operation-not-allowed':
    'This sign-in method is not enabled in Firebase Authentication yet.',
  'auth/unauthorized-domain':
    'This website address is not listed under Firebase authorized domains yet.',
  'auth/not-configured':
    'Firebase login is not configured yet. Add your Firebase keys to frontend/.env, or continue as a guest.',
  'auth/missing-name': 'Please enter your name to create an account.',
};

const CREDENTIAL_ERROR_CODES = new Set([
  'auth/wrong-password',
  'auth/invalid-credential',
  'auth/invalid-login-credentials',
  'auth/user-not-found',
]);

/**
 * Returns true when an error came from an unrecognized account or wrong password.
 * Used to trigger subtle ChefMascot feedback.
 */
export function isCredentialFailure(error) {
  const code = typeof error?.code === 'string' ? error.code : '';
  return CREDENTIAL_ERROR_CODES.has(code);
}

/**
 * Converts any Firebase Auth or validation error into a friendly user-facing sentence.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function getFriendlyAuthError(error) {
  const code = typeof error?.code === 'string' ? error.code : '';

  if (code && FIREBASE_ERROR_MESSAGES[code]) {
    return FIREBASE_ERROR_MESSAGES[code];
  }

  // If our own validation created an error without a Firebase code, allow its clean message
  // as long as it does not contain raw Firebase tokens like "Firebase:" or "auth/".
  const message = typeof error?.message === 'string' ? error.message.trim() : '';
  if (
    message &&
    !message.includes('Firebase:') &&
    !message.includes('auth/')
  ) {
    return message;
  }

  return 'We could not complete your sign-in right now. Please try again.';
}
