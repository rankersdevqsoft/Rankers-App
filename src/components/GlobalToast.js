import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';

import {
  useTheme,
} from '../context/ThemeContext';


// =====================================================
// CONTEXT
// =====================================================

const ToastContext = createContext(null);


// =====================================================
// PROVIDER
// =====================================================

export const ToastProvider = ({children}) => {

  const [toast, setToast] = useState(null);

  const translateY = useRef(
    new Animated.Value(-100),
  ).current;

  const opacity = useRef(
    new Animated.Value(0),
  ).current;

  const timerRef = useRef(null);


  // ===================================================
  // THEME
  // ===================================================

  const {
    theme,
    isDark,
  } = useTheme();


  // ===================================================
  // SHOW TOAST
  // ===================================================

  const showToast = ({
    type = 'info',
    message = '',
    duration = 2500,
  }) => {

    if (timerRef.current) {
      clearTimeout(
        timerRef.current,
      );
    }

    setToast({
      type,
      message,
    });

    translateY.setValue(-100);
    opacity.setValue(0);


    Animated.parallel([

      Animated.spring(
        translateY,
        {
          toValue: 0,
          useNativeDriver: true,
          tension: 70,
          friction: 8,
        },
      ),

      Animated.timing(
        opacity,
        {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        },
      ),

    ]).start();


    timerRef.current = setTimeout(
      () => {
        hideToast();
      },
      duration,
    );
  };


  // ===================================================
  // HIDE TOAST
  // ===================================================

  const hideToast = () => {

    if (timerRef.current) {

      clearTimeout(
        timerRef.current,
      );

      timerRef.current = null;
    }


    Animated.parallel([

      Animated.timing(
        translateY,
        {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        },
      ),

      Animated.timing(
        opacity,
        {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        },
      ),

    ]).start(() => {

      setToast(null);

    });
  };


  // ===================================================
  // CLEANUP
  // ===================================================

  useEffect(() => {

    return () => {

      if (timerRef.current) {

        clearTimeout(
          timerRef.current,
        );

      }

    };

  }, []);


  // ===================================================
  // TOAST METHODS
  // ===================================================

  const toastMethods = {

    success: (
      message,
      duration = 2500,
    ) => {

      showToast({
        type: 'success',
        message,
        duration,
      });

    },


    error: (
      message,
      duration = 3000,
    ) => {

      showToast({
        type: 'error',
        message,
        duration,
      });

    },


    warning: (
      message,
      duration = 2500,
    ) => {

      showToast({
        type: 'warning',
        message,
        duration,
      });

    },


    info: (
      message,
      duration = 2500,
    ) => {

      showToast({
        type: 'info',
        message,
        duration,
      });

    },


    hide: () => {

      hideToast();

    },

  };


  // ===================================================
  // CONFIG
  // ===================================================

  const getToastConfig = () => {

    switch (toast?.type) {

      case 'success':

        return {
          backgroundColor:
            isDark
              ? '#065f46'
              : '#10b981',

          icon: '✓',

          title: 'Success',

          iconBackground:
            isDark
              ? 'rgba(255,255,255,0.14)'
              : 'rgba(255,255,255,0.22)',
        };


      case 'error':

        return {
          backgroundColor:
            isDark
              ? '#991b1b'
              : '#ef4444',

          icon: '✕',

          title: 'Error',

          iconBackground:
            isDark
              ? 'rgba(255,255,255,0.14)'
              : 'rgba(255,255,255,0.22)',
        };


      case 'warning':

        return {
          backgroundColor:
            isDark
              ? '#92400e'
              : '#f59e0b',

          icon: '⚠',

          title: 'Warning',

          iconBackground:
            isDark
              ? 'rgba(255,255,255,0.14)'
              : 'rgba(255,255,255,0.22)',
        };


      default:

        return {
          backgroundColor:
            isDark
              ? '#075985'
              : '#0ea5e9',

          icon: 'ⓘ',

          title: 'Info',

          iconBackground:
            isDark
              ? 'rgba(255,255,255,0.14)'
              : 'rgba(255,255,255,0.22)',
        };
    }
  };


  const config =
    getToastConfig();


  // ===================================================
  // UI
  // ===================================================

  return (
    <ToastContext.Provider
      value={toastMethods}>

      {children}


      {toast && (

        <SafeAreaView
          pointerEvents="none"
          style={styles.toastContainer}>

          <Animated.View
            style={[
              styles.toast,

              {
                backgroundColor:
                  config.backgroundColor,

                borderColor:
                  isDark
                    ? 'rgba(255,255,255,0.10)'
                    : 'rgba(255,255,255,0.18)',

                transform: [
                  {
                    translateY,
                  },
                ],

                opacity,

                shadowOpacity:
                  isDark
                    ? 0.35
                    : 0.18,
              },
            ]}>

            {/* ICON */}

            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor:
                    config.iconBackground,
                },
              ]}>

              <Text
                style={styles.iconText}>

                {config.icon}

              </Text>

            </View>


            {/* CONTENT */}

            <View
              style={styles.content}>

              <Text
                style={styles.title}>

                {config.title}

              </Text>

              <Text
                numberOfLines={3}
                style={[
                  styles.message,
                  {
                    color:
                      isDark
                        ? 'rgba(255,255,255,0.90)'
                        : 'rgba(255,255,255,0.92)',
                  },
                ]}>

                {toast.message}

              </Text>

            </View>

          </Animated.View>

        </SafeAreaView>

      )}

    </ToastContext.Provider>
  );
};


// =====================================================
// HOOK
// =====================================================

export const useToast = () => {

  const context =
    useContext(
      ToastContext,
    );


  if (!context) {

    throw new Error(
      'useToast must be used inside ToastProvider',
    );

  }


  return context;
};


// =====================================================
// STYLES
// =====================================================

const styles =
  StyleSheet.create({

    toastContainer: {
      position: 'absolute',

      top: 0,
      left: 0,
      right: 0,

      zIndex: 999999,

      elevation: 999999,

      alignItems: 'center',

      pointerEvents: 'none',
    },


    toast: {
      width: '92%',

      minHeight: 68,

      borderRadius: 14,

      borderWidth: 1,

      paddingHorizontal: 14,

      paddingVertical: 11,

      flexDirection: 'row',

      alignItems: 'center',

      shadowColor: '#000',

      shadowOffset: {
        width: 0,
        height: 4,
      },

      shadowRadius: 8,

      elevation: 8,
    },


    iconCircle: {
      width: 38,
      height: 38,

      borderRadius: 19,

      alignItems: 'center',
      justifyContent: 'center',

      marginRight: 11,
    },


    iconText: {
      color: '#ffffff',

      fontSize: 20,

      fontWeight: '800',
    },


    content: {
      flex: 1,
    },


    title: {
      color: '#ffffff',

      fontSize: 14,

      fontWeight: '800',

      marginBottom: 2,
    },


    message: {
      fontSize: 12,

      lineHeight: 17,

      fontWeight: '500',
    },

  });


export default ToastProvider;