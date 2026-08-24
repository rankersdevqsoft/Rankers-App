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
  NOTIFICATION_RECEIVED, ACTIVITY_UPDATE_RECEIVED
} from "./ActionType";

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
  // General API loading
  loading: false,

  // Authentication loading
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
};

const reducer = (state = initialState, action) => {
  switch (action.type) {
    // ==========================
    // API REQUEST
    // ==========================
    case GET_DATA_FROM_SERVER_API_CALL: {
      const isUserMe = action.payload?.key === "userGetMe";

      return {
        ...state,

        // General loading sirf non-auth APIs ke liye
        loading: !isUserMe,

        // Auth loading sirf userGetMe ke liye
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

    // ==========================
    // API SUCCESS
    // ==========================
    case GET_DATA_FROM_SERVER_API_CALL_SUCCESS: {
      const isUserMe =
        action.payload?.existing_payload?.key === "userGetMe";

      return {
        ...state,

        loading: false,

        authLoading: isUserMe
          ? false
          : state.authLoading,

        isAuthenticated: isUserMe
          ? true
          : state.isAuthenticated,
        authUserType: isUserMe
          ? getAuthUserType(action.payload.server_res)
          : state.authUserType,

           user:isUserMe
        ? action.payload.server_res.data
        : state.user,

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

    // ==========================
    // API FAIL
    // ==========================
    case GET_DATA_FROM_SERVER_API_CALL_FAIL: {
      const isUserMe =
        action.payload?.existing_payload?.key === "userGetMe";

      return {
        ...state,

        loading: false,

        authLoading: isUserMe
          ? false
          : state.authLoading,

        isAuthenticated: isUserMe
          ? false
          : state.isAuthenticated,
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

    // ==========================
    // CLEAR API DATA
    // ==========================
    case CLEAR_DATA_BY_KEY:
      return {
        ...state,

        [action.payload?.key]: {},

        loading: false,
        isError: false,
        globalLoading: false,
      };

    // ==========================
    // LOGOUT
    // ==========================
    case LOG_OUT:
      return {
        ...initialState,
        theme: state.theme,
        authLoading: false,
        isAuthenticated: false,
        authUserType: null,
        user: null,
      };

    // ==========================
    // CLEAR ERROR
    // ==========================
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
        return {
          ...state,
          theme: action.payload,
        };

      case LOAD_THEME:
        return {
          ...state,
          theme: action.payload,
        };

       case NOTIFICATION_RECEIVED:
      return {
        ...state,
        notifications: [action.payload, ...state.notifications],
      };

    case ACTIVITY_UPDATE_RECEIVED:
      return {
        ...state,
        latestActivity: action.payload,
      };

    default:
      return state;
  }
};

export default reducer;