import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
};

export const firebaseConfigured = Object.values(config).every(Boolean);
const app = firebaseConfigured ? (getApps().length ? getApp() : initializeApp(config)) : null;
const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim();
const db = app ? (databaseId ? getFirestore(app, databaseId) : getFirestore(app)) : null;
export const auth = app ? getAuth(app) : null;

export function getFirebaseDb() {
  if (!db) throw new Error('Firebase is not configured for this deployment.');
  return db;
}

export function signInWithGoogle() {
  if (!auth) return Promise.reject(new Error('Account sign-in is not available in this preview.'));
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export async function logOut() {
  if (auth) await signOut(auth);
}

export function handleFirestoreError(error: unknown): never {
  if (import.meta.env.DEV && error instanceof Error) console.error(error.message);
  throw new Error('Unable to complete the request. Please try again.');
}
