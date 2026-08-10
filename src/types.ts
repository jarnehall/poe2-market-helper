// These mirror the PHP backend's API response shapes (see backend/src/Api) —
// not a raw data-storage format like before; the frontend never sees the
// underlying JSON files directly anymore.

// Which game's data a request/context is scoped to — mirrors the backend's
// own game keys (backend/config/leagues.php, ?game= on every /api/* route).
export type Game = 'poe1' | 'poe2'

export interface MarketItem {
  id: string
  name: string
  image: string
  category: string
  detailsId: string
}

export interface CurrentLeagueInfo {
  name: string
  version: string
  startDate: string
  // poe.ninja's own economy-page URL slug for this league — not always the
  // display name lowercased (e.g. POE1's "Curse of the Allflame" is
  // poe.ninja's "allflame"). See MetaController's own computation of this.
  poeNinjaLeague: string
}

// Response shape of the one endpoint that isn't scoped to a single game —
// used only to decide which game's route "/" should redirect to (see
// App.tsx's DefaultGameRedirect), by comparing both games' current
// league startDate. Deliberately its own type rather than reusing
// CurrentLeagueInfo above: that one's shape is what MetaController returns
// today, not necessarily this endpoint's.
export interface CurrentLeagueSummary {
  id: string
  name: string
  color: string
  startDate: string
}

export type CurrentLeaguesByGame = Record<Game, CurrentLeagueSummary>

export interface LeagueMeta {
  id: string
  name: string
  color: string
  // Lets a consumer sort leagues by recency (see the recency-weighted
  // ranking sliders in FiltersContext.tsx) without needing its own copy of
  // backend/config/leagues.php.
  startDate: string
  // The current, still-running league — fetched live from poe.ninja instead
  // of a static data/ folder, so it never contributes to best-investments
  // ranking (only shown as an extra overlay line when selected).
  isLive: boolean
}

export interface PairCurrencyMeta {
  id: string
  name: string
}

export interface FilterBounds {
  minDayOfLeague: number
  maxDayOfLeague: number
  minWindowDays: number
  maxWindowDays: number
  defaultDaysBack: number
  defaultDaysForward: number
  minBestInvestmentCount: number
  maxBestInvestmentCount: number
  defaultBestInvestmentCount: number
  minVolumeFilter: number
  maxVolumeFilter: number
  defaultMinVolume: number
}

export interface Meta {
  currentLeague: CurrentLeagueInfo
  leagues: LeagueMeta[]
  categories: string[]
  pairCurrencies: PairCurrencyMeta[]
  bounds: FilterBounds
  visitorCount: number
}

export interface HistoryRow {
  timestamp: string
  rate: number
  volumePrimaryValue: number
  dayOfLeague: number
  percentChange: number | null
}

export interface LeagueChange {
  leagueId: string
  percentChange: number
}

export interface LeagueHistoryRows {
  leagueId: string
  rows: HistoryRow[]
}

// One alternate pair a card's chart can switch to — just enough to redraw
// InvestmentTrend with a different pair, plus its own windowed
// percentChange so the switcher buttons can show which pair actually did
// best (nullable for the same reason as BestInvestment's own — no data at
// all in the current window). No per-league leagueChanges breakdown here,
// unlike BestInvestment itself: that's about which *leagues* agree, not
// relevant to picking a pair.
export interface InvestmentPair {
  pairId: string
  pairName: string
  pairImage: string | null
  // Only set on the synthetic "Avg." pair (pairId === "average", see
  // MarketData::buildAveragePair) — the currency every other pair got
  // converted into before averaging, so the tooltip can say what the
  // averaged rate is actually denominated in.
  averageCurrencyName?: string
  averageCurrencyImage?: string | null
  percentChange: number | null
  leagueHistories: LeagueHistoryRows[]
  // One entry per requested league (not just the ones with a real line —
  // see MarketData::getAllPairsForItem) explaining why a league's line
  // might be missing: 'ended' (the league itself had no data anywhere
  // this late — see MarketData::lastDataDayByLeagueId), 'no-data' (this
  // item/pair doesn't exist there at all), or 'low-volume' (it exists, but
  // doesn't clear the Volume filter). Surfaced in the item card's title
  // tooltip, highest-priority one only — see InvestmentCard.tsx.
  leagueStatuses?: LeagueDataStatus[]
}

export interface LeagueDataStatus {
  leagueId: string
  status: 'ok' | 'ended' | 'no-data' | 'low-volume'
}

export interface BestInvestment {
  item: MarketItem
  pairId: string
  // Only set for a pinned favorite: the exact pairId the pin was requested
  // with (see FavoriteItem.pairId), which can differ from `pairId` above
  // once the backend promotes a different pair (e.g. the pinned pair has no
  // current-league data but another one does). Use this — not `pairId` —
  // to match a favorites result back to the pin that produced it.
  pinPairId?: string | null
  pairName: string
  pairImage: string | null
  // Nullable for a pinned favorite with no data at all in the current day
  // window (a best-investments entry, ranked by change, always has one).
  percentChange: number | null
  leagueChanges: LeagueChange[]
  leagueHistories: LeagueHistoryRows[]
  // Every pair this item has data for, including this one — lets a card
  // offer buttons to switch its chart to a different pair client-side.
  pairs: InvestmentPair[]
}

export interface FavoriteItem {
  category: string
  itemId: string
  pairId: string
}

// One entry in the full item catalog the favorites search box matches
// against — everything needed to render a result row and favorite it,
// without waiting for it to show up as a ranked best-investments card.
export interface CatalogItem {
  id: string
  name: string
  image: string
  category: string
  detailsId: string
  pairId: string
}

export interface PoeNinjaFailedItem {
  itemId: string
  itemName: string
  url: string
}

export interface PoeNinjaStatus {
  // Whether the live league's data was even relevant this request (false
  // when the live league isn't among the requested leagues, or there were
  // no investments to look it up for) — distinct from "checked and found
  // zero failures".
  checked: boolean
  attemptedCount: number
  failedItemIds: string[]
  // Same failures as failedItemIds, each with its item name and the exact
  // poe.ninja URL that failed — enough to show *what* didn't work, not
  // just how many.
  failedItems: PoeNinjaFailedItem[]
}

export interface BestInvestmentsResponse {
  investments: BestInvestment[]
  poeNinjaStatus: PoeNinjaStatus
  // Only present on the best-investments response (not favorites, which
  // always show pins regardless of data availability): false when the
  // selected day/league combination has no price data at all — as opposed
  // to having data but nothing qualifying as a good investment right now.
  // Lets the empty state explain *why* nothing showed up instead of always
  // reading like a market condition.
  hasDataInWindow?: boolean
}
