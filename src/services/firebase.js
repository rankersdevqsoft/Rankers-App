import {Platform} from 'react-native';
import {getMessaging, getToken} from '@react-native-firebase/messaging';

// TODO: apne project ke actual paths/names se replace kar
import Store from '../redux/Store';
import {httpRequest} from '../redux/Action';
import {API_END_POINTS} from '../api/ApiEndPonts';

export const getFCMToken = async () => {
  try {
    return await getToken(getMessaging());
  } catch (e) {
    console.log('getFCMToken error', e);
    return null;
  }
};

// Agar tere paas already sendTokenToBackend hai (aur usme messaging() use nahi hota),
// toh apna wahi rakh, sirf getFCMToken replace kar.
// Ye kabhi reject nahi karta, taaki notification init na tute.
export const sendTokenToBackend = token =>
  new Promise(resolve => {
    if (!token) return resolve(false);

    Store.dispatch(
      httpRequest({
        key: API_END_POINTS.saveFcmToken.KEY, // TODO: apna endpoint
        body: {fcmToken: token, platform: Platform.OS}, // TODO: backend ke hisaab se
        onSuccess: () => resolve(true),
        onError: err => {
          console.log('FCM token sync failed', err);
          resolve(false);
        },
      }),
    );
  });