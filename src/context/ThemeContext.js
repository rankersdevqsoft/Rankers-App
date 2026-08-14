import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  Appearance,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';


// =====================================================
// LIGHT THEME
// =====================================================

export const lightTheme = {
  mode: 'light',

  background: '#ffffff',

  card: '#ffffff',

  surface: '#f8fafc',

  input: '#ffffff',

  text: '#0f172a',

  textSecondary: '#64748b',

  textMuted: '#94a3b8',

  border: '#e2e8f0',

  primary: '#0ea5e9',

  primaryLight: '#e0f2fe',

  danger: '#ef4444',

  dangerLight: '#fef2f2',

  success: '#10b981',

  successLight: '#ecfdf5',

  overlay: 'rgba(0,0,0,0.55)',
};


// =====================================================
// DARK THEME
// =====================================================

export const darkTheme = {
  mode: 'dark',

  background: '#0f172a',

  card: '#1e293b',

  surface: '#1e293b',

  input: '#1e293b',

  text: '#f8fafc',

  textSecondary: '#cbd5e1',

  textMuted: '#94a3b8',

  border: '#334155',

  primary: '#0ea5e9',

  primaryLight: '#0c4a6e',

  danger: '#f87171',

  dangerLight: '#450a0a',

  success: '#34d399',

  successLight: '#064e3b',

  overlay: 'rgba(0,0,0,0.75)',
};


// =====================================================
// CONTEXT
// =====================================================

const ThemeContext = createContext(null);


// =====================================================
// PROVIDER
// =====================================================

export const ThemeProvider = ({children}) => {

  const [isDark, setIsDark] = useState(false);

  const [themeLoaded, setThemeLoaded] =
    useState(false);


  // ===================================================
  // APPLY NATIVE THEME
  // ===================================================

  useEffect(() => {

    if (!themeLoaded) {
      return;
    }

    Appearance.setColorScheme(
      isDark
        ? 'dark'
        : 'light',
    );

  }, [isDark, themeLoaded]);


  // ===================================================
  // LOAD SAVED THEME
  // ===================================================

  useEffect(() => {

    const loadTheme = async () => {

      try {

        const savedTheme =
          await AsyncStorage.getItem(
            'APP_THEME',
          );


        const dark =
          savedTheme === 'dark';


        setIsDark(dark);


        // Apply native theme immediately

        Appearance.setColorScheme(
          dark
            ? 'dark'
            : 'light',
        );

      } catch (error) {

        console.log(
          '❌ THEME LOAD ERROR:',
          error,
        );

        // Fallback to light

        setIsDark(false);

        Appearance.setColorScheme(
          'light',
        );

      } finally {

        setThemeLoaded(true);

      }

    };


    loadTheme();

  }, []);


  // ===================================================
  // TOGGLE THEME
  // ===================================================

  const toggleTheme = async () => {

    const newTheme =
      !isDark;


    // Update React UI

    setIsDark(newTheme);


    // Update native Android UI

    Appearance.setColorScheme(
      newTheme
        ? 'dark'
        : 'light',
    );


    try {

      await AsyncStorage.setItem(
        'APP_THEME',
        newTheme
          ? 'dark'
          : 'light',
      );

    } catch (error) {

      console.log(
        '❌ THEME SAVE ERROR:',
        error,
      );

    }

  };


  // ===================================================
  // CURRENT THEME
  // ===================================================

  const theme =
    isDark
      ? darkTheme
      : lightTheme;


  // ===================================================
  // WAIT FOR SAVED THEME
  // ===================================================

  if (!themeLoaded) {

    return null;

  }


  // ===================================================
  // PROVIDER
  // ===================================================

  return (

    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        toggleTheme,
      }}
    >

      {children}

    </ThemeContext.Provider>

  );

};


// =====================================================
// HOOK
// =====================================================

export const useTheme = () => {

  const context =
    useContext(ThemeContext);


  if (!context) {

    throw new Error(
      'useTheme must be used inside ThemeProvider',
    );

  }


  return context;

};