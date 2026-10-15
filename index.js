/**
 * @format
 */
// index.js — must be the very first import
import { TextEncoder, TextDecoder } from 'text-encoding';

if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = TextDecoder;
}
if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = TextEncoder;
}

import { AppRegistry } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

// Top-level background message handler for FCM
// Must be registered outside React component lifecycle
setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
  console.log('Background FCM message received:', remoteMessage?.messageId);
});

AppRegistry.registerComponent(appName, () => App);
