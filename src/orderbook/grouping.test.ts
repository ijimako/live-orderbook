import { MARKETS } from "../markets"
import type { Level } from "./book"
import { addTotals, groupLevels } from "./grouping"

const levels = (...pairs: [number, number][]): Level[] =>
  pairs.map(([price, qty]) => ({ price, qty }))

describe("groupLevels", () => {
  it("adds up every price of a group, not only the last two", () => {
    const bids = levels([109, 1], [107, 2], [105, 3], [104, 4])
    expect(groupLevels(bids, "bids", 5, MARKETS.XBT)).toEqual(
      levels([105, 6], [100, 4])
    )
  })

  it("rounds bids down and asks up", () => {
    const same = levels([103, 1])
    expect(groupLevels(same, "bids", 5, MARKETS.XBT)[0]!.price).toBe(100)
    expect(groupLevels(same, "asks", 5, MARKETS.XBT)[0]!.price).toBe(105)
  })

  it("keeps a price that already sits on a group", () => {
    const same = levels([105, 1])
    expect(groupLevels(same, "bids", 5, MARKETS.XBT)).toEqual(same)
    expect(groupLevels(same, "asks", 5, MARKETS.XBT)).toEqual(same)
  })

  it("groups decimal prices without floating-point errors", () => {
    const asks = levels([1546.1, 1], [1546.3, 1], [1546.5, 1], [1546.6, 1])
    expect(groupLevels(asks, "asks", 0.5, MARKETS.ETH)).toEqual(
      levels([1546.5, 3], [1547, 1])
    )
  })

  it.each([MARKETS.XBT, MARKETS.ETH])(
    "leaves $label unchanged at its smallest group",
    (market) => {
      const bids = levels([1546, 1], [1545, 2], [1543, 3])
      expect(groupLevels(bids, "bids", market.groups[0], market)).toEqual(bids)
    }
  )

  it("offers only groups that are multiples of the price step", () => {
    for (const { groups, tickSize } of Object.values(MARKETS)) {
      for (const group of groups) {
        const ticks = group / tickSize
        expect(ticks).toBeCloseTo(Math.round(ticks), 9)
      }
    }
  })
})

describe("addTotals", () => {
  it("adds a running total and its share of the whole", () => {
    expect(addTotals(levels([100, 1], [99, 3]))).toEqual([
      { price: 100, qty: 1, total: 1, percent: 25 },
      { price: 99, qty: 3, total: 4, percent: 100 },
    ])
  })
})
