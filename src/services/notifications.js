import {Platform, PermissionsAndroid} from 'react-native';
import {
  getMessaging,
  requestPermission,
  getToken,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import notifee, {AndroidImportance} from '@notifee/react-native';

import Store from '../redux/Store';
import {httpRequest} from '../redux/Action';
import {API_END_POINTS} from '../api/ApiEndPonts';
import {navigateWhenReady} from '../navigation/navigationRef';

export const CHANNEL_ID = 'default_channel';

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
export const sendTokenToBackend = token => {
  if (!token) return;

  Store.dispatch(
    httpRequest({
      key: API_END_POINTS.userSaveFcmToken.KEY, // TODO: apna endpoint
      body: {fcmToken: token, platform: Platform.OS}, // TODO: backend ke hisaab se
      onSuccess: () => {},
      onError: err => console.log('FCM token sync failed', err),
    }),
  );
};

// Login ke baad bhi ye call karna (JWT cookie chahiye hoti hai)
export const syncFcmToken = async () => {
  const token = await getToken(getMessaging());
  sendTokenToBackend(token);
};

// ---------- Display (foreground + background handler dono use karenge) ----------
// notification payload (title/body) aur data-only payload dono handle karta hai
export const displayNotification = async remoteMessage => {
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
export const handleNotificationOpen = data => {
  if (!data?.screen) return;
  const {screen, ...params} = data;
  navigateWhenReady(screen, params);
};