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
 SOCKET_CONNECT,
  SOCKET_DISCONNECT,
  SOCKET_EMIT,
} from './ActionType';

export const logOut = data => ({
  type: LOG_OUT,

});

export const ClearError = data => ({
  type: IS_ERROR_CLEAR,
});

// Action to start API call
export const httpRequest = params => ({
  type: GET_DATA_FROM_SERVER_API_CALL,
  payload: params,
});

// Action to start API call
export const clearByKey = params => ({
  type: CLEAR_DATA_BY_KEY,
  payload: params,
});

// Action for successful API response
export const httpRequestSuccess = data => ({
  type: GET_DATA_FROM_SERVER_API_CALL_SUCCESS,
  payload: {
    server_res: data?.server_res,
    existing_payload: data?.existing_payload,
  },
});

// Action for failed API response
export const httpRequestFail = data => ({
  type: GET_DATA_FROM_SERVER_API_CALL_FAIL,
  payload: {
    server_res: data?.server_res,
    existing_payload: data?.existing_payload,
  },
});
export const setTheme = theme => ({
  type: SET_THEME,
  payload: theme,
});

export const loadTheme = () => ({
  type: LOAD_THEME,
});

export const socketConnect = (token) => ({
  type: SOCKET_CONNECT,
  payload: { token }, // 👈 web me userId tha, app me token bhejna hoga (cookie nahi chalti)
});

export const socketDisconnect = () => ({
  type: SOCKET_DISCONNECT,
});

export const socketEmit = (eventName, data) => ({
  type: SOCKET_EMIT,
  payload: { eventName, data },
});