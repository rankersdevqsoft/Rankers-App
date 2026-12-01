import {call, fork, put, takeEvery, all} from 'redux-saga/effects';
import {
  axiosMethods,
} from '../utils/appEnums';
import Toast from 'react-native-toast-message';

import {API_END_POINTS} from '../api/ApiEndPonts';
import {
  httpRequestFail,
  httpRequestSuccess,
} from './Action';

import ServerCommunicationService from '../api/ServerCommunicationService';

import AsyncStorage from '@react-native-async-storage/async-storage';
import socketRootSaga from "./socketSaga";

const serverCommunicationService =
  new ServerCommunicationService();

// ==========================================
// ENDPOINT KEYS THAT ARE EXPECTED TO RETURN
// AUTH TOKENS. The generic token-save check
// below only runs for these — this avoids
// noisy/confusing "❌ TOKEN NOT FOUND" logs
// on every unrelated API call (userGetMe,
// PYQ fetches, etc.) that never carry a token
// in their response in the first place.
// ==========================================

const AUTH_RESPONSE_KEYS = [
  'userSendSignup',
  'userVerifyOtp',
  'adminLogin',
  // add any other login/OTP/refresh-token
  // endpoint keys here as needed
];

const fetchApiData = async payload => {
  const payloadType = payload?.key;

  const methodType =
    API_END_POINTS[payloadType]?.TYPE;

  let endPoint =
    API_END_POINTS[payloadType]?.END_POINT;

      if (endPoint && payload?.params) {
    Object.entries(payload.params).forEach(([key, value]) => {
      endPoint = endPoint.replace(`:${key}`, value);
    });
  }

  if (endPoint && endPoint.startsWith('/')) {
    endPoint = endPoint.substring(1);
  }

  console.log(
    'Calling API:',
    methodType,
    endPoint,
    'Payload:',
    payload?.params,
  );

  try {
    let response;

    switch (methodType) {
      case axiosMethods.GET: {
        let finalEndPoint = endPoint;
        response =
          await serverCommunicationService.getDataToServer({
            endPoint: finalEndPoint,
            params: payload?.params,
          });

        console.log(
          'GET API Response:',
          response,
        );

        break;
      }

      case axiosMethods.POST:
        response =
          await serverCommunicationService.postDataToServer({
            endPoint,
            data: payload?.data,
            params: payload?.params || '',
          });

        console.log(
          'POST API Response:',
          response,
        );

        break;

      case axiosMethods.PATCH:
        response =
          await serverCommunicationService.patchDataFromServer({
            endPoint,
            data: payload?.data,
            params: payload?.params || '',
          });

        break;

      case axiosMethods.PUT:
        response =
          await serverCommunicationService.putDataInServer({
            endPoint,
            data: payload?.data,
            params: payload?.params,
          });

        break;

      case axiosMethods.DELETE:
        response =
          await serverCommunicationService.deleteDataFromServer({
            endPoint,
            params: payload?.params,
          });

        break;

      default:
        Toast.show({
          type: 'error',
          message: 'Invalid method type',
          title: 'Server Error',
        });

        throw new Error('Invalid method type');
    }

    return response;
  } catch (error) {
    throw error;
  }
};


// ==========================
// Worker Saga
// ==========================

function* httpRequestSaga(action) {
  const {payload} = action || {};

  console.log(
    '>>>>>> PAYLOAD IN SAGA ----???',
    payload,
  );

  try {
    const result = yield call(
      fetchApiData,
      payload,
    );

    console.log(
      '>>>>>> RESULT FROM SERVER ----???',
      result,
    );

    const isAuthEndpoint = AUTH_RESPONSE_KEYS.includes(
      payload?.key,
    );

    if (isAuthEndpoint) {

      if (result?.data?.accessToken) {
        console.log(
          '✅ Saving accessToken...',
        );

        yield call(
          AsyncStorage.setItem,
          'accessToken',
          result.data.accessToken,
        );

        const savedToken =
          yield call(
            AsyncStorage.getItem,
            'accessToken',
          );

        console.log(
          'TOKEN SAVED IN ASYNC STORAGE:',
          savedToken
            ? 'YES'
            : 'NO',
        );
      } else {
        console.log(
          '❌ ACCESS TOKEN NOT FOUND for',
          payload?.key,
        );
      }

      if (result?.data?.refreshToken) {
        console.log(
          '✅ Saving refreshToken...',
        );

        yield call(
          AsyncStorage.setItem,
          'refreshToken',
          result.data.refreshToken,
        );

        const savedRefreshToken =
          yield call(
            AsyncStorage.getItem,
            'refreshToken',
          );

        console.log(
          'REFRESH TOKEN SAVED:',
          savedRefreshToken
            ? 'YES'
            : 'NO',
        );
      } else {
        console.log(
          '❌ REFRESH TOKEN NOT FOUND for',
          payload?.key,
        );
      }

      if (payload?.key === 'userVerifyOtp' && result?.data?.accessToken) {
        yield call(
          AsyncStorage.setItem,
          'userData',
          JSON.stringify(result.data),
        );
      }
    }

    if (payload?.onSuccess) {
      try {
        const maybePromise = payload.onSuccess(result);
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(asyncError => {
            console.log('Async error in onSuccess callback:', asyncError);
            if (payload?.onError) {
              payload.onError(asyncError);
            }
          });
        }
      } catch (syncError) {
        console.log('Sync error in onSuccess callback:', syncError);
        if (payload?.onError) {
          payload.onError(syncError);
        }
      }
    }

    yield put(
      httpRequestSuccess({
        server_res: result,
        existing_payload: payload,
      }),
    );

  } catch (error) {
    console.log(
      '>>>>>> ERROR CATCH ----???',
      error,
    );

    if (payload?.onError) {
      payload.onError(error);
    }

    Toast.show({
      type: 'error',
      message:
        error?.message ||
        'Server Error',
      title: 'Server Error',
    });

    yield put(
      httpRequestFail({
        server_res: error,
        existing_payload: payload,
      }),
    );
  }
}


function* watchFetchData() {
  yield takeEvery(
    'GET_DATA_FROM_SERVER_API_CALL',
    httpRequestSaga,
  );
}

export default function* rootSaga() {
  yield all([
    fork(watchFetchData),
    fork(socketRootSaga),
  ]);
}