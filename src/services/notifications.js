import {Platform, PermissionsAndroid} from 'react-native';
import messaging, {
  getMessaging,
  requestPermission,
  getToken,
  deleteToken,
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

// ---------- Permission ----------
export const requestUserPermission = async () => {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      const res = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      return res === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  }

  const status = await requestPermission(getMessaging());
  return (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  );
};

// ---------- Android channel (idempotent) ----------
export const createNotificationChannel = () =>
  notifee.createChannel({
    id: CHANNEL_ID,
    name: 'General Notifications',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibration: true,
  });

// ---------- Token sync ----------
export const sendTokenToBackend = async token => {
  if (!token) return;

  const authenticated = await isUserAuthenticated();
  if (!authenticated) {
    console.log('Skipping FCM token sync: user is not authenticated');
    return;
  }

  Store.dispatch(
    httpRequest({
      key: API_END_POINTS.userSaveFcmToken.KEY,
      data: {fcmToken: token, platform: Platform.OS}, // 'body' → 'data'
      onSuccess: () => {},
      onError: err => console.log('FCM token sync failed', err),
    }),
  );
};

// Login ke baad bhi ye call karna (JWT cookie chahiye hoti hai)
export const syncFcmToken = async () => {
  try {
    const authenticated = await isUserAuthenticated();
    if (!authenticated) {
      console.log('Skipping syncFcmToken: user is not authenticated');
      return;
    }
    const token = await getToken(getMessaging());
    if (token) {
      await AsyncStorage.setItem('fcmToken', token);
      await sendTokenToBackend(token);
    }
  } catch (e) {
    console.log('syncFcmToken error', e);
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

// ---------- Display (foreground + background handler dono use karenge) ----------
// notification payload (title/body) aur data-only payload dono handle karta hai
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
    data, // tap pe navigate karne ke liye
    android: {
      channelId: CHANNEL_ID,
      pressAction: {id: 'default'},
    },
  });
};

// ---------- Tap handling ----------
// data = {screen: 'TicketChat', ticketId: '123', ...}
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