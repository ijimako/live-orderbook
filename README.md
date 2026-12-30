# Live Order Book

A live order book for Kraken's Bitcoin and Ether perpetual futures, streamed over WebSocket.

**[See it live](https://live-orderbook.vercel.app)**

![Order book with asks in red on the left, bids in green on the right, and depth bars behind them](docs/screenshot.png)

## What it does

- Shows the 20 best prices on each side, with sizes, running totals and depth bars.
- Merges prices into wider groups: 1, 5 or 10 for Bitcoin, and 0.1, 0.5 or 1 for Ether.
- **Toggle Feed** switches between Bitcoin (`XBTUSD`) and Ether (`ETHUSD`).
- **Kill Feed** closes the connection, and **Restart Feed** opens it again.
- Reconnects by itself when the connection drops, waiting longer after each failed attempt.
- Adapts to phones by stacking the two sides, with the best prices in the middle.

## How it works

Kraken sends one snapshot of the book, then only what changes, often hundreds of times per second.

1. [`services/webSocket.ts`](src/services/webSocket.ts) turns the WebSocket into a Redux Saga channel.
2. [`redux/sagas.ts`](src/redux/sagas.ts) runs the connection. It applies each change to a copy of the book in memory and updates the store at most four times per second, so the page isn't redrawn for every message.
3. [`orderbook/book.ts`](src/orderbook/book.ts) applies the changes, using a binary search to find each price.
4. [`orderbook/grouping.ts`](src/orderbook/grouping.ts) merges prices into groups. It counts in whole price steps to avoid floating-point errors.

Built with React, TypeScript, Redux Toolkit, Redux Saga and Vite, and tested with Vitest and Testing Library.

## Run it

You need Node.js 24 (24.15 or later). The feed is public, so there is no API key to set up.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app on http://localhost:5173 |
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code with ESLint |
| `npm run build` | Checks the types and builds the app into `build` |
| `npm run preview` | Serves the built app |

The data comes from Kraken's [WebSocket API](https://docs.kraken.com/exchange/api-reference/unified-ws/book). This project isn't affiliated with Kraken.
