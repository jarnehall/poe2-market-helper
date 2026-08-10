import type { CSSProperties } from 'react'
import { useLeague } from '../context/LeagueContext'
import Tooltip from './Tooltip'

function LeagueBadges() {
  const { liveLeague, selectedLeagues, setHoveredLeagueId, pinnedLeagueId, pinLeague, clearPinnedLeague } =
    useLeague()

  // The live league is always active (never toggled off, and not part of
  // selectedLeagues to begin with) — it leads the badge list, followed by
  // whichever historical leagues are actually selected in the Leagues
  // dropdown.
  const badgeLeagues = liveLeague ? [liveLeague, ...selectedLeagues] : selectedLeagues

  return (
    <div className="league-filter-badges" aria-label="Selected leagues">
      {badgeLeagues.map((league) => {
        const isPinned = league.id === pinnedLeagueId

        return (
          <Tooltip
            key={league.id}
            text={
              league.isLive
                ? `${league.name} is the current league — always shown as a live overlay, not a selectable data source`
                : undefined
            }
          >
            <span
              className={
                isPinned ? 'league-filter-badge league-filter-badge-pinned' : 'league-filter-badge'
              }
              style={{ '--league-color': league.color } as CSSProperties}
            >
              <span className="league-filter-badge-dot" />
              <button
                type="button"
                className="league-filter-badge-name"
                aria-pressed={isPinned}
                aria-label={
                  isPinned
                    ? `Unpin focus on ${league.name}`
                    : `Focus on ${league.name} — highlights its line on every chart, and pins it in place until cleared`
                }
                onMouseEnter={() => setHoveredLeagueId(league.id)}
                onMouseLeave={() => setHoveredLeagueId(null)}
                onClick={() => (isPinned ? clearPinnedLeague() : pinLeague(league.id))}
              >
                {league.name}
              </button>
              {league.isLive && <span className="league-filter-current-tag">Current</span>}
            </span>
          </Tooltip>
        )
      })}
    </div>
  )
}

export default LeagueBadges
