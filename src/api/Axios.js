import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {BASE_URL} from './ApiEndPonts';

const axiosHttp = axios.create({
  baseURL: BASE_URL,
  timeout: 50000,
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

    return Promise.reject(
      response || {
        message: 'Network Error',
      },
    );
  },
);

export default axiosHttp;