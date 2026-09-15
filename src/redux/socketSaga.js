import { take, call, put, takeEvery, cancelled, cancel, fork, all } from "redux-saga/effects";
import { eventChannel } from "redux-saga";
import { connectSocket, getSocket, disconnectSocket, sendChatMessage } from "../socket/socketManager";
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SOCKET_CONNECT,
  SOCKET_DISCONNECT,
  SOCKET_EMIT,
  SOCKET_EVENT_RECEIVED,
  NOTIFICATION_RECEIVED,
  ACTIVITY_UPDATE_RECEIVED,
  LOG_OUT,
  CHAT_SEND_MESSAGE,             // 👈 naya
  CHAT_SEND_MESSAGE_SUCCESS,     // 👈 naya
  CHAT_SEND_MESSAGE_FAILURE,     // 👈 naya
  CHAT_NEW_MESSAGE_RECEIVED,     // 👈 naya
} from "./ActionType";

let socketTasks = []; // 👈 purana socketTask ki jagah array (web wale jaisa fix)

function createSocketChannel(socket) {
  return eventChannel((emit) => {
    const handler = (eventName, payload) => emit({ eventName, payload });
    socket.onAny(handler);
    return () => socket.offAny(handler);
  });
}

// 👇 naya — chat channel
function createChatChannel(socket) {
  return eventChannel((emit) => {
    const handler = (message) => emit(message);
    socket.on("chat:newMessage", handler);
    return () => socket.off("chat:newMessage", handler);
  });
}

function* watchChatMessages(socket) {
  const channel = yield call(createChatChannel, socket);
  while (true) {
    const message = yield take(channel);
    yield put({ type: CHAT_NEW_MESSAGE_RECEIVED, payload: message });
  }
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

function* handleConnect() {
  const token = yield call(AsyncStorage.getItem, 'accessToken');
  console.log("token.....", token);

  if (!token) {
    console.log("❌ No token available for socket connection");
    return;
  }

  if (socketTasks.length) {
    yield all(socketTasks.map((t) => cancel(t)));
    socketTasks = [];
  }

  const socket = connectSocket(token);

  socket.on("connect", () => console.log("✅ socket connected:", socket.id));
  socket.on("connect_error", (err) => console.log("❌ connect_error:", err.message));

  socketTasks = [
    yield fork(watchSocketEvents, socket),
    yield fork(watchChatMessages, socket), // 👈 naya
  ];
}

function* handleDisconnect() {
  if (socketTasks.length) {
    yield all(socketTasks.map((t) => cancel(t)));
    socketTasks = [];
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

// 👇 naya — message send handler (web wale jaisa)
function* handleSendChatMessage(action) {
  const { ticketId, text, tempId } = action.payload;
  const socket = getSocket();

  if (!socket?.connected) {
    yield put({ type: CHAT_SEND_MESSAGE_FAILURE, payload: { tempId, error: "Not connected" } });
    return;
  }

  try {
    const message = yield call(sendChatMessage, ticketId, text);
    yield put({ type: CHAT_SEND_MESSAGE_SUCCESS, payload: { tempId, message } });
  } catch (error) {
    yield put({ type: CHAT_SEND_MESSAGE_FAILURE, payload: { tempId, error } });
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

function* watchSendChatMessage() { // 👈 naya
  yield takeEvery(CHAT_SEND_MESSAGE, handleSendChatMessage);
}

export default function* socketRootSaga() {
  yield all([
    fork(watchSocketConnect),
    fork(watchSocketDisconnect),
    fork(watchSocketEmit),
    fork(watchSendChatMessage), // 👈 naya
  ]);
}