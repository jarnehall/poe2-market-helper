import { useEffect, useState } from "react";
import { useGame } from "../context/GameContext";
import { useLeague } from "../context/LeagueContext";
import { useMeta } from "../context/MetaContext";
import { changeClass, formatPercentChange, singularizeCategory } from "../lib/format";
import { getImageUrl, getWindowPercentChangeForLeague } from "../lib/marketData";
import type { BestInvestment as BestInvestmentEntry, FavoriteItem } from "../types";
import FavoriteStar from "./FavoriteStar";
import InvestmentTrend from "./InvestmentTrend";
import Tooltip from "./Tooltip";

// poe.ninja's item-page category slug is the category name kebab-cased,
// except for these POE2 categories whose site slug differs.
const POE_NINJA_CATEGORY_SLUGS: Record<string, string> = {
  "Lineage Gems": "lineage-support-gems",
  Abyss: "abyssal-bones",
};

function InvestmentCard({
  investment,
  currentDayOfLeague,
  daysBack,
  daysForward,
  isFavorite,
  onToggleFavorite,
}: {
  investment: BestInvestmentEntry;
  currentDayOfLeague: number;
  daysBack: number;
  daysForward: number;
  isFavorite: (itemId: string, pairId: string) => boolean;
  onToggleFavorite: (favorite: FavoriteItem) => void;
}) {
  const { leagues, currentLeague } = useMeta();
  const { game } = useGame();
  // e.g. https://poe.ninja/poe2/economy/conquerorsofwraeclast/currency/divine-orb
  const poeNinjaUrl = `https://poe.ninja/${game}/economy/${currentLeague.poeNinjaLeague
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")}/${
    POE_NINJA_CATEGORY_SLUGS[investment.item.category] ??
    investment.item.category.toLowerCase().replace(/ /g, "-")
  }/${investment.item.detailsId}`;
  const { hoveredLeagueId } = useLeague();
  const leagueById = new Map(leagues.map((league) => [league.id, league]));

  // Falls back to the investment's own pair data if `pairs` is ever empty
  // (it shouldn't be — the ranked/pinned pair is always included — but this
  // keeps a backend/frontend mismatch from crashing the card).
  const pairs =
    investment.pairs.length > 0
      ? investment.pairs
      : [
          {
            pairId: investment.pairId,
            pairName: investment.pairName,
            pairImage: investment.pairImage,
            percentChange: investment.percentChange,
            leagueHistories: investment.leagueHistories,
          },
        ];

  // The backend only includes a synthetic "average" pair (see
  // MarketData::buildAveragePair) once there's more than one real pair to
  // average across — whenever it's there, it's the default view, ahead of
  // the ranked/pinned pair a single-pair item would otherwise default to.
  const defaultPairId = pairs.some((pair) => pair.pairId === "average")
    ? "average"
    : investment.pairId;

  // Which of investment.pairs' charts is currently shown — defaults to (and
  // resets back to, if a refetch swaps in a different item/pair for this
  // slot) defaultPairId above, never carried over across investments.
  const [activePairId, setActivePairId] = useState(defaultPairId);
  useEffect(() => {
    setActivePairId(defaultPairId);
  }, [investment.item.id, defaultPairId]);

  const activePair = pairs.find((pair) => pair.pairId === activePairId) ?? pairs[0];

  // For a pinned favorite, the pin's identity is `pinPairId` (the pairId it
  // was actually pinned under), not `pairId` — the backend can promote the
  // latter to a different pair that has current-league data (see
  // augmentWithLiveLeague) without that becoming a different favorite. A
  // best-investments card never has `pinPairId`, so this falls back to its
  // own current `pairId`, unchanged from before.
  const favoritePairId = investment.pinPairId ?? investment.pairId;

  return (
    <li className="best-investment-card">
      <FavoriteStar
        isFavorite={isFavorite(investment.item.id, favoritePairId)}
        onToggle={() =>
          onToggleFavorite({
            category: investment.item.category,
            itemId: investment.item.id,
            pairId: favoritePairId,
          })
        }
        itemName={investment.item.name}
      />
      <Tooltip
        tooltipClassName="item-info-tooltip"
        text={
          <>
            <div className="item-tooltip-name">{investment.item.name}</div>
            <div className="item-tooltip-category">
              {singularizeCategory(investment.item.category)}
            </div>
            {(() => {
              const problems = activePair.leagueStatuses?.filter(
                (leagueStatus) => leagueStatus.status !== "ok",
              );
              if (!problems || problems.length === 0) return null;

              // At most one message, ever — the single most useful thing
              // to say, not a list. 'ended' is the least alarming, most
              // useful explanation (the league is simply over, nothing to
              // do with this item), so it wins over the other two whenever
              // it applies to any league; failing that, a total absence of
              // data is more informative than a merely-thin one.
              const priority = ["ended", "no-data", "low-volume"] as const;
              const topProblem = priority
                .map((status) => problems.find((leagueStatus) => leagueStatus.status === status))
                .find((leagueStatus) => leagueStatus !== undefined);
              if (!topProblem) return null;

              const leagueName =
                leagueById.get(topProblem.leagueId)?.name ?? topProblem.leagueId;
              const message =
                topProblem.status === "ended"
                  ? `${leagueName} league has ended, so there's no trade data for ${investment.item.name}`
                  : topProblem.status === "no-data"
                    ? `No trade data for ${investment.item.name} in ${leagueName} league`
                    : `Not enough trades for ${investment.item.name} in the ${leagueName} league to pass the volume threshold`;
              return <div className="item-tooltip-error">{message}</div>;
            })()}
          </>
        }
      >
        <div className="best-investment-card-header">
          <img
            className="best-investment-image"
            src={getImageUrl(investment.item.image)}
            alt={investment.item.name}
          />
          <div className="best-investment-info">
            <a
              className="best-investment-name"
              href={poeNinjaUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {investment.item.name}
            </a>
            <span className="best-investment-category">
              {singularizeCategory(investment.item.category)}
            </span>
          </div>
        </div>
      </Tooltip>
      <InvestmentTrend
        leagueHistories={activePair.leagueHistories}
        pairName={activePair.pairName}
        pairImage={activePair.pairImage}
        averageCurrencyName={activePair.averageCurrencyName}
        averageCurrencyImage={activePair.averageCurrencyImage}
        currentDayOfLeague={currentDayOfLeague}
        daysBack={daysBack}
        daysForward={daysForward}
      />
      <div className="best-investment-versus-row">
        <span className="best-investment-versus">
          {activePair.pairImage && (
            <img
              className="best-investment-versus-icon"
              src={getImageUrl(activePair.pairImage)}
              alt=""
              aria-hidden="true"
            />
          )}
          <span className="best-investment-versus-name">{activePair.pairName}</span>
        </span>
        {pairs.length > 0 && (
          <div className="pair-switcher">
            {pairs.map((pair) => {
              // While the user is "focused" on one league (hovering its
              // badge or a point on its own line elsewhere on the page —
              // see LeagueContext's hoveredLeagueId), every button shows
              // that league's own change instead of the aggregate across
              // every selected league, so it stays consistent with
              // whatever line is currently highlighted on the chart.
              const displayedPercentChange =
                hoveredLeagueId !== null
                  ? getWindowPercentChangeForLeague(
                      pair.leagueHistories,
                      hoveredLeagueId,
                      currentDayOfLeague,
                      daysForward,
                    )
                  : pair.percentChange;

              // "Avg." is too terse for a tooltip on its own, and neither
              // it nor a real pair's own name says which league the shown
              // number is actually for — spell both out explicitly instead
              // of leaving it to be inferred from context.
              const currencyLabel =
                pair.pairId === "average"
                  ? `Average${pair.averageCurrencyName ? ` (in ${pair.averageCurrencyName})` : ""}`
                  : pair.pairName;
              const focusedLeague =
                hoveredLeagueId !== null ? leagueById.get(hoveredLeagueId) : undefined;
              const tooltipText = (
                <>
                  {currencyLabel},{" "}
                  {focusedLeague ? (
                    <span style={{ color: focusedLeague.color, fontWeight: 700 }}>
                      {focusedLeague.name}
                    </span>
                  ) : (
                    "average of all leagues"
                  )}
                </>
              );

              return (
                <Tooltip key={pair.pairId} text={tooltipText}>
                  <button
                    type="button"
                    aria-label={`Switch to ${currencyLabel}: ${formatPercentChange(displayedPercentChange)}`}
                    className={
                      pair.pairId === activePair.pairId
                        ? "pair-switcher-button pair-switcher-button-active"
                        : "pair-switcher-button"
                    }
                    onClick={() => setActivePairId(pair.pairId)}
                  >
                    {pair.pairImage ? (
                      <img
                        className="pair-switcher-button-icon"
                        src={getImageUrl(pair.pairImage)}
                        alt=""
                        aria-hidden="true"
                      />
                    ) : (
                      <span className="pair-switcher-button-name">{pair.pairName}</span>
                    )}
                    <span
                      className={`pair-switcher-button-change ${changeClass(displayedPercentChange)}`}
                    >
                      {formatPercentChange(displayedPercentChange)}
                    </span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
        )}
      </div>
    </li>
  );
}

export default InvestmentCard;
