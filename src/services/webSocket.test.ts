import { parseMessage } from "./webSocket"

const parse = (message: object) => parseMessage(JSON.stringify(message))

describe("parseMessage", () => {
  it("reads a book message", () => {
    const bids = [{ price: 48363, qty: 0.0103 }]
    expect(
      parse({
        channel: "book",
        type: "snapshot",
        data: [{ symbol: "PF_XBTUSD", bids, asks: [], checksum: 1 }],
      })
    ).toEqual({ type: "snapshot", symbol: "PF_XBTUSD", bids, asks: [] })
  })

  it("reports a refused subscription", () => {
    expect(
      parse({ method: "subscribe", success: false, error: "Unknown symbol" })
    ).toEqual({ type: "rejected", reason: "Unknown symbol" })
  })

  it.each([
    { channel: "heartbeat" },
    { channel: "status", type: "update", data: [{}] },
    { method: "pong" },
    { method: "subscribe", success: true },
    { method: "unsubscribe", success: true },
  ])("ignores %o", (message) => {
    expect(parse(message)).toBeNull()
  })
})
