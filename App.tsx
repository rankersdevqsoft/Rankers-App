import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider, useSelector } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';

import RootNavigator from './src/navigation/RootNavigator';
import Store from './src/redux/Store';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { ToastProvider } from './src/components/GlobalToast';
import NEETLoader from './src/components/NEETLoader';
const AppContent: React.FC = () => {
  const { theme, isDark } = useTheme();

  const isLoading = useSelector(
    (state: any) => state?.appState?.isLoading ?? false,
  );
  const loadingMessage = useSelector(
    (state: any) =>
      state?.appState?.loadingMessage ?? 'Preparing your NEET dashboard...',
  );

  return (
    <ToastProvider>
      <NavigationContainer>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={
            theme?.background || (isDark ? '#020617' : '#f8fafc')
          }
        />

        <RootNavigator />

        {/* GLOBAL LOADER */}
        <NEETLoader
          visible={isLoading} // Ab ye automatically API call aane par hi true hoga
          message={loadingMessage}
        />
      </NavigationContainer>
    </ToastProvider>
  );
};

// =====================================================
// MAIN APP COMPONENT
// =====================================================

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
