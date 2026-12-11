import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getStoredStringArray, setStoredStringArray } from '../lib/storage'
import { getUrlParam, sameElements, setUrlParams, splitUrlList } from '../lib/urlParams'
import type { LeagueMeta } from '../types'
import { useGame } from './GameContext'
import { useMeta } from './MetaContext'

// l=selected league ids — see FiltersContext's URL_KEYS for the rest of the
// shareable-link query keys.
const LEAGUES_URL_KEY = 'l'

interface LeagueContextValue {
  leagues: LeagueMeta[]
  selectableLeagues: LeagueMeta[]
  liveLeague: LeagueMeta | null
  selectedLeagueIds: string[]
  selectedLeagues: LeagueMeta[]
  isLeagueSelected: (leagueId: string) => boolean
  toggleLeague: (leagueId: string) => void
  // True when the selection already matches the default (the 3 most
  // recently started permanent leagues) — lets a "Reset all filters"
  // control disable itself rather than being a no-op.
  isDefaultSelection: boolean
  resetLeagues: () => void
  // Which league is currently "focused" for chart-highlighting purposes —
  // whichever league is pinned (see pinnedLeagueId below), if any,
  // otherwise whichever badge/chart-point is merely being hovered right
  // now. Purely ephemeral UI state (not persisted), read by every chart on
  // the page so focusing one league highlights its line across all of
  // them at once, and by InvestmentCard so the pair-switcher buttons show
  // that league's own change instead of the aggregate. Set on hover via
  // setHoveredLeagueId (cleared on mouse-leave, same as before); a pinned
  // league always wins over a mere hover so a casual mouseover elsewhere
  // can't silently bump something the user deliberately locked in.
  hoveredLeagueId: string | null
  setHoveredLeagueId: (leagueId: string | null) => void
  // Set by clicking a focusable badge/chart point — unlike a plain hover,
  // this persists after the mouse moves away, until cleared via Escape or
  // the focused badge's own clear ("×") button (see LeagueBadges). null
  // when nothing is pinned, in which case hoveredLeagueId above is purely
  // the transient hover.
  pinnedLeagueId: string | null
  pinLeague: (leagueId: string) => void
  clearPinnedLeague: () => void
}

const LeagueContext = createContext<LeagueContextValue | null>(null)

export function LeagueProvider({ children }: { children: ReactNode }) {
  const { leagues } = useMeta()
  const { game } = useGame()

  // The live league never contributes to best-investments ranking on its
  // own (its data is a display-only overlay, always fetched regardless of
  // selection — see MarketOverview) so it's excluded from the set a user
  // can toggle on/off entirely, not just from the default.
  const selectableLeagues = useMemo(() => leagues.filter((league) => !league.isLive), [leagues])
  const liveLeague = useMemo(() => leagues.find((league) => league.isLive) ?? null, [leagues])

  // The 3 most recently started permanent leagues — capped rather than
  // "every selectable league" so the default doesn't keep growing forever
  // as more completed leagues pile up over time. Falls back to the live
  // league alone in the (real-world impossible today, but not type-
  // guaranteed) case where a game has no static leagues at all yet.
  const defaultLeagueIds = useMemo(() => {
    if (selectableLeagues.length > 0) {
      return [...selectableLeagues]
        .sort((a, b) => (b.startDate > a.startDate ? 1 : b.startDate < a.startDate ? -1 : 0))
        .slice(0, 3)
        .map((league) => league.id)
    }
    return leagues[0] ? [leagues[0].id] : []
  }, [selectableLeagues, leagues])

  const [selectedLeagueIds, setSelectedLeagueIds] = useState<string[]>(() => {
    // A ?l= from a shared link always wins over both localStorage and the
    // default, same as every other filter — see FiltersContext.
    const urlLeagues = getUrlParam(LEAGUES_URL_KEY)
    if (urlLeagues !== null) {
      const fromUrl = splitUrlList(urlLeagues).filter((id) =>
        selectableLeagues.some((league) => league.id === id),
      )
      return fromUrl.length > 0 ? fromUrl : defaultLeagueIds
    }

    const stored = getStoredStringArray(`${game}:selectedLeagueIds`, defaultLeagueIds)
    // Drops the live league id out of anything restored from a previous
    // session (from before it stopped being individually selectable), so a
    // stale localStorage value can't leave it as the sole "selected" league.
    const sanitized = stored.filter((id) => selectableLeagues.some((league) => league.id === id))
    return sanitized.length > 0 ? sanitized : defaultLeagueIds
  })

  useEffect(
    () => setStoredStringArray(`${game}:selectedLeagueIds`, selectedLeagueIds),
    [game, selectedLeagueIds],
  )

  // Mirrors the URL the same way FiltersContext does — removed entirely
  // when it matches the default (the 3 most recently started permanent
  // leagues) rather than the current selection, so the URL only carries
  // what's actually non-default.
  useEffect(() => {
    setUrlParams({
      [LEAGUES_URL_KEY]: sameElements(selectedLeagueIds, defaultLeagueIds) ? null : selectedLeagueIds.join(','),
    })
  }, [selectedLeagueIds, defaultLeagueIds])

  const toggleLeague = (leagueId: string) => {
    setSelectedLeagueIds((current) => {
      if (current.includes(leagueId)) {
        // Always keep at least one league selected.
        if (current.length === 1) return current
        return current.filter((id) => id !== leagueId)
      }
      return [...current, leagueId]
    })
  }

  const selectedLeagues = useMemo(
    () => leagues.filter((league) => selectedLeagueIds.includes(league.id)),
    [leagues, selectedLeagueIds],
  )

  const isDefaultSelection = sameElements(selectedLeagueIds, defaultLeagueIds)
  const resetLeagues = () => setSelectedLeagueIds(defaultLeagueIds)

  const [rawHoveredLeagueId, setHoveredLeagueId] = useState<string | null>(null)
  const [pinnedLeagueId, setPinnedLeagueId] = useState<string | null>(null)
  const pinLeague = (leagueId: string) => setPinnedLeagueId(leagueId)
  const clearPinnedLeague = () => setPinnedLeagueId(null)

  // Escape clears a pinned league from anywhere on the page, without
  // needing the badge/chart itself focused first — matching how Escape
  // already closes every other floating panel in this app.
  useEffect(() => {
    if (pinnedLeagueId === null) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') clearPinnedLeague()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pinnedLeagueId])

  const hoveredLeagueId = pinnedLeagueId ?? rawHoveredLeagueId

  const value = useMemo<LeagueContextValue>(
    () => ({
      leagues,
      selectableLeagues,
      liveLeague,
      selectedLeagueIds,
      selectedLeagues,
      isLeagueSelected: (leagueId: string) => selectedLeagueIds.includes(leagueId),
      toggleLeague,
      isDefaultSelection,
      resetLeagues,
      hoveredLeagueId,
      setHoveredLeagueId,
      pinnedLeagueId,
      pinLeague,
      clearPinnedLeague,
    }),
    [
      leagues,
      selectableLeagues,
      liveLeague,
      selectedLeagues,
      selectedLeagueIds,
      isDefaultSelection,
      defaultLeagueIds,
      hoveredLeagueId,
      pinnedLeagueId,
    ],
  )

  return (
    <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>
  )
}

export function useLeague(): LeagueContextValue {
  const context = useContext(LeagueContext)
  if (!context) {
    throw new Error('useLeague must be used within a LeagueProvider')
  }
  return context
}
