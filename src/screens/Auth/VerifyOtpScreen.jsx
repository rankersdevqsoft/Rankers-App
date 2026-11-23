import React, { useRef, useState } from 'react';

import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useDispatch } from 'react-redux';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { httpRequest } from '../../redux/Action';
import { API_END_POINTS } from '../../api/ApiEndPonts';

import { useToast } from '../../components/GlobalToast';
import { syncFcmToken } from '../../services/firebase';
import { AnimatedPressable, SlideInView } from '../../animations';

const VerifyOtpScreen = ({ route, navigation }) => {
  const { email } = route.params || {};
  const dispatch = useDispatch();
  const toast = useToast();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const verifyInProgress = useRef(false);
  const timerRef = useRef(null);

  const extractToken = (response, keys) => {
    const candidates = [
      response,
      response?.data,
      response?.data?.data,
      response?.result,
      response?.result?.data,
      response?.user,
      response?.data?.user,
    ];

    for (const obj of candidates) {
      if (!obj) continue;

      for (const key of keys) {
        if (obj[key]) {
          return obj[key];
        }
      }
    }

    return null;
  };

  const handleVerify = async (otpValue = otp) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (verifyInProgress.current || loading) return;

    const trimmedOtp = otpValue.trim();

    if (!trimmedOtp || trimmedOtp.length !== 6) {
      toast.warning('Please enter a valid 6-digit OTP code.');
      return;
    }

    const tStart = new Date().toISOString();
    console.log(`[VERIFY_OTP ${tStart}] Button pressed / verification triggered with OTP:`, trimmedOtp);

    verifyInProgress.current = true;
    setLoading(true);

    try {
      // 1. Get cached FCM token without blocking (do NOT block on slow iOS APNs registration)
      let fcmToken = null;
      try {
        fcmToken = await AsyncStorage.getItem('fcmToken');
      } catch (err) {
        console.log('Error reading cached FCM token:', err);
      }

      console.log(`[VERIFY_OTP ${new Date().toISOString()}] Cached FCM token:`, fcmToken || 'none');
      console.log(`[VERIFY_OTP ${new Date().toISOString()}] Dispatching userVerifyOtp API request...`);

      dispatch(
        httpRequest({
          key: API_END_POINTS.userVerifyOtp.KEY,

          data: {
            email,
            otp: trimmedOtp,
            accountType: 'User',
            fcmToken,
            platform: Platform.OS,
          },

          onSuccess: async (response) => {
            console.log(`[VERIFY_OTP ${new Date().toISOString()}] userVerifyOtp response SUCCESS:`, response);
            try {
              const token = extractToken(response, [
                'accessToken',
                'token',
                'authToken',
                'jwt',
              ]);

              if (!token) {
                setLoading(false);
                verifyInProgress.current = false;
                toast.error('Authentication token not found in response.');
                return;
              }

              // Parallelize local storage writes
              const refreshToken = extractToken(response, [
                'refreshToken',
                'refresh_token',
              ]);

              const storagePromises = [AsyncStorage.setItem('accessToken', token)];
              if (email) {
                storagePromises.push(AsyncStorage.setItem('userEmail', email));
              }
              if (refreshToken) {
                storagePromises.push(AsyncStorage.setItem('refreshToken', refreshToken));
              }
              if (fcmToken) {
                storagePromises.push(AsyncStorage.setItem('fcmToken', fcmToken));
              }
              await Promise.all(storagePromises);

              // Connect socket
              dispatch({
                type: 'SOCKET_CONNECT',
                payload: { token },
              });

              // Sync FCM token in background (non-blocking)
              syncFcmToken().catch(err =>
                console.log('Background FCM sync error:', err?.message)
              );

              // Fetch user profile in background (non-blocking, does not hold navigation hostage)
              dispatch(
                httpRequest({
                  key: API_END_POINTS.userGetMe.KEY,
                  onSuccess: res => {
                    console.log(`[VERIFY_OTP ${new Date().toISOString()}] userGetMe background fetch success:`, res);
                  },
                  onError: err => {
                    console.log(`[VERIFY_OTP ${new Date().toISOString()}] userGetMe background fetch error (non-fatal):`, err?.message);
                  },
                }),
              );

              // Navigate immediately!
              console.log(`[VERIFY_OTP ${new Date().toISOString()}] Navigating to UserDashboard...`);
              setLoading(false);
              verifyInProgress.current = false;

              toast.success('Welcome to Rankers!');

              navigation.reset({
                index: 0,
                routes: [{ name: 'UserDashboard' }],
              });
            } catch (innerError) {
              console.log('Error inside verify onSuccess handler:', innerError);
              setLoading(false);
              verifyInProgress.current = false;
              toast.error('An error occurred while saving your session. Please try again.');
            }
          },

          onError: (error) => {
            console.log(`[VERIFY_OTP ${new Date().toISOString()}] userVerifyOtp response ERROR:`, error);
            setLoading(false);
            verifyInProgress.current = false;
            setOtp('');

            const errMsg =
              error?.message ||
              error?.data?.message ||
              'Unable to verify OTP. Please try again.';
            toast.error(errMsg);
          },
        }),
      );
    } catch (outerError) {
      console.log('Unexpected error before dispatching verify:', outerError);
      setLoading(false);
      verifyInProgress.current = false;
      toast.error('Failed to initiate verification. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.backgroundBase} />

      <Animated.View style={styles.bgShapeLeft} />

      <Animated.View style={styles.bgShapeRight} />

      <View style={styles.overlay} />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SlideInView from="bottom" distance={16} duration={350} style={{ width: '100%' }}>
          <View style={styles.card}>
            <View style={styles.logoWrapper}>
              <Image
                source={require('../../assets/rankers.jpg')}
                style={styles.logo}
                resizeMode="cover"
              />

              <View style={styles.badge}>
                <Text style={styles.badgeText}>LEARNING APP</Text>
              </View>
            </View>

            <View style={styles.headingContainer}>
              <Text style={styles.title}>Verify OTP</Text>

              <Text style={styles.subtitle}>Enter the 6-digit OTP sent to</Text>

              <Text style={styles.emailText}>{email}</Text>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Verification Code</Text>

              <TextInput
                style={styles.input}
                placeholder="Enter 6-digit OTP"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={otp}
                onChangeText={text => {
                  const numericValue = text.replace(/[^0-9]/g, '').slice(0, 6);

                  setOtp(numericValue);

                  if (timerRef.current) {
                    clearTimeout(timerRef.current);
                    timerRef.current = null;
                  }

                  if (numericValue.length === 6 && !verifyInProgress.current && !loading) {
                    timerRef.current = setTimeout(() => {
                      handleVerify(numericValue);
                    }, 100);
                  }
                }}
                keyboardType="number-pad"
                maxLength={6}
                editable={!loading}
                autoFocus
                selectionColor="#4FACFE"
                textAlign="center"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                returnKeyType="done"
                onSubmitEditing={() => {
                  if (otp.length === 6 && !verifyInProgress.current && !loading) {
                    handleVerify(otp);
                  }
                }}
                blurOnSubmit
              />
            </View>

            <AnimatedPressable
              scaleTo={0.98}
              style={[
                styles.verifyButton,
                loading && styles.verifyButtonDisabled,
              ]}
              onPress={() => handleVerify(otp)}
              disabled={loading}
            >
              {loading ? (
                <View style={styles.loaderContainer}>
                  <View style={styles.loader} />

                  <Text style={styles.buttonText}>Verifying...</Text>
                </View>
              ) : (
                <Text style={styles.buttonText}>Verify OTP</Text>
              )}
            </AnimatedPressable>

            <AnimatedPressable
              scaleTo={0.98}
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={loading}
            >
              <Text style={styles.backText}>← Back to Login</Text>
            </AnimatedPressable>
          </View>
        </SlideInView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    overflow: 'hidden',
  },

  backgroundBase: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F172A',
  },

  bgShapeLeft: {
    position: 'absolute',
    width: 300,
    height: 300,
    left: -100,
    top: -50,
    backgroundColor: '#3B82F6',
    borderRadius: 150,
    opacity: 0.15,
  },

  bgShapeRight: {
    position: 'absolute',
    width: 400,
    height: 400,
    right: -150,
    bottom: -100,
    backgroundColor: '#8B5CF6',
    borderRadius: 200,
    opacity: 0.15,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    zIndex: 1,
    pointerEvents: 'none',
  },

  keyboardContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },

  card: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',

    paddingHorizontal: 28,
    paddingVertical: 36,

    borderRadius: 24,

    backgroundColor: 'rgba(30, 41, 59, 0.7)',

    borderWidth: 1,

    borderColor: 'rgba(255,255,255,0.1)',

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 20,
    },

    shadowOpacity: 0.4,
    shadowRadius: 30,

    elevation: 20,
  },

  logoWrapper: {
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
  },

  logo: {
    width: 85,
    height: 85,

    borderRadius: 22,

    borderWidth: 2,
    borderColor: '#3B82F6',
  },

  badge: {
    position: 'absolute',

    bottom: -10,

    backgroundColor: '#3B82F6',

    paddingHorizontal: 12,
    paddingVertical: 4,

    borderRadius: 12,
  },

  badgeText: {
    color: '#FFFFFF',

    fontSize: 10,

    fontWeight: '800',

    letterSpacing: 1,
  },

  headingContainer: {
    alignItems: 'center',

    marginBottom: 32,

    marginTop: 10,
  },

  title: {
    fontSize: 26,

    fontWeight: '800',

    color: '#F8FAFC',

    letterSpacing: 0.5,
  },

  subtitle: {
    marginTop: 8,

    fontSize: 14,

    color: '#94A3B8',

    textAlign: 'center',
  },

  emailText: {
    marginTop: 7,

    fontSize: 14,

    fontWeight: '700',

    color: '#4FACFE',

    textAlign: 'center',

    maxWidth: '100%',
  },

  inputContainer: {
    marginBottom: 28,
  },

  label: {
    fontSize: 13,

    fontWeight: '600',

    color: '#CBD5E1',

    marginBottom: 8,

    marginLeft: 4,
  },

  input: {
    height: 56,

    borderRadius: 14,

    borderWidth: 1.5,

    borderColor: 'rgba(59, 130, 246, 0.3)',

    backgroundColor: 'rgba(15, 23, 42, 0.5)',

    paddingHorizontal: 18,

    color: '#F8FAFC',

    fontSize: 20,

    fontWeight: '700',

    letterSpacing: 5,

    textAlign: 'center',

    includeFontPadding: false,
  },

  verifyButton: {
    height: 56,

    borderRadius: 14,

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: '#2563EB',

    shadowColor: '#3B82F6',

    shadowOffset: {
      width: 0,
      height: 6,
    },

    shadowOpacity: 0.4,

    shadowRadius: 12,

    elevation: 8,
  },

  verifyButtonDisabled: {
    backgroundColor: '#475569',

    shadowOpacity: 0,

    elevation: 0,
  },

  loaderContainer: {
    flexDirection: 'row',

    alignItems: 'center',

    gap: 10,
  },

  loader: {
    width: 20,

    height: 20,

    borderRadius: 10,

    borderWidth: 3,

    borderColor: 'rgba(255,255,255,0.3)',

    borderTopColor: '#FFFFFF',
  },

  buttonText: {
    color: '#FFFFFF',

    fontSize: 16,

    fontWeight: '700',

    letterSpacing: 0.5,
  },

  backButton: {
    alignItems: 'center',

    marginTop: 20,
  },

  backText: {
    color: '#64748B',

    fontSize: 13,

    fontWeight: '600',
  },
});

export default VerifyOtpScreen;
