import { take, call, put, takeEvery, cancelled, cancel, fork, all, select } from "redux-saga/effects";
import { eventChannel } from "redux-saga";
import { connectSocket, getSocket, disconnectSocket } from "../socket/socketManager";
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SOCKET_CONNECT,
  SOCKET_DISCONNECT,
  SOCKET_EMIT,
  SOCKET_EVENT_RECEIVED,
  NOTIFICATION_RECEIVED,
  ACTIVITY_UPDATE_RECEIVED,
  LOG_OUT,
} from "./ActionType";
// ❌ useSelector aur useDispatch ko hata diya gaya hai kyunki ye yahan kaam nahi karte.

let socketTask = null;

function createSocketChannel(socket) {
  return eventChannel((emit) => {
    const handler = (eventName, payload) => emit({ eventName, payload });
    socket.onAny(handler);
    return () => socket.offAny(handler);
  });
}

function* watchSocketEvents(socket) {
  const channel = yield call(createSocketChannel, socket);
  try {
    while (true) {
      const { eventName, payload } = yield take(channel);
      yield put({ type: SOCKET_EVENT_RECEIVED, payload: { eventName, payload } });

      switch (eventName) {
        case "notification":
          yield put({ type: NOTIFICATION_RECEIVED, payload });
          break;
        case "activityUpdate":
          yield put({ type: ACTIVITY_UPDATE_RECEIVED, payload });
          break;
        default:
          break;
      }
    }
  } finally {
    if (yield cancelled()) channel.close();
  }
}

// 🟢 Selector function (Aap isko alag file me bhi rakh sakte hain)


function* handleConnect() {
  // ✅ useSelector ki jagah 'yield select()' ka use kiya gaya hai
   const token = yield call(AsyncStorage.getItem, 'accessToken');
   console.log("token.....", token  )

  if (!token) {
    console.log("❌ No token available for socket connection");
    return;
  }

  if (socketTask) {
    yield cancel(socketTask);
    socketTask = null;
  }

  const socket = connectSocket(token);

  socket.on("connect", () => console.log("✅ socket connected:", socket.id));
  socket.on("connect_error", (err) => console.log("❌ connect_error:", err.message) );

  socketTask = yield fork(watchSocketEvents, socket);
}

function* handleDisconnect() {
  if (socketTask) {
    yield cancel(socketTask);
    socketTask = null;
  }
  disconnectSocket();
}

function* handleEmit(action) {
  const { eventName, data } = action.payload;
  const socket = getSocket();
  if (socket?.connected) {
    socket.emit(eventName, data);
  } else {
    console.warn("Socket not connected, cannot emit:", eventName);
  }
}

function* watchSocketConnect() {
  yield takeEvery(SOCKET_CONNECT, handleConnect);
}

function* watchSocketDisconnect() {
  yield takeEvery([SOCKET_DISCONNECT, LOG_OUT], handleDisconnect);
}

function* watchSocketEmit() {
  yield takeEvery(SOCKET_EMIT, handleEmit);
}

export default function* socketRootSaga() {
  yield all([
    fork(watchSocketConnect),
    fork(watchSocketDisconnect),
    fork(watchSocketEmit),
  ]);
}