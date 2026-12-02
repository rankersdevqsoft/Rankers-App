import React, { useRef, useState } from 'react';

import {
  ActivityIndicator,
  Animated,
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
  const [reactivatePrompt, setReactivatePrompt] = useState(null); // { otp, daysRemaining, deactivatedAt }
  const [reactivating, setReactivating] = useState(false);
  const [activatedModal, setActivatedModal] = useState(false);
  const [statusModal, setStatusModal] = useState(null); // { code, title, message }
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

  const handleVerify = async (otpValue = otp, confirmReactivate = false) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (verifyInProgress.current || (loading && !confirmReactivate)) return;

    const trimmedOtp = String(otpValue || '').trim();

    if (!trimmedOtp || trimmedOtp.length !== 6) {
      toast.warning('Please enter a valid 6-digit OTP code.');
      return;
    }

    const tStart = new Date().toISOString();
    console.log(`[VERIFY_OTP ${tStart}] Button pressed / verification triggered with OTP:`, trimmedOtp);

    verifyInProgress.current = true;
    if (confirmReactivate) {
      setReactivating(true);
    } else {
      setLoading(true);
    }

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
            ...(confirmReactivate ? { confirmReactivate: true } : {}),
          },

          onSuccess: async (response) => {
            console.log(`[VERIFY_OTP ${new Date().toISOString()}] userVerifyOtp response SUCCESS:`, response);
            try {
              const resBody = response?.data || response || {};
              if (resBody?.requiresReactivation) {
                setLoading(false);
                setReactivating(false);
                verifyInProgress.current = false;
                setReactivatePrompt({
                  otp: trimmedOtp,
                  daysRemaining: resBody?.daysRemaining ?? 30,
                  deactivatedAt: resBody?.deactivatedAt || null,
                });
                return;
              }

              const token = extractToken(response, [
                'accessToken',
                'token',
                'authToken',
                'jwt',
              ]);

              if (!token) {
                setLoading(false);
                setReactivating(false);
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

              setLoading(false);
              setReactivating(false);
              verifyInProgress.current = false;

              const wasReactivated = Boolean(
                confirmReactivate ||
                  response?.reactivated ||
                  resBody?.reactivated,
              );

              if (wasReactivated) {
                setReactivatePrompt(null);
                setActivatedModal(true);
                return;
              }

              // Navigate immediately for normal active logins!
              console.log(`[VERIFY_OTP ${new Date().toISOString()}] Navigating to UserDashboard...`);
              toast.success('Welcome to Rankers!');

              navigation.reset({
                index: 0,
                routes: [{ name: 'UserDashboard' }],
              });
            } catch (innerError) {
              console.log('Error inside verify onSuccess handler:', innerError);
              setLoading(false);
              setReactivating(false);
              verifyInProgress.current = false;
              toast.error('An error occurred while saving your session. Please try again.');
            }
          },

          onError: (error) => {
            console.log(`[VERIFY_OTP ${new Date().toISOString()}] userVerifyOtp response ERROR:`, error);
            setLoading(false);
            setReactivating(false);
            verifyInProgress.current = false;
            setReactivatePrompt(null);
            setOtp('');

            const errData =
              error?.errorDetails?.data ||
              error?.response?.data ||
              error?.data ||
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

            const errMsg =
              errData?.message ||
              error?.message ||
              'Unable to verify OTP. Please try again.';
            toast.error(errMsg);
          },
        }),
      );
    } catch (outerError) {
      console.log('Unexpected error before dispatching verify:', outerError);
      setLoading(false);
      setReactivating(false);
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

      {/* ==============================
          MODAL 1: CONFIRM REACTIVATION OF DEACTIVATED ACCOUNT
      ============================== */}
      <Modal
        visible={Boolean(reactivatePrompt)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!reactivating) {
            setReactivatePrompt(null);
            navigation.goBack();
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.amberModalBorder]}>
            <View style={[styles.modalIconCircle, styles.amberIconBg]}>
              <MaterialIcons name="restore" size={30} color="#F59E0B" />
            </View>

            <Text style={styles.modalTitle}>Reactivate Your Account?</Text>

            <Text style={styles.modalMessage}>
              Your account is currently deactivated. You have{' '}
              <Text style={styles.boldHighlight}>
                {reactivatePrompt?.daysRemaining || 30} day
                {(reactivatePrompt?.daysRemaining || 30) === 1 ? '' : 's'}
              </Text>{' '}
              left in your 30-day grace period before it is deleted.
              {'\n\n'}
              Do you want to reactivate your account and log in now?
            </Text>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={reactivating}
                style={styles.modalSecondaryBtn}
                onPress={() => {
                  setReactivatePrompt(null);
                  navigation.goBack();
                }}
              >
                <Text style={styles.modalSecondaryText}>Keep Deactivated</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={reactivating}
                style={[
                  styles.modalPrimaryBtn,
                  styles.emeraldPrimaryBtn,
                  reactivating && styles.disabledBtn,
                ]}
                onPress={() => handleVerify(reactivatePrompt?.otp, true)}
              >
                {reactivating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalPrimaryBtnText}>Yes, Reactivate</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==============================
          MODAL 2: ACCOUNT ACTIVATED CONFIRMATION
      ============================== */}
      <Modal
        visible={activatedModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          setActivatedModal(false);
          navigation.reset({
            index: 0,
            routes: [{ name: 'UserDashboard' }],
          });
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.emeraldModalBorder]}>
            <View style={[styles.modalIconCircle, styles.emeraldIconBg]}>
              <MaterialIcons name="check-circle" size={32} color="#10B981" />
            </View>

            <Text style={styles.modalTitle}>Account Activated!</Text>

            <Text style={styles.modalMessage}>
              Welcome back! Your account is now active again and your profile &
              test history are ready.
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.modalFullBtn, styles.emeraldPrimaryBtn]}
              onPress={() => {
                setActivatedModal(false);
                toast.success('Welcome back! Your account is active.');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'UserDashboard' }],
                });
              }}
            >
              <Text style={styles.modalPrimaryBtnText}>Continue to App</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ==============================
          MODAL 3: DELETED / BLOCKED ACCOUNT CONTACT ADMIN
      ============================== */}
      <Modal
        visible={Boolean(statusModal)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          setStatusModal(null);
          navigation.goBack();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.redModalBorder]}>
            <View style={[styles.modalIconCircle, styles.redIconBg]}>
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
              style={[styles.modalFullBtn, styles.redPrimaryBtn]}
              onPress={() => {
                setStatusModal(null);
                navigation.goBack();
              }}
            >
              <Text style={styles.modalPrimaryBtnText}>Back to Login</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.80)',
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
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 22,
    paddingVertical: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 20,
  },

  amberModalBorder: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },

  emeraldModalBorder: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },

  redModalBorder: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },

  modalIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  amberIconBg: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
  },

  emeraldIconBg: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },

  redIconBg: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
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
    marginBottom: 18,
  },

  boldHighlight: {
    color: '#FBBF24',
    fontWeight: '800',
  },

  modalButtonRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },

  modalSecondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#475569',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  modalSecondaryText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },

  modalPrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  modalFullBtn: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emeraldPrimaryBtn: {
    backgroundColor: '#10B981',
  },

  redPrimaryBtn: {
    backgroundColor: '#EF4444',
  },

  disabledBtn: {
    opacity: 0.65,
  },

  modalPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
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
});

export default VerifyOtpScreen;
