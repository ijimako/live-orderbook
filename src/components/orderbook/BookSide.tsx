import type { CSSProperties } from "react"
import type { Market } from "../../markets"
import type { Level, Side } from "../../orderbook/book"
import { addTotals, groupLevels } from "../../orderbook/grouping"

const ROWS = 20

interface Props {
  side: Side
  levels: Level[]
  group: number
  market: Market
}

const formatter = (decimals: number) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

const BookSide = ({ side, levels, group, market }: Props) => {
  const rows = addTotals(groupLevels(levels, side, group, market).slice(0, ROWS))
  const price = formatter(market.priceDecimals)
  const size = formatter(market.sizeDecimals)

  return (
    <table className={side} aria-label={side === "bids" ? "Bids" : "Asks"}>
      <thead>
        <tr>
          <th scope="col">Price</th>
          <th scope="col">Size</th>
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.price}
            style={{ "--percent": `${row.percent}%` } as CSSProperties}
          >
            <td className="price">{price.format(row.price)}</td>
            <td>{size.format(row.qty)}</td>
            <td>{size.format(row.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default BookSide
