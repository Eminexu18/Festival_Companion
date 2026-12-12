import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './app/Layout'
import MapScreen from './app/screens/MapScreen'
import ProgramScreen from './app/screens/ProgramScreen'
import ChallengesScreen from './app/screens/ChallengesScreen'
import ProfileScreen from './app/screens/ProfileScreen'
import OrganizerScreen from './app/screens/OrganizerScreen'
import DevB from './dev/DevB'
import DevC from './dev/DevC'
import DevCoords from './dev/DevCoords'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<MapScreen />} />
          <Route path="program" element={<ProgramScreen />} />
          <Route path="provocari" element={<ChallengesScreen />} />
          <Route path="profil" element={<ProfileScreen />} />
          <Route path="organizator" element={<OrganizerScreen />} />
          <Route path="dev/b" element={<DevB />} />
          <Route path="dev/c" element={<DevC />} />
          <Route path="dev/coords" element={<DevCoords />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}