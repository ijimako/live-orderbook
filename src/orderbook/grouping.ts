import type { Market } from "../markets"
import type { Level, Side } from "./book"

export interface Row extends Level {
  /** Quantity available from the best price down to this row. */
  total: number
  /** The running total as a percentage of all the rows shown. */
  percent: number
}

/**
 * Merges prices into groups. Bids round down and asks round up, so a group
 * never shows a better price than the orders inside it.
 *
 * Prices are compared as whole numbers of ticks, because decimals such as
 * 0.1 + 0.2 don't add up exactly in floating point.
 */
export const groupLevels = (
  levels: Level[],
  side: Side,
  group: number,
  { tickSize, priceDecimals }: Pick<Market, "tickSize" | "priceDecimals">
): Level[] => {
  const ticksPerGroup = Math.round(group / tickSize)
  const round = side === "bids" ? Math.floor : Math.ceil
  const grouped: Level[] = []

  for (const { price, qty } of levels) {
    const ticks = Math.round(price / tickSize)
    const groupTicks = round(ticks / ticksPerGroup) * ticksPerGroup
    const groupPrice = Number((groupTicks * tickSize).toFixed(priceDecimals))
    const last = grouped.at(-1)
    if (last?.price === groupPrice) last.qty += qty
    else grouped.push({ price: groupPrice, qty })
  }

  return grouped
}

export const addTotals = (levels: Level[]): Row[] => {
  const sum = levels.reduce((total, { qty }) => total + qty, 0)
  let total = 0
  return levels.map((level) => {
    total += level.qty
    return { ...level, total, percent: (total / sum) * 100 }
  })
}
