import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider, useAuth } from './context/AuthContext'
import LoginScreen from './app/screens/LoginScreen'

function AuthGate() {
  const { user, isGuest, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-neutral-950 text-white/60">
        Se încarcă…
      </div>
    )
  }

  if (!user && !isGuest) return <LoginScreen />

  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  </StrictMode>,
)