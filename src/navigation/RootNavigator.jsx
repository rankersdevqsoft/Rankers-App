import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  StyleSheet,
  View,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch } from 'react-redux';

import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';

import LoginScreen from '../screens/Auth/LoginScreen';
import VerifyOtpScreen from '../screens/Auth/VerifyOtpScreen';
import BottomTabNavigator from './BottomTabNavigator';
import PYQTestScreen from '../screens/PYQTestScreen';
import ViewScoreScreen from '../screens/ViewScoreScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ComingSoonScreen from '../screens/ComingSoonScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SupportChatScreen from '../screens/SupportChatScreen';
import SavedQuestionsScreen from '../screens/SavedQuestionsScreen';

import {
  useTheme,
} from '../context/ThemeContext';
import NEETLoader from '../components/NEETLoader';


const Stack =
  createNativeStackNavigator();


const RootNavigator = () => {

  // ===================================================
  // THEME
  // ===================================================

  const {
    theme,
  } = useTheme();


  // ===================================================
  // AUTH
  // ===================================================

  const dispatch = useDispatch();

  const [
    checkingAuth,
    setCheckingAuth,
  ] = useState(true);


  const [
    isLoggedIn,
    setIsLoggedIn,
  ] = useState(false);


  // ===================================================
  // CHECK AUTH
  // ===================================================

  const checkAuth = useCallback(async () => {
    try {
      const accessToken =
        await AsyncStorage.getItem(
          'accessToken',
        );

      console.log(
        'CHECKING STORED TOKEN:',
        accessToken
          ? 'TOKEN FOUND'
          : 'NO TOKEN',
      );

      setIsLoggedIn(
        !!accessToken,
      );

      if (accessToken) {
        dispatch({ type: 'SOCKET_CONNECT', payload: { token: accessToken } });
      }

    } catch (error) {

      console.log(
        'Auth check error:',
        error,
      );

      setIsLoggedIn(false);

    } finally {
      setCheckingAuth(false);
    }
  }, [dispatch]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);


  if (checkingAuth) {

    return (

      <View
        style={[
          styles.loaderContainer,
          {
            backgroundColor:
              theme.background,
          },
        ]}>

       <NEETLoader loadingText="Starting Rankers..." />

      </View>

    );

  }


  // ===================================================
  // NAVIGATION (Enhanced with smooth native transitions)
  // ===================================================

  return (

    <Stack.Navigator
      initialRouteName={
        isLoggedIn
          ? 'UserDashboard'
          : 'Login'
      }
      screenOptions={{
        headerShown: false,
        animation: 'fade_from_bottom',
        animationDuration: 320,

        // ---------------------------------------------
        // THEME
        // ---------------------------------------------

        contentStyle: {
          backgroundColor:
            theme.background,
        },
      }}>

      {/* =============================================
          LOGIN
      ============================================= */}

      <Stack.Screen
        name="Login"
        component={LoginScreen}
      />


      {/* =============================================
          VERIFY OTP
      ============================================= */}

      <Stack.Screen
        name="VerifyOTP"
        component={VerifyOtpScreen}
      />


      {/* =============================================
          USER DASHBOARD
      ============================================= */}

      <Stack.Screen
        name="UserDashboard"
        component={
          BottomTabNavigator
        }
      />


      {/* =============================================
          PYQ TEST
      ============================================= */}

      <Stack.Screen
        name="PYQTestScreen"
        component={
          PYQTestScreen
        }
        options={{
          gestureEnabled: false,
        }}
      />


      {/* =============================================
          VIEW SCORE
      ============================================= */}

      <Stack.Screen
        name="ViewScoreScreen"
        component={
          ViewScoreScreen
        }
      />


      {/* =============================================
          PROFILE
      ============================================= */}

      <Stack.Screen
        name="ProfileScreen"
        component={
          ProfileScreen
        }
      />

      {/* =============================================
          COMING SOON
      ============================================= */}
      <Stack.Screen
        name="ComingSoonScreen"
        component={
          ComingSoonScreen
        }
      />

      {/* =============================================
          NOTIFICATIONS
      ============================================= */}
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
      />
      {/* =============================================
          NOTIFICATIONS
      ============================================= */}
      <Stack.Screen
        name="SupportChatScreen"
        component={SupportChatScreen}
      />

      {/* =============================================
          SAVED QUESTIONS
      ============================================= */}
      <Stack.Screen
        name="SavedQuestionsScreen"
        component={SavedQuestionsScreen}
      />

    </Stack.Navigator>

  );

};


// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({

  loaderContainer: {
    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',
  },

});


export default RootNavigator;
