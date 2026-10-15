import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {BASE_URL} from './ApiEndPonts';

const axiosHttp = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  withCredentials: true,
});

// ==========================
// REQUEST INTERCEPTOR
// ==========================
axiosHttp.interceptors.request.use(
  async config => {
    const accessToken =
      await AsyncStorage.getItem(
        'accessToken',
      );

    if (accessToken) {
      config.headers.Authorization =
        `Bearer ${accessToken}`;
    }

    return config;
  },
);
// ==========================
// RESPONSE INTERCEPTOR
// ==========================
axiosHttp.interceptors.response.use(
  response => {
    return response;
  },

  async error => {
    const {response} = error;

    if (response?.status === 401) {
      console.log('Unauthorized - token expired');
    }

    const isTimeout =
      error.code === 'ECONNABORTED' ||
      (error.message && error.message.includes('timeout'));

    const customMessage = isTimeout
      ? 'Request timed out. Please check your connection and try again.'
      : response?.data?.message ||
        response?.data?.error ||
        error.message ||
        'Network Error';

    return Promise.reject(
      response || {
        status: isTimeout ? 408 : 500,
        message: customMessage,
        data: { message: customMessage },
      },
    );
  },
);

export default axiosHttp;