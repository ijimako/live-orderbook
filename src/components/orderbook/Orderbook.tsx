import { AiOutlineLoading3Quarters } from "react-icons/ai"
import { MARKETS } from "../../markets"
import { useAppSelector } from "../../redux/store"
import BookSide from "./BookSide"
import "./Orderbook.css"

const Orderbook = () => {
  const book = useAppSelector((state) => state.book)
  const status = useAppSelector((state) => state.status)
  const market = MARKETS[useAppSelector((state) => state.market)]
  const group = market.groups[useAppSelector((state) => state.groupIndex)]!

  if (!book) {
    const isWaiting = status === "connecting" || status === "reconnecting"
    return (
      <div className="orderbook">
        {isWaiting ? (
          <AiOutlineLoading3Quarters className="spinner" aria-label="Loading" />
        ) : (
          <p className="no-data">No live data for this market</p>
        )}
      </div>
    )
  }

  return (
    <div className="orderbook">
      <BookSide side="asks" levels={book.asks} group={group} market={market} />
      <BookSide side="bids" levels={book.bids} group={group} market={market} />
    </div>
  )
}

export default Orderbook
