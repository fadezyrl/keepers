/**
 * @format
 */
import 'react-native-gesture-handler';
import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';

// Background/killed-state data messages (optional). Failures must never block boot.
try {
  // RN Firebase v22+ modular API (no default messaging() export).
  // eslint-disable-next-line global-require
  const {
    getMessaging,
    setBackgroundMessageHandler,
  } = require('@react-native-firebase/messaging');
  setBackgroundMessageHandler(getMessaging(), async () => {
    // In-app list refreshes on next foreground via PushBootstrap.
  });
} catch {
  // Firebase not linked yet (e.g. fresh clone before pods/gradle).
}

AppRegistry.registerComponent(appName, () => App);
