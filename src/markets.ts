export type MarketId = "XBT" | "ETH"

export interface Market {
  /** Kraken perpetual future streamed for this market. */
  symbol: string
  label: string
  /** Smallest price step on the exchange. */
  tickSize: number
  priceDecimals: number
  sizeDecimals: number
  /** Price groups offered to the user, each a multiple of tickSize. */
  groups: [number, number, number]
}

// Tick sizes and precisions come from
// https://futures.kraken.com/derivatives/api/v3/instruments
export const MARKETS: Record<MarketId, Market> = {
  XBT: {
    symbol: "PF_XBTUSD",
    label: "XBTUSD",
    tickSize: 1,
    priceDecimals: 0,
    sizeDecimals: 4,
    groups: [1, 5, 10],
  },
  ETH: {
    symbol: "PF_ETHUSD",
    label: "ETHUSD",
    tickSize: 0.1,
    priceDecimals: 1,
    sizeDecimals: 3,
    groups: [0.1, 0.5, 1],
  },
}
