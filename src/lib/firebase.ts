import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function getFriendlyFirestoreMessage(
  error: unknown,
  operationType: OperationType,
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  if (code === 'permission-denied') {
    return 'You do not have permission to perform this action.';
  }
  if (code === 'unauthenticated') {
    return 'Please sign in to continue.';
  }
  if (code === 'unavailable') {
    return 'The database service is temporarily unavailable. Please try again.';
  }
  if (code === 'not-found') {
    return 'The requested record could not be found.';
  }
  return `Unable to ${operationType} data right now. Please try again.`;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  // Log minimal operational context for troubleshooting without leaking tokens or raw user objects to UI
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : 'unknown';
  console.error('Firestore operation failed:', {
    operationType,
    path,
    code,
  });
  throw new Error(getFriendlyFirestoreMessage(error, operationType));
}
