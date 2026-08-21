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

// ... rest of your existing index.js imports/code below
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
