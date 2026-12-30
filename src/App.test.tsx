import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Provider } from "react-redux"
import App from "./App"
import { initialState, type AppState } from "./redux/slice"
import { createAppStore } from "./redux/store"

const book = {
  bids: [
    { price: 48363, qty: 0.0001 },
    { price: 48362, qty: 1.5 },
    { price: 48359, qty: 2 },
  ],
  asks: [{ price: 48364, qty: 0.25 }],
}

const renderApp = (state: Partial<AppState> = {}) => {
  const { store } = createAppStore({ ...initialState, ...state })
  render(
    <Provider store={store}>
      <App />
    </Provider>
  )
}

const cellsOf = (table: string) =>
  within(screen.getByRole("table", { name: table }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent))

describe("App", () => {
  it("shows a loading state until the first data arrives", () => {
    renderApp()
    expect(screen.getByRole("heading", { name: "Order Book" })).toBeVisible()
    expect(screen.getByLabelText("Loading")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("Connecting")
  })

  it("lists prices, sizes and running totals", () => {
    renderApp({ book, status: "live" })
    expect(cellsOf("Bids")).toEqual([
      ["48,363", "0.0001", "0.0001"],
      ["48,362", "1.5000", "1.5001"],
      ["48,359", "2.0000", "3.5001"],
    ])
    expect(cellsOf("Asks")).toEqual([["48,364", "0.2500", "0.2500"]])
  })

  it("merges prices when a wider group is chosen", async () => {
    renderApp({ book, status: "live" })
    await userEvent.selectOptions(screen.getByLabelText("Group"), "5")
    expect(cellsOf("Bids")).toEqual([
      ["48,360", "1.5001", "1.5001"],
      ["48,355", "2.0000", "3.5001"],
    ])
    expect(cellsOf("Asks")).toEqual([["48,365", "0.2500", "0.2500"]])
  })

  it("switches market and offers that market's groups", async () => {
    renderApp({ book, status: "live" })
    await userEvent.click(screen.getByRole("button", { name: "Toggle Feed" }))
    expect(screen.getByText("ETHUSD")).toBeVisible()
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["0.1", "0.5", "1"])
  })

  it("kills and restarts the feed, keeping the last data on screen", async () => {
    renderApp({ book, status: "live" })
    await userEvent.click(screen.getByRole("button", { name: "Kill Feed" }))
    expect(screen.getByRole("status")).toHaveTextContent("Feed stopped")
    expect(cellsOf("Asks")).toHaveLength(1)
    await userEvent.click(screen.getByRole("button", { name: "Restart Feed" }))
    expect(screen.getByRole("status")).toHaveTextContent("Connecting")
  })

  it("says so instead of loading forever when there is no data to wait for", () => {
    renderApp({ status: "rejected" })
    expect(screen.queryByLabelText("Loading")).not.toBeInTheDocument()
    expect(screen.getByText("No live data for this market")).toBeVisible()
  })
})
