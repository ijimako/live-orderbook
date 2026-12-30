/** Stands in for the browser's WebSocket in the tests. */
export class FakeWebSocket {
  static readonly OPEN = 1
  static sockets: FakeWebSocket[] = []
  static get last() {
    return FakeWebSocket.sockets.at(-1)!
  }

  readyState = 0
  sent: { method: string; params?: { symbol: string[] } }[] = []
  onopen: (() => void) | null = null
  onclose: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null

  constructor() {
    FakeWebSocket.sockets.push(this)
  }

  /** What was asked of the exchange, such as "subscribe PF_XBTUSD". */
  get requests() {
    return this.sent.map(({ method, params }) =>
      [method, ...(params?.symbol ?? [])].join(" ")
    )
  }

  send(message: string) {
    this.sent.push(JSON.parse(message))
  }

  close() {
    this.readyState = 3
    this.onclose?.()
  }

  open() {
    this.readyState = 1
    this.onopen?.()
  }

  receive(message: object) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }

  receiveBook(
    type: "snapshot" | "update",
    symbol: string,
    bids: [number, number][],
    asks: [number, number][] = []
  ) {
    const toLevels = (pairs: [number, number][]) =>
      pairs.map(([price, qty]) => ({ price, qty }))
    this.receive({
      channel: "book",
      type,
      data: [{ symbol, bids: toLevels(bids), asks: toLevels(asks) }],
    })
  }
}
