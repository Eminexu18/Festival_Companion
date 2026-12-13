import { createContext, useContext, useEffect, useReducer, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

const GUEST_KEY = 'auth:guest';

type AuthContextValue = {
  user: User | null;
  isGuest: boolean;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const readGuest = () => {
  try { return localStorage.getItem(GUEST_KEY) === '1'; } catch { return false; }
};
const writeGuest = (on: boolean) => {
  try { on ? localStorage.setItem(GUEST_KEY, '1') : localStorage.removeItem(GUEST_KEY); } catch { /* ignore */ }
};

function requireAuth() {
  if (!auth) throw Object.assign(new Error('Firebase nu este configurat'), { code: 'auth/not-configured' });
  return auth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(readGuest);
  const [loading, setLoading] = useState(Boolean(auth));
  const [, refresh] = useReducer((x: number) => x + 1, 0); // re-render după updateProfile

  useEffect(() => {
    if (!auth) { setLoading(false); return; }
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) { writeGuest(false); setIsGuest(false); }
      setLoading(false);
    });
  }, []);

  const value: AuthContextValue = {
    user,
    isGuest,
    loading,
    loginWithEmail: async (email, password) => {
      await signInWithEmailAndPassword(requireAuth(), email.trim(), password);
    },
    registerWithEmail: async (name, email, password) => {
      const { user: u } = await createUserWithEmailAndPassword(requireAuth(), email.trim(), password);
      await updateProfile(u, { displayName: name.trim() });
      setUser(u);
      refresh();
    },
    resetPassword: async (email) => {
      await sendPasswordResetEmail(requireAuth(), email.trim());
    },
    loginWithGoogle: async () => {
      await signInWithPopup(requireAuth(), googleProvider);
    },
    continueAsGuest: () => {
      writeGuest(true);
      setIsGuest(true);
    },
    logout: async () => {
      writeGuest(false);
      setIsGuest(false);
      if (auth?.currentUser) await signOut(auth);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth trebuie folosit în interiorul <AuthProvider>');
  return ctx;
}