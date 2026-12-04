import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GET_DATA_FROM_SERVER_API_CALL,
  GET_DATA_FROM_SERVER_API_CALL_SUCCESS,
  GET_DATA_FROM_SERVER_API_CALL_FAIL,
  LOG_OUT,
  CLEAR_DATA_BY_KEY,
  IS_ERROR_CLEAR,
  SET_THEME,
  LOAD_THEME,
  NOTIFICATION_RECEIVED,
  ACTIVITY_UPDATE_RECEIVED,
  ADD_OPTIMISTIC_MESSAGE,       // 👈 naya
  CHAT_SEND_MESSAGE_SUCCESS,    // 👈 naya
  CHAT_SEND_MESSAGE_FAILURE,    // 👈 naya
  CHAT_NEW_MESSAGE_RECEIVED,    // 👈 naya
} from "./ActionType";

const upsertMessage = (list = [], message, matchKey = "_id") => {
  const msgId = String(message[matchKey] || message.id || "");
  const idx = list.findIndex((m) => String(m[matchKey] || m.id || "") === msgId);
  if (idx !== -1) {
    const clone = [...list];
    clone[idx] = { ...clone[idx], ...message, status: "sent" };
    return clone;
  }
  const pendingIdx = list.findIndex((m) => {
    const isTemp = m.status === "pending" || String(m[matchKey] || "").startsWith("temp_");
    return isTemp && m.text === message.text;
  });
  if (pendingIdx !== -1) {
    const clone = [...list];
    clone[pendingIdx] = { ...message, status: "sent" };
    return clone;
  }
  return [...list, { ...message, status: "sent" }];
};

const getAuthUserType = (response) => {
  const data = response?.data || response || {};
  return (
    data?.accountType ||
    data?.role ||
    data?.userType ||
    data?.type ||
    null
  );
};

const initialState = {
  loading: false,
  authLoading: false,
  isAuthenticated: false,
  authUserType: null,
  theme: AsyncStorage.getItem("appTheme") || "light",
  isError: false,
  globleMessage: "",
  apiResponses: {},
  globalLoading: false,
  currentLocation: {},
  onlineDrivers: [],
  user: null,
  notifications: [],
  latestActivity: null,
  messagesByTicket: {}, // 👈 naya
};

