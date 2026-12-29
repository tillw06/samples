import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import './index.css'
import Startseite from './seiten/Startseite.jsx'
import { seite } from './Uebergang.jsx'

const Bewerbung = seite('/bewerbung', () => import('./seiten/Bewerbung.jsx'))
const Rechnung = seite('/rechnung', () => import('./seiten/Rechnung.jsx'))
const Impressum = seite('/impressum', () => import('./seiten/Impressum.jsx'))
const Datenschutz = seite('/datenschutz', () => import('./seiten/Datenschutz.jsx'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* useTransitions aus, sonst verpasst der Seitenübergang die neue Seite */}
    <BrowserRouter useTransitions={false}>
      <Routes>
        <Route path="/bewerbung" element={<Bewerbung />} />
        <Route path="/rechnung" element={<Rechnung />} />
        <Route path="/impressum" element={<Impressum />} />
        <Route path="/datenschutz" element={<Datenschutz />} />
        <Route path="*" element={<Startseite />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
