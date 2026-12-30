import FeedControls from "./components/feedControls/FeedControls"
import GroupSelect from "./components/groupSelect/GroupSelect"
import Orderbook from "./components/orderbook/Orderbook"
import { MARKETS } from "./markets"
import { useAppSelector } from "./redux/store"
import "./App.css"

const App = () => {
  const market = useAppSelector((state) => state.market)

  return (
    <main className="app">
      <div className="orderbook-container">
        <header className="orderbook-header">
          <h1>Order Book</h1>
          <span className="market-name">{MARKETS[market].label}</span>
          <GroupSelect />
        </header>
        <Orderbook />
        <FeedControls />
      </div>
    </main>
  )
}

export default App
