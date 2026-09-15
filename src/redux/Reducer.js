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

const upsertMessage = (list = [], message, matchKey = "_id") => { // 👈 naya
  const idx = list.findIndex((m) => m[matchKey] === message[matchKey]);
  if (idx === -1) return [...list, message];
  const clone = [...list];
  clone[idx] = message;
  return clone;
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
      const isUserMe = action.payload?.existing_payload?.key === "userGetMe";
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
        [action.payload.existing_payload?.key]: {
          loading: false,
          inError: false,
          response: action.payload.server_res,
          error: {},
        },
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
      const ticketId = message.ticketId;
      if (message.sender === state.user?._id) return state; // dedupe khud ka bheja message

      const existing = state.messagesByTicket[ticketId] || [];
      return {
        ...state,
        lastChatMessage: message,
        messagesByTicket: {
          ...state.messagesByTicket,
          [ticketId]: upsertMessage(existing, message),
        },
      };
    }

    default:
      return state;
  }
};

export default reducer;