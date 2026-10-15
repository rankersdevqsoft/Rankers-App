import {Platform, PermissionsAndroid} from 'react-native';
import messaging, {
  getMessaging,
  requestPermission,
  getToken,
  deleteToken,
  getAPNSToken,
  registerDeviceForRemoteMessages,
  isDeviceRegisteredForRemoteMessages,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import notifee, {AndroidImportance} from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import Store from '../redux/Store';
import {httpRequest} from '../redux/Action';
import {API_END_POINTS} from '../api/ApiEndPonts';
import {navigateWhenReady} from '../navigation/navigationRef';

export const CHANNEL_ID = 'default_channel';

// Helper to check authentication
export const isUserAuthenticated = async () => {
  try {
    const state = Store.getState();
    if (state?.apiReducer?.isAuthenticated) return true;
    const token = await AsyncStorage.getItem('accessToken');
    return !!token;
  } catch {
    return false;
  }
};

// ---------- Permission Request & iOS Remote Registration ----------
export const requestUserPermission = async () => {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      try {
        const res = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
        return res === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.log('Android notification permission request failed:', err);
        return false;
      }
    }
    return true;
  }

  // iOS Permission Handling
  try {
    const msgInstance = getMessaging();
    const authStatus = await requestPermission(msgInstance);
    const isAuthorized =
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL;

    if (authStatus === AuthorizationStatus.AUTHORIZED) {
      console.log('iOS Notification permission: AUTHORIZED');
    } else if (authStatus === AuthorizationStatus.PROVISIONAL) {
      console.log('iOS Notification permission: PROVISIONAL');
    } else if (authStatus === AuthorizationStatus.DENIED) {
      console.log('iOS Notification permission: DENIED by user');
    } else {
      console.log('iOS Notification permission status:', authStatus);
    }

    if (isAuthorized) {
      try {
        if (!isDeviceRegisteredForRemoteMessages(msgInstance)) {
          await registerDeviceForRemoteMessages(msgInstance);
          console.log('iOS device registered for remote messages');
        }
      } catch (regError) {
        console.log('registerDeviceForRemoteMessages notice:', regError?.message);
      }
    }

    return isAuthorized;
  } catch (error) {
    console.log('requestUserPermission error:', error);
    return false;
  }
};

// ---------- Android notification channel (idempotent) ----------
export const createNotificationChannel = async () => {
  if (Platform.OS !== 'android') return;
  try {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: 'General Notifications',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    });
  } catch (err) {
    console.log('createNotificationChannel error:', err);
  }
};

// ---------- Safe FCM Token Fetcher (Resilient to Missing APNs / Simulator) ----------
export const getFCMToken = async () => {
  try {
    const msgInstance = getMessaging();

    if (Platform.OS === 'ios') {
      // 1. Ensure permission requested
      const hasPermission = await requestUserPermission();
      if (!hasPermission) {
        console.log('ℹ️ [FCM] Notification permission not granted on iOS');
      }

      // 2. Ensure device is registered for remote messages
      try {
        if (!isDeviceRegisteredForRemoteMessages(msgInstance)) {
          await registerDeviceForRemoteMessages(msgInstance);
        }
      } catch (regError) {
        console.log('ℹ️ [FCM] registerDeviceForRemoteMessages notice:', regError?.message);
      }

      // 3. Check APNs token availability
      let apnsToken = null;
      try {
        apnsToken = await getAPNSToken(msgInstance);
      } catch (apnsErr) {
        console.log('ℹ️ [FCM] APNs token check notice:', apnsErr?.message);
      }

      if (!apnsToken) {
        console.log(
          'ℹ️ [FCM] APNs token is null (simulator or Apple Developer account/APNs not yet configured). ' +
          'Skipping FCM token fetch gracefully without blocking.',
        );
        return null;
      }
    }

    const token = await getToken(msgInstance);
    if (token) {
      await AsyncStorage.setItem('fcmToken', token);
    }
    return token || null;
  } catch (error) {
    console.log('ℹ️ [FCM] getFCMToken skipped/failed gracefully:', error?.message);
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
    if (stored) return stored;
  } catch (e) {
    console.log('Error reading stored fcmToken:', e);
  }

  return await getFCMToken();
};

// ---------- Token sync to Backend ----------
export const sendTokenToBackend = async token => {
  if (!token) return false;

  const authenticated = await isUserAuthenticated();
  if (!authenticated) {
    console.log('Skipping FCM token sync: user is not authenticated');
    return false;
  }

  return new Promise(resolve => {
    Store.dispatch(
      httpRequest({
        key: API_END_POINTS.userSaveFcmToken.KEY,
        data: {
          fcmToken: token,
          platform: Platform.OS,
          deviceInfo: `${Platform.OS.toUpperCase()} App`,
        },
        onSuccess: () => {
          console.log('✅ FCM token synced to backend successfully');
          resolve(true);
        },
        onError: err => {
          console.log('❌ FCM token sync failed', err);
          resolve(false);
        },
      }),
    );
  });
};

// Synchronize token after login or when notification permission granted
export const syncFcmToken = async () => {
  try {
    const authenticated = await isUserAuthenticated();
    if (!authenticated) {
      console.log('Skipping syncFcmToken: user is not authenticated');
      return;
    }
    const token = await getFCMToken();
    if (token) {
      await sendTokenToBackend(token);
    }
  } catch (e) {
    console.log('syncFcmToken error', e);
  }
};

export const deleteFCMToken = async () => {
  try {
    const msgInstance = getMessaging();
    if (typeof deleteToken === 'function') {
      await deleteToken(msgInstance);
    } else if (messaging && typeof messaging().deleteToken === 'function') {
      await messaging().deleteToken();
    }
    await AsyncStorage.removeItem('fcmToken');
    console.log('FCM token deleted locally');
  } catch (e) {
    console.log('deleteFCMToken error', e);
  }
};

// ---------- Display (foreground + background handler) ----------
export const displayNotification = async remoteMessage => {
  const authenticated = await isUserAuthenticated();
  if (!authenticated) {
    console.log('Skipping notification display: user is not authenticated');
    return;
  }

  const data = remoteMessage?.data || {};
  const title = remoteMessage?.notification?.title || data.title;
  const body = remoteMessage?.notification?.body || data.body;

  if (!title && !body) return;

  await createNotificationChannel();

  await notifee.displayNotification({
    title: title ? String(title) : undefined,
    body: body ? String(body) : undefined,
    data,
    android: {
      channelId: CHANNEL_ID,
      pressAction: {id: 'default'},
    },
    ios: {
      sound: 'default',
      foregroundPresentationOptions: {
        banner: true,
        badge: true,
        sound: true,
        list: true,
      },
    },
  });
};

// ---------- Tap handling ----------
export const handleNotificationOpen = async data => {
  if (!data?.screen) return;
  const authenticated = await isUserAuthenticated();
  if (!authenticated) {
    console.log('Skipping notification open navigation: user is not authenticated');
    return;
  }
  const {screen, ...params} = data;
  navigateWhenReady(screen, params);
};