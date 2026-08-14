import {configureStore} from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';

import rootReducer from './rootReducer';
import rootSaga from './Saga';

const sagaMiddleware = createSagaMiddleware();

const Store = configureStore({
  reducer: rootReducer,

  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      immutableCheck: false,
      serializableCheck: false,
    }).concat(sagaMiddleware),

  devTools: __DEV__,
});

sagaMiddleware.run(rootSaga);

export default Store;