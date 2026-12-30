import { FakeWebSocket } from "../fakeWebSocket"
import { feedKilled, feedRestarted, marketToggled } from "./slice"
import { createAppStore } from "./store"

const start = () => {
  const { store, startFeed } = createAppStore()
  const task = startFeed()
  onTestFinished(() => task.cancel())
  return store
}

const startLive = () => {
  const store = start()
  FakeWebSocket.last.open()
  FakeWebSocket.last.receiveBook("snapshot", "PF_XBTUSD", [[100, 1]], [[101, 1]])
  return store
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal("WebSocket", FakeWebSocket)
  FakeWebSocket.sockets = []
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("feed saga", () => {
  it("subscribes once connected and shows the snapshot at once", () => {
    const store = startLive()
    expect(FakeWebSocket.last.requests).toEqual(["subscribe PF_XBTUSD"])
    expect(store.getState()).toMatchObject({
      status: "live",
      book: { bids: [{ price: 100, qty: 1 }], asks: [{ price: 101, qty: 1 }] },
    })
  })

  it("gathers changes and updates the store a few times per second", async () => {
    const store = startLive()
    let refreshes = 0
    store.subscribe(() => refreshes++)
    for (let qty = 1; qty <= 200; qty++) {
      FakeWebSocket.last.receiveBook("update", "PF_XBTUSD", [[99, qty]])
    }
    expect(refreshes).toBe(0)

    await vi.advanceTimersByTimeAsync(1000)
    expect(refreshes).toBe(1)
    expect(store.getState().book?.bids).toEqual([
      { price: 100, qty: 1 },
      { price: 99, qty: 200 },
    ])
  })

  it("switches market and ignores late changes to the previous one", async () => {
    const store = startLive()
    const socket = FakeWebSocket.last
    store.dispatch(marketToggled())
    expect(socket.requests.slice(1)).toEqual([
      "unsubscribe PF_XBTUSD",
      "subscribe PF_ETHUSD",
    ])

    socket.receiveBook("update", "PF_XBTUSD", [[99, 5]])
    await vi.advanceTimersByTimeAsync(1000)
    expect(store.getState().book).toBeNull()

    socket.receiveBook("snapshot", "PF_ETHUSD", [[1546.1, 3]])
    expect(store.getState().book?.bids).toEqual([{ price: 1546.1, qty: 3 }])
  })

  it("subscribes to the right market when switched before connecting", () => {
    const store = start()
    store.dispatch(marketToggled())
    FakeWebSocket.last.open()
    expect(FakeWebSocket.last.requests).toEqual(["subscribe PF_ETHUSD"])
  })

  it("reconnects after a lost connection, waiting longer each time", async () => {
    const store = startLive()
    FakeWebSocket.last.close()
    expect(store.getState().status).toBe("reconnecting")
    expect(FakeWebSocket.sockets).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(1000)
    expect(FakeWebSocket.sockets).toHaveLength(2)

    FakeWebSocket.last.close()
    await vi.advanceTimersByTimeAsync(1000)
    expect(FakeWebSocket.sockets).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(1000)
    expect(FakeWebSocket.sockets).toHaveLength(3)
  })

  it("stays disconnected when killed, until restarted", async () => {
    const store = startLive()
    store.dispatch(feedKilled())
    expect(FakeWebSocket.last.readyState).toBe(3)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(FakeWebSocket.sockets).toHaveLength(1)
    expect(store.getState().status).toBe("killed")

    store.dispatch(feedRestarted())
    expect(FakeWebSocket.sockets).toHaveLength(2)
  })

  it("can be killed while waiting to reconnect", async () => {
    const store = startLive()
    FakeWebSocket.last.close()
    store.dispatch(feedKilled())
    await vi.advanceTimersByTimeAsync(60_000)
    expect(FakeWebSocket.sockets).toHaveLength(1)
  })

  it("reports a market the exchange refuses", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const store = start()
    FakeWebSocket.last.open()
    FakeWebSocket.last.receive({
      method: "subscribe",
      success: false,
      error: "Unknown symbol",
    })
    expect(store.getState().status).toBe("rejected")
  })

  it("pings, so that Kraken keeps a quiet connection open", async () => {
    startLive()
    await vi.advanceTimersByTimeAsync(30_000)
    expect(FakeWebSocket.last.requests).toContain("ping")
  })
})
