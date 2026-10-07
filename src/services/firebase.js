import {Platform} from 'react-native';
import messaging, {
  getMessaging,
  getToken,
  deleteToken,
} from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';

import Store from '../redux/Store';
import {httpRequest} from '../redux/Action';
import {API_END_POINTS} from '../api/ApiEndPonts';

export const getFCMToken = async () => {
  try {
    const token = await getToken(getMessaging());
    if (token) {
      await AsyncStorage.setItem('fcmToken', token);
    }
    return token;
  } catch (e) {
    console.log('getFCMToken error', e);
    try {
      return await AsyncStorage.getItem('fcmToken');
    } catch {
      return null;
    }
  }
};

export const getStoredOrCurrentFCMToken = async () => {
  try {
    const stored = await AsyncStorage.getItem('fcmToken');
    if (stored) {
      return stored;
    }
  } catch (e) {
    console.log('Error reading stored fcmToken:', e);
  }

  try {
    const tokenPromise = getToken(getMessaging());
    const timeoutPromise = new Promise(resolve =>
      setTimeout(() => resolve(null), 2000),
    );
    const token = await Promise.race([tokenPromise, timeoutPromise]);
    if (token) {
      await AsyncStorage.setItem('fcmToken', token);
    }
    return token || null;
  } catch (e) {
    console.log('Error fetching current FCM token:', e);
    return null;
  }
};

export const deleteFCMToken = async () => {
  try {
    if (typeof deleteToken === 'function') {
      await deleteToken(getMessaging());
    } else if (messaging && typeof messaging().deleteToken === 'function') {
      await messaging().deleteToken();
    }
  } catch (e) {
    console.log('deleteFCMToken error', e);
  }
};

export const sendTokenToBackend = token =>
  new Promise(async resolve => {
    if (!token) return resolve(false);

    try {
      const state = Store.getState();
      const isAuthenticated = state?.apiReducer?.isAuthenticated;
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!isAuthenticated && !accessToken) {
        console.log('Skipping FCM token sync: user is not authenticated');
        return resolve(false);
      }
    } catch {
      return resolve(false);
    }

    Store.dispatch(
      httpRequest({
        key: API_END_POINTS.userSaveFcmToken?.KEY || API_END_POINTS.saveFcmToken?.KEY,
        data: {fcmToken: token, platform: Platform.OS},
        onSuccess: () => resolve(true),
        onError: err => {
          console.log('FCM token sync failed', err);
          resolve(false);
        },
      }),
    );
  });