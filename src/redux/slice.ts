import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { MarketId } from "../markets"
import type { Book } from "../orderbook/book"

export type FeedStatus =
  | "connecting"
  | "live"
  | "reconnecting"
  | "rejected"
  | "killed"

export interface AppState {
  market: MarketId
  /** Position in the market's list of price groups, kept when switching. */
  groupIndex: number
  status: FeedStatus
  /** Null until the first snapshot of the selected market arrives. */
  book: Book | null
}

export const initialState: AppState = {
  market: "XBT",
  groupIndex: 0,
  status: "connecting",
  book: null,
}

const slice = createSlice({
  name: "orderbook",
  initialState,
  reducers: {
    // Sent by the interface
    marketToggled: (state) => {
      state.market = state.market === "XBT" ? "ETH" : "XBT"
      state.book = null
      if (state.status !== "killed") state.status = "connecting"
    },
    groupSelected: (state, { payload }: PayloadAction<number>) => {
      state.groupIndex = payload
    },
    feedKilled: (state) => {
      state.status = "killed"
    },
    feedRestarted: (state) => {
      state.status = "connecting"
    },
    // Sent by the feed saga
    bookReceived: (state, { payload }: PayloadAction<Book>) => {
      state.book = payload
      state.status = "live"
    },
    connectionLost: (state) => {
      state.status = "reconnecting"
    },
    subscriptionRejected: (state) => {
      state.status = "rejected"
    },
  },
})

export const {
  marketToggled,
  groupSelected,
  feedKilled,
  feedRestarted,
  bookReceived,
  connectionLost,
  subscriptionRejected,
} = slice.actions

export default slice.reducer
