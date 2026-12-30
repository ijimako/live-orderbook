import { buffers, END, eventChannel } from "redux-saga"
import type { Level } from "../orderbook/book"

// https://docs.kraken.com/exchange/api-reference/unified-ws/book
const FEED_URL = "wss://uws.kraken.com/v2/public"

/** Prices requested per side: enough to fill the table at the widest group. */
export const BOOK_DEPTH = 500

export type FeedEvent =
  | { type: "open" }
  | { type: "rejected"; reason: string }
  | {
      type: "snapshot" | "update"
      symbol: string
      bids: Level[]
      asks: Level[]
    }

interface BookMessage {
  channel: "book"
  type: "snapshot" | "update"
  data: [{ symbol: string; bids: Level[]; asks: Level[] }]
}

interface SubscribeReply {
  method: "subscribe"
  success: boolean
  error?: string
}

type KrakenMessage = BookMessage | SubscribeReply | { channel?: string; method?: string }

const isBook = (message: KrakenMessage): message is BookMessage =>
  "channel" in message && message.channel === "book"

const isSubscribeReply = (message: KrakenMessage): message is SubscribeReply =>
  "method" in message && message.method === "subscribe"

/** Keeps the messages the app needs; heartbeats, pongs and the rest give null. */
export const parseMessage = (raw: string): FeedEvent | null => {
  const message = JSON.parse(raw) as KrakenMessage
  if (isBook(message)) {
    const { symbol, bids, asks } = message.data[0]
    return { type: message.type, symbol, bids, asks }
  }
  if (isSubscribeReply(message) && !message.success) {
    return { type: "rejected", reason: message.error ?? "Unknown reason" }
  }
  return null
}

const send = (socket: WebSocket, message: object) => {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
}

const bookParams = (symbol: string) => ({
  channel: "book",
  asset_class: "derivatives",
  symbol: [symbol],
  depth: BOOK_DEPTH,
})

export const subscribe = (socket: WebSocket, symbol: string) =>
  send(socket, { method: "subscribe", params: bookParams(symbol) })

export const unsubscribe = (socket: WebSocket, symbol: string) =>
  send(socket, { method: "unsubscribe", params: bookParams(symbol) })

export const ping = (socket: WebSocket) => send(socket, { method: "ping" })

export const openSocket = () => new WebSocket(FEED_URL)

/** Turns a socket into a saga channel. Closing the channel closes the socket. */
export const createFeedChannel = (socket: WebSocket) =>
  eventChannel<FeedEvent>((emit) => {
    socket.onopen = () => emit({ type: "open" })
    socket.onmessage = ({ data }: MessageEvent<string>) => {
      const event = parseMessage(data)
      if (event) emit(event)
    }
    // A browser always follows a socket error with a close event.
    socket.onclose = () => emit(END)

    return () => {
      socket.onopen = null
      socket.onmessage = null
      socket.onclose = null
      socket.close()
    }
  }, buffers.expanding())
