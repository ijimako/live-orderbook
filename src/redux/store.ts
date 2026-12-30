import { configureStore } from "@reduxjs/toolkit"
import { useDispatch, useSelector } from "react-redux"
import createSagaMiddleware from "redux-saga"
import feedSaga from "./sagas"
import reducer, { type AppState } from "./slice"

export const createAppStore = (preloadedState?: AppState) => {
  const sagaMiddleware = createSagaMiddleware()
  const store = configureStore({
    reducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: false }).concat(sagaMiddleware),
  })

  return { store, startFeed: () => sagaMiddleware.run(feedSaga) }
}

type AppStore = ReturnType<typeof createAppStore>["store"]

export const useAppDispatch = useDispatch.withTypes<AppStore["dispatch"]>()
export const useAppSelector = useSelector.withTypes<AppState>()
