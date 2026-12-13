import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isFirebaseConfigured } from '../../lib/firebase';

type Tab = 'login' | 'register';

const ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'Email sau parolă incorectă.',
  'auth/wrong-password': 'Email sau parolă incorectă.',
  'auth/user-not-found': 'Nu există niciun cont cu acest email.',
  'auth/invalid-email': 'Adresa de email nu este validă.',
  'auth/missing-password': 'Introdu parola.',
  'auth/email-already-in-use': 'Există deja un cont cu acest email.',
  'auth/weak-password': 'Parola trebuie să aibă cel puțin 6 caractere.',
  'auth/user-disabled': 'Acest cont a fost dezactivat.',
  'auth/too-many-requests': 'Prea multe încercări. Încearcă din nou mai târziu.',
  'auth/network-request-failed': 'Problemă de conexiune. Verifică internetul.',
  'auth/popup-blocked': 'Browserul a blocat fereastra Google. Permite pop-up-urile și încearcă din nou.',
  'auth/operation-not-allowed': 'Această metodă de autentificare nu este activată.',
  'auth/not-configured': 'Autentificarea nu este configurată. Folosește modul demo.',
};

function translateError(err: unknown): string | null {
  console.error('AUTH ERROR:', err);
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
  return ERRORS[code] ?? 'A apărut o eroare. Încearcă din nou.';
}

const inputCls =
  'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base text-white placeholder:text-white/40 ' +
  'outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/30 disabled:opacity-50';

export function LoginScreen({ onSuccess }: { onSuccess?: () => void }) {
  const { loginWithEmail, registerWithEmail, resetPassword, loginWithGoogle, continueAsGuest } = useAuth();
  const [tab, setTab] = useState<Tab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const disabled = busy || !isFirebaseConfigured;

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await fn();
      onSuccess?.();
    } catch (e) {
      setError(translateError(e));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (tab === 'register' && !name.trim()) return setError('Introdu numele.');
    run(() => (tab === 'login' ? loginWithEmail(email, password) : registerWithEmail(name, email, password)));
  };

  const forgot = async () => {
    if (!email.trim()) return setError('Scrie mai întâi adresa de email, apoi apasă „Ai uitat parola?”.');
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await resetPassword(email);
      setInfo('Dacă există un cont cu acest email, ți-am trimis un link de resetare. Verifică și folderul Spam.');
    } catch (e) {
      setError(translateError(e));
    } finally {
      setBusy(false);
    }
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    setError(null);
    setInfo(null);
  };

  const guest = () => {
    continueAsGuest();
    onSuccess?.();
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-neutral-950 px-5 py-10 text-white">
      <div className="w-full max-w-sm">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight">Bine ai venit</h1>
          <p className="mt-2 text-sm text-white/60">
            {tab === 'login' ? 'Autentifică-te pentru a continua' : 'Creează-ți un cont nou'}
          </p>
        </header>

        <div role="tablist" className="mb-6 grid grid-cols-2 rounded-xl bg-white/5 p-1">
          {(['login', 'register'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={tab === t}
              onClick={() => switchTab(t)}
              className={`rounded-lg py-2.5 text-sm font-medium transition ${
                tab === t ? 'bg-violet-500 text-white shadow' : 'text-white/60 hover:text-white'
              }`}
            >
              {t === 'login' ? 'Autentificare' : 'Creează cont'}
            </button>
          ))}
        </div>

        {!isFirebaseConfigured && (
          <p className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            Autentificarea nu este configurată. Poți folosi aplicația în modul demo.
          </p>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          {tab === 'register' && (
            <input
              className={inputCls}
              placeholder="Nume"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={disabled}
            />
          )}
          <input
            className={inputCls}
            type="email"
            placeholder="Email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={disabled}
            required
          />
          <input
            className={inputCls}
            type="password"
            placeholder="Parolă"
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={disabled}
            required
          />

          {tab === 'login' && (
            <button
              type="button"
              onClick={forgot}
              disabled={disabled}
              className="block w-full text-right text-sm text-violet-300 hover:text-violet-200 disabled:opacity-50"
            >
              Ai uitat parola?
            </button>
          )}

          {info && (
            <p role="status" className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              {info}
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={disabled}
            className="w-full rounded-xl bg-violet-500 py-3 font-semibold transition hover:bg-violet-400 active:scale-[0.99] disabled:opacity-50"
          >
            {busy ? 'Se încarcă…' : tab === 'login' ? 'Autentificare' : 'Creează cont'}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-white/40">
          <span className="h-px flex-1 bg-white/10" />
          sau
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => run(loginWithGoogle)}
            disabled={disabled}
            className="w-full rounded-xl bg-white py-3 font-semibold text-neutral-900 transition hover:bg-white/90 active:scale-[0.99] disabled:opacity-50"
          >
            Continuă cu Google
          </button>
          <button
            type="button"
            onClick={guest}
            disabled={busy}
            className="w-full rounded-xl border border-white/15 py-3 font-medium text-white/80 transition hover:bg-white/5 active:scale-[0.99] disabled:opacity-50"
          >
            Continuă ca invitat (Demo)
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginScreen;