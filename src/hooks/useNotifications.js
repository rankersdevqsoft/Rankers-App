import {useEffect} from 'react';
import {
  getMessaging,
  onMessage,
  onTokenRefresh,
  onNotificationOpenedApp,
  getInitialNotification,
} from '@react-native-firebase/messaging';
import notifee, {EventType} from '@notifee/react-native';

import {
  createNotificationChannel,
  requestUserPermission,
  syncFcmToken,
  sendTokenToBackend,
  displayNotification,
  handleNotificationOpen,
} from '../services/notifications';

// NOTE: Agar App.tsx mein inline notification effects already hain,
// toh ye hook use MAT kar, warna foreground notification 2 baar dikhegi.
export const useNotifications = () => {
  useEffect(() => {
    const init = async () => {
      try {
        await createNotificationChannel();
        const granted = await requestUserPermission();
        if (granted) await syncFcmToken();
      } catch (e) {
        console.log('Notification init error', e);
      }
    };
    init();

    // Foreground: FCM message aaya -> notifee se dikhao
    const unsubMessage = onMessage(getMessaging(), displayNotification);

    // Token badla -> backend ko batao
    const unsubToken = onTokenRefresh(getMessaging(), sendTokenToBackend);

    // Background state: FCM notification tap
    const unsubOpened = onNotificationOpenedApp(getMessaging(), remoteMessage =>
      handleNotificationOpen(remoteMessage?.data),
    );

    // Quit state: FCM notification tap
    getInitialNotification(getMessaging()).then(remoteMessage => {
      if (remoteMessage) handleNotificationOpen(remoteMessage.data);
    });

    // Quit state: notifee se dikhayi hui notification tap
    notifee.getInitialNotification().then(initial => {
      if (initial) handleNotificationOpen(initial.notification?.data);
    });

    // Foreground: notifee se dikhayi hui notification tap
    const unsubNotifee = notifee.onForegroundEvent(({type, detail}) => {
      if (type === EventType.PRESS) {
        handleNotificationOpen(detail.notification?.data);
      }
    });

    return () => {
      unsubMessage();
      unsubToken();
      unsubOpened();
      unsubNotifee();
    };
  }, []);
};