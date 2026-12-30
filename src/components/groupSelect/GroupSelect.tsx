import { MARKETS } from "../../markets"
import { groupSelected } from "../../redux/slice"
import { useAppDispatch, useAppSelector } from "../../redux/store"
import "./GroupSelect.css"

const GroupSelect = () => {
  const dispatch = useAppDispatch()
  const market = useAppSelector((state) => state.market)
  const groupIndex = useAppSelector((state) => state.groupIndex)

  return (
    <label className="group-select">
      Group
      <select
        value={groupIndex}
        onChange={(event) => dispatch(groupSelected(Number(event.target.value)))}
      >
        {MARKETS[market].groups.map((group, index) => (
          <option key={group} value={index}>
            {group}
          </option>
        ))}
      </select>
    </label>
  )
}

export default GroupSelect
