import { BsArrowLeftRight, BsExclamationCircle, BsPlayCircle } from "react-icons/bs"
import { feedKilled, feedRestarted, marketToggled } from "../../redux/slice"
import { useAppDispatch, useAppSelector } from "../../redux/store"
import "./FeedControls.css"

const STATUS_LABELS = {
  connecting: "Connecting…",
  live: "Live",
  reconnecting: "Connection lost, reconnecting…",
  rejected: "Kraken refused this market",
  killed: "Feed stopped",
}

const FeedControls = () => {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.status)
  const isKilled = status === "killed"

  return (
    <footer className="feed-controls">
      <button className="toggle-feed" onClick={() => dispatch(marketToggled())}>
        <BsArrowLeftRight aria-hidden />
        Toggle Feed
      </button>
      <button
        className={isKilled ? "restart-feed" : "kill-feed"}
        onClick={() => dispatch(isKilled ? feedRestarted() : feedKilled())}
      >
        {isKilled ? <BsPlayCircle aria-hidden /> : <BsExclamationCircle aria-hidden />}
        {isKilled ? "Restart Feed" : "Kill Feed"}
      </button>
      <p className={`feed-status ${status}`} role="status">
        {STATUS_LABELS[status]}
      </p>
    </footer>
  )
}

export default FeedControls
