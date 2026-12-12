import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './app/ErrorBoundary.tsx'
import { AuthProvider, useAuth } from './context/AuthContext'
import LoginScreen from './app/screens/LoginScreen'

// Linkul cu ?demo=1 (cel pentru juriu) se deschide direct în aplicație, fără login.
const isDemoLink = () => new URLSearchParams(window.location.search).has('demo')

function AuthGate() {
  const { user, isGuest, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-neutral-950 text-white/60">
        Se încarcă…
      </div>
    )
  }

  if (!user && !isGuest && !isDemoLink()) return <LoginScreen />

  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
)