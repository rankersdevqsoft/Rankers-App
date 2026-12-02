import React, {useEffect, useRef, useState} from 'react';

import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import {useNavigation} from '@react-navigation/native';
import {useDispatch, useSelector} from 'react-redux';

import {httpRequest} from '../../redux/Action';
import {API_END_POINTS} from '../../api/ApiEndPonts';

import {useToast} from '../../components/GlobalToast';
import { useTheme } from '../../context/ThemeContext';
import { AnimatedPressable, SlideInView } from '../../animations';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LoginScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const {theme, isDark} = useTheme();

  // Global Toast
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [statusModal, setStatusModal] = useState(null); // { code, title, message }

  // Redux state
  const loginState = useSelector(
    state => state.apiReducer?.userSendSignup || {},
  );

  const {loading} = loginState;

  // Floating background elements for a modern EdTech look
  const float1 = useRef(new Animated.Value(0)).current;
  const float2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateElement = (
      animation,
      duration,
      delay,
    ) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),

          Animated.timing(animation, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),

          Animated.timing(animation, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };

    animateElement(float1, 8000, 0);
    animateElement(float2, 10000, 1000);
  }, [float1, float2]);

  const handleLogin = () => {
    const trimmedEmail = email.trim();

    // ==============================
    // EMAIL REQUIRED
    // ==============================

    if (!trimmedEmail) {
      toast.warning(
        'Please enter your student email address.',
      );

      return;
    }

    // ==============================
    // EMAIL VALIDATION
    // ==============================

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      toast.warning(
        'Please enter a valid email address to continue.',
      );

      return;
    }

    // ==============================
    // SEND OTP
    // ==============================

    dispatch(
      httpRequest({
        key: API_END_POINTS.userSendSignup.KEY,

        data: {
          email: trimmedEmail,
        },

        // ==============================
        // SUCCESS
        // ==============================

        onSuccess: res => {
          console.log('OTP Sent:', res);

          AsyncStorage.setItem('userEmail', trimmedEmail).catch(() => {});

          toast.success(
            'OTP has been sent to your email. Get ready to learn!',
          );

          navigation.navigate('VerifyOTP', {
            email: trimmedEmail,
          });
        },

        // ==============================
        // ERROR
        // ==============================

        onError: err => {
          console.log('OTP Error:', err);

          const errData =
            err?.errorDetails?.data ||
            err?.response?.data ||
            err?.data ||
            {};
          const errCode = errData?.code;

          if (errCode === 'ACCOUNT_DELETED' || errCode === 'ACCOUNT_BLOCKED') {
            setStatusModal({
              code: errCode,
              supportEmail: errData?.supportEmail || '',
              title:
                errCode === 'ACCOUNT_DELETED'
                  ? 'Account Deleted'
                  : 'Account Blocked',
              message:
                errData?.message ||
                (errCode === 'ACCOUNT_DELETED'
                  ? 'Your account has been deleted. Please contact the admin to reactivate your account.'
                  : 'Your account has been deactivated by admin. Please contact support.'),
            });
            return;
          }

          const message =
            errData?.message ||
            err?.message ||
            'Failed to send OTP. Please try again.';

          toast.error(message);
        },
      }),
    );
  };

  // ==============================
  // FLOATING ANIMATIONS
  // ==============================

  const translateY1 = float1.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -40],
  });

  const translateY2 = float2.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 30],
  });

  return (
    <View style={styles.container}>

      {/* ==============================
          BACKGROUND EDTECH SHAPES
      ============================== */}

      <View style={styles.backgroundBase} />

      <Animated.View
        style={[
          styles.bgShapeLeft,
          {
            transform: [
              {
                translateY: translateY1,
              },
            ],
          },
        ]}
      />

      <Animated.View
        style={[
          styles.bgShapeRight,
          {
            transform: [
              {
                translateY: translateY2,
              },
            ],
          },
        ]}
      />

      <View style={styles.overlay} />

      {/* ==============================
          KEYBOARD CONTAINER
      ============================== */}

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }>

        {/* ==============================
            CARD
        ============================== */}

        <SlideInView from="bottom" distance={16} duration={350} style={{ width: '100%' }}>
          <View style={styles.card}>

            {/* ==============================
                LOGO
            ============================== */}

            <View style={styles.logoWrapper}>

              <Image
                source={require('../../assets/rankers.jpg')}
                style={styles.logo}
                resizeMode="cover"
              />

              {/* Optional badge for EdTech feel */}

              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  LEARNING APP
                </Text>
              </View>

            </View>

            {/* ==============================
                HEADING
            ============================== */}

            <View style={styles.headingContainer}>

              <Text style={styles.title}>
                Welcome to Rankers
              </Text>

              <Text style={styles.subtitle}>
                Empowering your educational journey.
              </Text>

            </View>

            {/* ==============================
                EMAIL INPUT
            ============================== */}

            <View style={styles.inputContainer}>

              <Text style={styles.label}>
                Student Email Address
              </Text>

              <TextInput
                style={styles.input}
                placeholder="student@rankers.edu"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                selectionColor="#4FACFE"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                blurOnSubmit={true}
              />

            </View>

            {/* ==============================
                LOGIN BUTTON
            ============================== */}

            <AnimatedPressable
              scaleTo={0.98}
              style={[
                styles.loginButton,
                loading &&
                  styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              disabled={loading}>

              {loading ? (

                <View style={styles.loaderContainer}>

                  <View style={styles.loader} />

                  <Text style={styles.buttonText}>
                    Sending OTP...
                  </Text>

                </View>

              ) : (

                <Text style={styles.buttonText}>
                  Start Learning
                </Text>

              )}

            </AnimatedPressable>

            {/* ==============================
                FOOTER
            ============================== */}

            <Text style={styles.footerText}>
              By continuing, you agree to our Terms of
              Service & Privacy Policy.
            </Text>

          </View>
        </SlideInView>

      </KeyboardAvoidingView>

      {/* ==============================
          ACCOUNT DELETED / BLOCKED MODAL
      ============================== */}
      <Modal
        visible={Boolean(statusModal)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setStatusModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <MaterialIcons
                name={
                  statusModal?.code === 'ACCOUNT_DELETED'
                    ? 'delete-forever'
                    : 'block'
                }
                size={30}
                color="#EF4444"
              />
            </View>

            <Text style={styles.modalTitle}>
              {statusModal?.title || 'Account Unavailable'}
            </Text>

            <Text style={styles.modalMessage}>{statusModal?.message}</Text>

            {Boolean(statusModal?.supportEmail) && (
              <View style={styles.modalContactBox}>
                <MaterialIcons name="support-agent" size={18} color="#38BDF8" />
                <View style={styles.modalContactTextWrap}>
                  <Text style={styles.modalContactLabel}>Admin / Support Contact</Text>
                  <Text style={styles.modalContactValue}>
                    {statusModal.supportEmail}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.modalPrimaryBtn}
              onPress={() => setStatusModal(null)}
            >
              <Text style={styles.modalPrimaryBtnText}>Okay, Got It</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
};

// =====================================================
// STYLES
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
    color: '#FFF',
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
    fontSize: 15,
  },

  loginButton: {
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

  loginButtonDisabled: {
    backgroundColor: '#475569',
    shadowOpacity: 0,
    elevation: 0,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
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

  footerText: {
    marginTop: 24,
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },

  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1E293B',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingHorizontal: 22,
    paddingVertical: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 20,
  },

  modalIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
    marginBottom: 8,
  },

  modalMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#CBD5E1',
    textAlign: 'center',
    marginBottom: 16,
  },

  modalContactBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(14, 165, 233, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 18,
  },

  modalContactTextWrap: {
    flex: 1,
  },

  modalContactLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },

  modalContactValue: {
    fontSize: 13,
    color: '#38BDF8',
    fontWeight: '700',
    marginTop: 1,
  },

  modalPrimaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },

});

export default LoginScreen;