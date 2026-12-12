import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import DevB from './dev/DevB'
import DevC from './dev/DevC'

export default function App() {
  return (
    <BrowserRouter>
      <nav className="flex gap-4 border-b p-3">
        <Link to="/">Acasă</Link>
        <Link to="/dev/b">Dev B</Link>
        <Link to="/dev/c">Dev C</Link>
      </nav>
      <Routes>
        <Route path="/" element={<div className="p-4">Festival Companion</div>} />
        <Route path="/dev/b" element={<DevB />} />
        <Route path="/dev/c" element={<DevC />} />
      </Routes>
    </BrowserRouter>
  )
}