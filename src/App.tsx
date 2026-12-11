import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { FavoritesProvider } from './context/FavoritesContext'
import { FiltersProvider } from './context/FiltersContext'
import { GameProvider } from './context/GameContext'
import { LeagueProvider } from './context/LeagueContext'
import { MetaProvider } from './context/MetaContext'
import MarketOverview from './pages/MarketOverview'
import './App.css'

function AppProviders() {
  return (
    <GameProvider>
      <MetaProvider>
        <LeagueProvider>
          <FiltersProvider>
            <FavoritesProvider>
              <MarketOverview />
            </FavoritesProvider>
          </FiltersProvider>
        </LeagueProvider>
      </MetaProvider>
    </GameProvider>
  )
}

// Old /poe1 and /poe2 links (and any other stray path) land on "/",
// keeping their query params so shared filter links still work.
function RedirectToRoot() {
  const { search } = useLocation()
  return <Navigate to={{ pathname: '/', search }} replace />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppProviders />} />
        <Route path="*" element={<RedirectToRoot />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
