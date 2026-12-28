import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { RESTING_EVENT } from './api.js'
import Home from './pages/Home.jsx'
import Funnel from './pages/Funnel.jsx'
import Leads from './pages/Leads.jsx'
import FollowUps from './pages/FollowUps.jsx'
import './App.css'

export default function App() {
  const [resting, setResting] = useState(false)

  useEffect(() => {
    const onResting = () => setResting(true)
    window.addEventListener(RESTING_EVENT, onResting)
    return () => window.removeEventListener(RESTING_EVENT, onResting)
  }, [])

  if (resting) {
    return (
      <main className="resting">
        <p>This app is resting and will be back soon.</p>
      </main>
    )
  }

  return (
    <HashRouter>
      <header className="topbar">
        <span className="brand">Outreach Pulse</span>
        <nav className="nav">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/funnel">Funnel</NavLink>
          <NavLink to="/leads">Leads</NavLink>
          <NavLink to="/follow-ups">Follow-ups</NavLink>
        </nav>
      </header>

      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/funnel" element={<Funnel />} />
          <Route path="/leads" element={<Leads />} />
          <Route path="/follow-ups" element={<FollowUps />} />
        </Routes>
      </main>
    </HashRouter>
  )
}
