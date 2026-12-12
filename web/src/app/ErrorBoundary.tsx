import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
}
interface State {
  failed: boolean
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center text-slate-100">
        <h1 className="text-2xl font-bold">Ceva nu a mers</h1>
        <p className="text-slate-300">Aplicația a întâmpinat o eroare. Reîncarcă pagina.</p>
        <button
          className="rounded-lg bg-emerald-500 px-5 py-3 font-semibold text-slate-950"
          onClick={() => window.location.reload()}
        >
          Reîncarcă
        </button>
      </div>
    )
  }
}