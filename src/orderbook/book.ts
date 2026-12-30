export type Side = "bids" | "asks"

export interface Level {
  price: number
  qty: number
}

/** Both sides are sorted best price first: highest bid, lowest ask. */
export interface Book {
  bids: Level[]
  asks: Level[]
}

/** Index of the price in a sorted side, or where it should be inserted. */
const findIndex = (levels: Level[], price: number, side: Side) => {
  let low = 0
  let high = levels.length
  while (low < high) {
    const middle = (low + high) >> 1
    const current = levels[middle]!.price
    const isBetter = side === "bids" ? current > price : current < price
    if (isBetter) low = middle + 1
    else high = middle
  }
  return low
}

/**
 * Applies the exchange's changes, in order, to one side of the book.
 *
 * A quantity of 0 removes the price. The result is cut to the subscribed depth
 * because Kraken doesn't announce the removal of prices that fall outside it.
 */
export const applyChanges = (
  levels: Level[],
  changes: Level[],
  side: Side,
  depth: number
): Level[] => {
  const next = [...levels]
  for (const change of changes) {
    const index = findIndex(next, change.price, side)
    const exists = next[index]?.price === change.price
    if (change.qty > 0) next.splice(index, exists ? 1 : 0, change)
    else if (exists) next.splice(index, 1)
  }
  return next.slice(0, depth)
}
