import React from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {Provider, useSelector} from 'react-redux';
import {NavigationContainer} from '@react-navigation/native';

import RootNavigator from './src/navigation/RootNavigator';
import {
  navigationRef,
  flushPendingNavigation,
} from './src/navigation/navigationRef';
import Store from './src/redux/Store';
import {ThemeProvider, useTheme} from './src/context/ThemeContext';
import {ToastProvider} from './src/components/GlobalToast';
import NEETLoader from './src/components/NEETLoader';
import {useActivityTracker} from './src/hooks/useActivityTracker';
import {useAppStateTracker} from './src/hooks/useAppStateTracker';
import {useNotifications} from './src/hooks/useNotifications';

const AppContent = () => {
  const {theme, isDark} = useTheme();
  const {onNavigationStateChange} = useActivityTracker();
  useAppStateTracker();
  useNotifications();

  const isLoading = useSelector(
    (state: any) => state?.appState?.isLoading ?? false,
  );

  const loadingMessage = useSelector(
    (state: any) =>
      state?.appState?.loadingMessage ?? 'Preparing your NEET dashboard...',
  );

  return (
    <ToastProvider>
      <NavigationContainer
        ref={navigationRef}
        onReady={flushPendingNavigation}
        onStateChange={onNavigationStateChange}>
       <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.background}
        />
        <RootNavigator />
        <NEETLoader visible={isLoading} message={loadingMessage} />
      </NavigationContainer>
    </ToastProvider>
  );
};

const App: React.FC = () => {
  return (
  <Provider store={Store}>
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  </Provider>
);
};

export default App;