const reducer = (state = initialState, action) => {
  switch (action.type) {
    case GET_DATA_FROM_SERVER_API_CALL: {
      const isUserMe = action.payload?.key === "userGetMe";
      return {
        ...state,
        loading: !isUserMe,
        authLoading: isUserMe ? true : state.authLoading,
        isError: false,
        [action.payload?.key]: {
          loading: true,
          inError: false,
          response: {},
          error: {},
        },
      };
    }

    case GET_DATA_FROM_SERVER_API_CALL_SUCCESS: {
      const existingPayload = action.payload?.existing_payload || {};
      const key = existingPayload?.key;
      const isUserMe = key === "userGetMe";
      const shouldSkipStore = Boolean(existingPayload?.skipReduxStore);
      return {
        ...state,
        loading: false,
        authLoading: isUserMe ? false : state.authLoading,
        isAuthenticated: isUserMe ? true : state.isAuthenticated,
        authUserType: isUserMe
          ? getAuthUserType(action.payload.server_res)
          : state.authUserType,
        user: isUserMe ? action.payload.server_res.data : state.user,
        isError: false,
        globalLoading: false,
        globleMessage: "",
        ...(key && !shouldSkipStore
          ? {
              [key]: {
                loading: false,
                inError: false,
                response: action.payload.server_res,
                error: {},
              },
            }
          : {}),
      };
    }

    case GET_DATA_FROM_SERVER_API_CALL_FAIL: {
      const isUserMe = action.payload?.existing_payload?.key === "userGetMe";
      return {
        ...state,
        loading: false,
        authLoading: isUserMe ? false : state.authLoading,
        isAuthenticated: isUserMe ? false : state.isAuthenticated,
        authUserType: isUserMe ? null : state.authUserType,
        isError: true,
        globalLoading: false,
        globleMessage: action.payload.server_res,
        [action.payload?.existing_payload?.key]: {
          loading: false,
          inError: true,
          response: {},
          error: action.payload.server_res,
        },
      };
    }

    case CLEAR_DATA_BY_KEY:
      return {
        ...state,
        [action.payload?.key]: {},
        loading: false,
        isError: false,
        globalLoading: false,
      };

    case LOG_OUT:
      return {
        ...initialState,
        theme: state.theme,
        authLoading: false,
        isAuthenticated: false,
        authUserType: null,
        user: null,
      };

    case IS_ERROR_CLEAR:
      return {
        ...state,
        globleMessage: "",
        isError: false,
      };

    case "RESET_AUTH":
      return {
        ...state,
        isAuthenticated: false,
        authUserType: null,
        user: null,
      };

    case SET_THEME:
      return { ...state, theme: action.payload };

    case LOAD_THEME:
      return { ...state, theme: action.payload };

    case NOTIFICATION_RECEIVED:
      return {
        ...state,
        notifications: [action.payload, ...state.notifications],
      };

    case ACTIVITY_UPDATE_RECEIVED:
      return { ...state, latestActivity: action.payload };

    // ==========================
    // CHAT: optimistic message add
    // ==========================
    case ADD_OPTIMISTIC_MESSAGE: {
      const { ticketId, tempId, text, senderType } = action.payload;
      const optimisticMsg = {
        _id: tempId,
        ticketId,
        text,
        senderType,
        sender: state.user?._id,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      return {
        ...state,
        messagesByTicket: {
          ...state.messagesByTicket,
          [ticketId]: [...(state.messagesByTicket[ticketId] || []), optimisticMsg],
        },
      };
    }

    // ==========================
    // CHAT: ack aa gaya — tempId ko real message se replace karo
    // ==========================
    case CHAT_SEND_MESSAGE_SUCCESS: {
      const { tempId, message } = action.payload;
      const ticketId = message.ticketId;
      const existing = state.messagesByTicket[ticketId] || [];
      return {
        ...state,
        messagesByTicket: {
          ...state.messagesByTicket,
          [ticketId]: existing.map((m) => (m._id === tempId ? { ...message, status: "sent" } : m)),
        },
      };
    }

    // ==========================
    // CHAT: send fail hua
    // ==========================
    case CHAT_SEND_MESSAGE_FAILURE: {
      const { tempId, ticketId } = action.payload;
      const existing = state.messagesByTicket[ticketId] || [];
      return {
        ...state,
        messagesByTicket: {
          ...state.messagesByTicket,
          [ticketId]: existing.map((m) => (m._id === tempId ? { ...m, status: "failed" } : m)),
        },
      };
    }

    // ==========================
    // CHAT: realtime message dusre se aaya
    // ==========================
    case CHAT_NEW_MESSAGE_RECEIVED: {
      const message = action.payload;
      const ticketId =
        typeof message.ticketId === "object"
          ? message.ticketId?._id || message.ticketId?.id
          : message.ticketId;
      const senderId =
        typeof message.sender === "object"
          ? message.sender?._id || message.sender?.id
          : message.sender;

      const isSenderUser =
        (state.user?._id && String(senderId) === String(state.user._id)) ||
        message.senderType === "user";

      if (isSenderUser) return state; // dedupe khud ka bheja message

      const ticketKey = String(ticketId || "");
      const existing = state.messagesByTicket[ticketKey] || [];
      return {
        ...state,
        lastChatMessage: message,
        messagesByTicket: {
          ...state.messagesByTicket,
          [ticketKey]: upsertMessage(existing, message),
        },
      };
    }

    default:
      return state;
  }
};

export default reducer;