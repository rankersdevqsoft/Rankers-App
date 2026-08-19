import React, {useRef, useState} from 'react';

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

import {useDispatch} from 'react-redux';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {httpRequest} from '../../redux/Action';
import {API_END_POINTS} from '../../api/ApiEndPonts';

import {useToast} from '../../components/GlobalToast';

const VerifyOtpScreen = ({route, navigation}) => {
  const {email} = route.params || {};

  const dispatch = useDispatch();

  const toast = useToast();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  // =====================================================
  // PREVENT DUPLICATE API CALL
  // =====================================================

  const verifyInProgress = useRef(false);

  // =====================================================
  // VERIFY OTP
  // =====================================================

  const handleVerify = (otpValue = otp) => {
    // Prevent duplicate verification request
    if (verifyInProgress.current) {
      console.log(
        '⚠️ OTP verification already in progress',
      );

      return;
    }

    const trimmedOtp = otpValue.trim();

    // ===================================================
    // OTP VALIDATION
    // ===================================================

    if (!trimmedOtp || trimmedOtp.length !== 6) {
      toast.warning(
        'Please enter a valid 6-digit OTP code.',
      );

      return;
    }

    // ===================================================
    // LOCK VERIFICATION
    // ===================================================

    verifyInProgress.current = true;

    setLoading(true);

    console.log(
      '🚀 VERIFY OTP API CALL',
      trimmedOtp,
    );

    // ===================================================
    // VERIFY OTP API
    // ===================================================

    dispatch(
      httpRequest({
        key: API_END_POINTS.userVerifyOtp.KEY,

        data: {
          email,
          otp: trimmedOtp,
          accountType: 'User',
        },

        // =================================================
        // OTP SUCCESS
        // =================================================

        onSuccess: async response => {
          console.log(
            '✅ Verification Success:',
            response,
          );

          try {
            // =============================================
            // GET ACCESS TOKEN
            // =============================================

            const token =
              response?.accessToken ||
              response?.data?.accessToken ||
              response?.token ||
              response?.data?.token;

            console.log(
              '🔑 ACCESS TOKEN:',
              token ? 'FOUND' : 'NOT FOUND',
            );

            // =============================================
            // TOKEN NOT FOUND
            // =============================================

            if (!token) {
              console.log(
                '❌ Authentication token not found',
              );

              setLoading(false);

              verifyInProgress.current = false;

              toast.error(
                'Authentication token not found from server.',
              );

              navigation.replace('Login');

              return;
            }

            // =============================================
            // SAVE ACCESS TOKEN
            // =============================================

            await AsyncStorage.setItem(
              'accessToken',
              token,
            );

            console.log(
              '✅ ACCESS TOKEN SAVED IN ASYNC STORAGE',
            );

            // =============================================
            // GET REFRESH TOKEN
            // =============================================

            const refreshToken =
              response?.refreshToken ||
              response?.data?.refreshToken;

            // =============================================
            // SAVE REFRESH TOKEN
            // =============================================

            if (refreshToken) {
              await AsyncStorage.setItem(
                'refreshToken',
                refreshToken,
              );

              console.log(
                '✅ REFRESH TOKEN SAVED IN ASYNC STORAGE',
              );
            }

            // =============================================
            // NOW GET CURRENT USER
            // =============================================

            console.log(
              '👤 Fetching logged-in user...',
            );

            dispatch(
              httpRequest({
                key: API_END_POINTS.userGetMe.KEY,

                // =========================================
                // USER GET ME SUCCESS
                // =========================================

                onSuccess: userResponse => {
                  console.log(
                    '✅ USER DATA:',
                    userResponse,
                  );

                  setLoading(false);

                  verifyInProgress.current = false;

                  // =======================================
                  // SUCCESS TOAST
                  // =======================================

                  toast.success(
                    'Welcome to Rankers!',
                  );

                  // =======================================
                  // GO TO DASHBOARD
                  // =======================================

                  navigation.reset({
                    index: 0,

                    routes: [
                      {
                        name: 'UserDashboard',
                      },
                    ],
                  });
                },

                // =========================================
                // USER GET ME ERROR
                // =========================================

                onError: userError => {
                  console.log(
                    '❌ GET USER ERROR:',
                    userError,
                  );

                  setLoading(false);

                  verifyInProgress.current = false;

                  const message =
                    userError?.message ||
                    userError?.data?.message ||
                    userError?.response?.data?.message ||
                    'Unable to fetch user information.';

                  toast.error(message);

                  // Token already exists,
                  // but user data could not be fetched.
                  navigation.replace('Login');
                },
              }),
            );

          } catch (error) {
            console.log(
              '❌ Token verification error:',
              error,
            );

            setLoading(false);

            verifyInProgress.current = false;

            toast.error(
              'Unable to verify authentication.',
            );

            navigation.replace('Login');
          }
        },

        // =================================================
        // OTP ERROR
        // =================================================

        onError: error => {
          console.log(
            '❌ Verification Error:',
            error,
          );

          setLoading(false);
          verifyInProgress.current = false;
          setOtp('');

          const message =
            error?.message ||
            error?.data?.message ||
            error?.response?.data?.message ||
            'Unable to verify OTP. Please try again.';

          toast.error(message);

        },
      }),
    );
  };

  return (
    <View style={styles.container}>

      {/* ==========================================
          BACKGROUND
      ========================================== */}

      <View style={styles.backgroundBase} />

      <Animated.View style={styles.bgShapeLeft} />

      <Animated.View style={styles.bgShapeRight} />

      <View style={styles.overlay} />

      {/* ==========================================
          KEYBOARD CONTAINER
      ========================================== */}

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }>

        {/* ==========================================
            CARD
        ========================================== */}

        <View style={styles.card}>

          {/* ==========================================
              LOGO
          ========================================== */}

          <View style={styles.logoWrapper}>

            <Image
              source={require('../../assets/rankers.jpg')}
              style={styles.logo}
              resizeMode="cover"
            />

            <View style={styles.badge}>

              <Text style={styles.badgeText}>
                LEARNING APP
              </Text>

            </View>

          </View>

          {/* ==========================================
              HEADING
          ========================================== */}

          <View style={styles.headingContainer}>

            <Text style={styles.title}>
              Verify OTP
            </Text>

            <Text style={styles.subtitle}>
              Enter the 6-digit OTP sent to
            </Text>

            <Text style={styles.emailText}>
              {email}
            </Text>

          </View>

          {/* ==========================================
              OTP INPUT
          ========================================== */}

          <View style={styles.inputContainer}>

            <Text style={styles.label}>
              Verification Code
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter 6-digit OTP"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={otp}
              onChangeText={text => {
                const numericValue = text
                  .replace(/[^0-9]/g, '')
                  .slice(0, 6);

                setOtp(numericValue);

                // ======================================
                // AUTO VERIFY AFTER 6 DIGITS
                // ======================================

                if (
                  numericValue.length === 6 &&
                  !verifyInProgress.current
                ) {
                  setTimeout(() => {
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

              // Android / iOS
              returnKeyType="done"

              onSubmitEditing={() => {
                if (
                  otp.length === 6 &&
                  !verifyInProgress.current
                ) {
                  handleVerify(otp);
                }
              }}

              blurOnSubmit
            />

          </View>

          {/* ==========================================
              VERIFY BUTTON
          ========================================== */}

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.verifyButton,
              loading &&
                styles.verifyButtonDisabled,
            ]}
            onPress={() => handleVerify(otp)}
            disabled={loading}>

            {loading ? (

              <View style={styles.loaderContainer}>

                <View style={styles.loader} />

                <Text style={styles.buttonText}>
                  Verifying...
                </Text>

              </View>

            ) : (

              <Text style={styles.buttonText}>
                Verify OTP
              </Text>

            )}

          </TouchableOpacity>

          {/* ==========================================
              BACK TO LOGIN
          ========================================== */}

          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.backButton}
            onPress={() =>
              navigation.goBack()
            }
            disabled={loading}>

            <Text style={styles.backText}>
              ← Back to Login
            </Text>

          </TouchableOpacity>

        </View>

      </KeyboardAvoidingView>

    </View>
  );
};

// =====================================================
// STYLES
// SAME LOGIN / VERIFY UI
// =====================================================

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
    backgroundColor:
      'rgba(15, 23, 42, 0.6)',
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

    backgroundColor:
      'rgba(30, 41, 59, 0.7)',

    borderWidth: 1,

    borderColor:
      'rgba(255,255,255,0.1)',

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

    borderColor:
      'rgba(59, 130, 246, 0.3)',

    backgroundColor:
      'rgba(15, 23, 42, 0.5)',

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

    borderColor:
      'rgba(255,255,255,0.3)',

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