import { applyChanges, type Level } from "./book"

const level = (price: number, qty = 1): Level => ({ price, qty })
const prices = (levels: Level[]) => levels.map(({ price }) => price)

describe("applyChanges", () => {
  it("replaces the quantity of a known price", () => {
    const bids = [level(102), level(101), level(100)]
    expect(applyChanges(bids, [level(101, 5)], "bids", 10)).toEqual([
      level(102),
      level(101, 5),
      level(100),
    ])
  })

  it("adds a new price at its place, best, middle or worst", () => {
    const bids = [level(104), level(102)]
    const asks = [level(102), level(104)]
    const changes = [level(105), level(103), level(101)]
    expect(prices(applyChanges(bids, changes, "bids", 10))).toEqual([
      105, 104, 103, 102, 101,
    ])
    expect(prices(applyChanges(asks, changes, "asks", 10))).toEqual([
      101, 102, 103, 104, 105,
    ])
  })

  it("removes neighbouring prices whose quantity drops to 0", () => {
    const asks = [level(100), level(101), level(102), level(103)]
    const changes = [level(101, 0), level(102, 0)]
    expect(prices(applyChanges(asks, changes, "asks", 10))).toEqual([100, 103])
  })

  it("ignores the removal of an unknown price", () => {
    const asks = [level(100)]
    expect(applyChanges(asks, [level(99, 0)], "asks", 10)).toEqual(asks)
  })

  it("applies several changes to the same price in order", () => {
    const changes = [level(100, 0), level(100, 7)]
    expect(applyChanges([level(100)], changes, "bids", 10)).toEqual([
      level(100, 7),
    ])
  })

  it("drops the worst price beyond the subscribed depth", () => {
    const bids = [level(102), level(101)]
    expect(prices(applyChanges(bids, [level(103)], "bids", 2))).toEqual([
      103, 102,
    ])
  })

  it("leaves the previous book untouched", () => {
    const bids = [level(100)]
    applyChanges(bids, [level(101), level(100, 0)], "bids", 10)
    expect(bids).toEqual([level(100)])
  })
})
