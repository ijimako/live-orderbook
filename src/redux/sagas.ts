import { END, type EventChannel, type Task } from "redux-saga"
import {
  call,
  cancel,
  delay,
  fork,
  put,
  race,
  select,
  take,
  takeMaybe,
} from "redux-saga/effects"
import { MARKETS } from "../markets"
import { applyChanges, type Book } from "../orderbook/book"
import {
  BOOK_DEPTH,
  createFeedChannel,
  openSocket,
  ping,
  subscribe,
  unsubscribe,
  type FeedEvent,
} from "../services/webSocket"
import {
  bookReceived,
  connectionLost,
  feedKilled,
  feedRestarted,
  marketToggled,
  subscriptionRejected,
  type AppState,
} from "./slice"

/** The feed sends hundreds of changes per second; the screen needs a few. */
const REFRESH_MS = 250
/** Kraken closes connections that stay silent for 60 seconds. */
const PING_MS = 30_000
const FIRST_RETRY_MS = 1_000
const LONGEST_RETRY_MS = 30_000

/** The live copy of the book, kept outside the store between two refreshes. */
interface Session {
  symbol: string
  book: Book | null
  hasChanged: boolean
}

const selectSymbol = ({ market }: AppState) => MARKETS[market].symbol

function* refreshStore(session: Session) {
  while (true) {
    yield delay(REFRESH_MS)
    if (session.book && session.hasChanged) {
      session.hasChanged = false
      yield put(bookReceived(session.book))
    }
  }
}

function* keepAlive(socket: WebSocket) {
  while (true) {
    yield delay(PING_MS)
    yield call(ping, socket)
  }
}

function* followSelectedMarket(socket: WebSocket, session: Session) {
  while (true) {
    yield take(marketToggled)
    yield call(unsubscribe, socket, session.symbol)
    session.symbol = yield select(selectSymbol)
    session.book = null
    yield call(subscribe, socket, session.symbol)
  }
}

function* handleEvent(event: FeedEvent, socket: WebSocket, session: Session) {
  if (event.type === "open") {
    yield call(subscribe, socket, session.symbol)
    return
  }
  if (event.type === "rejected") {
    console.error(`Kraken rejected the subscription: ${event.reason}`)
    yield put(subscriptionRejected())
    return
  }

  // Changes to the previous market can still arrive just after switching.
  if (event.symbol !== session.symbol) return

  if (event.type === "snapshot") {
    session.book = { bids: event.bids, asks: event.asks }
    session.hasChanged = false
    yield put(bookReceived(session.book))
  } else if (session.book) {
    session.book = {
      bids: applyChanges(session.book.bids, event.bids, "bids", BOOK_DEPTH),
      asks: applyChanges(session.book.asks, event.asks, "asks", BOOK_DEPTH),
    }
    session.hasChanged = true
  }
}

/** Runs one connection until it closes. Returns whether it delivered a book. */
export function* runConnection() {
  const socket: WebSocket = yield call(openSocket)
  const channel: EventChannel<FeedEvent> = yield call(createFeedChannel, socket)
  const session: Session = {
    symbol: yield select(selectSymbol),
    book: null,
    hasChanged: false,
  }
  const helpers: Task[] = [
    yield fork(refreshStore, session),
    yield fork(keepAlive, socket),
    yield fork(followSelectedMarket, socket, session),
  ]
  let hasDelivered = false

  try {
    while (true) {
      const event: FeedEvent | END = yield takeMaybe(channel)
      if (event.type === END.type) return hasDelivered
      yield call(handleEvent, event as FeedEvent, socket, session)
      hasDelivered ||= session.book !== null
    }
  } finally {
    channel.close()
    yield cancel(helpers)
  }
}

/** Reconnects with a growing delay, so an outage doesn't get the IP banned. */
function* stayConnected() {
  let retryMs = FIRST_RETRY_MS
  while (true) {
    const hasDelivered: boolean = yield call(runConnection)
    if (hasDelivered) retryMs = FIRST_RETRY_MS
    yield put(connectionLost())
    yield delay(retryMs)
    retryMs = Math.min(retryMs * 2, LONGEST_RETRY_MS)
  }
}

export default function* feedSaga() {
  while (true) {
    yield race([call(stayConnected), take(feedKilled)])
    yield take(feedRestarted)
  }
}
