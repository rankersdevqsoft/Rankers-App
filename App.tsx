import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import RootNavigator from './src/navigation/RootNavigator';
import Store from './src/redux/Store';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { ToastProvider } from './src/components/GlobalToast';
import NEETLoader from './src/components/NEETLoader';
const AppContent = () => {
  const { theme, isDark } = useTheme();
  return (
    <ToastProvider>
      <NavigationContainer>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={theme.background}
        />

        <RootNavigator />
         <NEETLoader
          visible={false}
          message="Preparing your NEET dashboard..."
        />
      </NavigationContainer>
    </ToastProvider>
  );
};

// =====================================================
// APP
// =====================================================

const App = () => {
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
