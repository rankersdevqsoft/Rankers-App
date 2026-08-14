import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch } from 'react-redux';

import { httpRequest } from '../../redux/Action';
import { API_END_POINTS } from '../../api/ApiEndPonts';

const VerifyOtpScreen = ({ route, navigation }) => {
  const { email } = route.params || {};

  const dispatch = useDispatch();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = () => {
    const trimmedOtp = otp.trim();

    if (!trimmedOtp || trimmedOtp.length !== 6) {
      Alert.alert('OTP Required', 'Please enter a valid 6-digit OTP code.');
      return;
    }

    setLoading(true);

    dispatch(
      httpRequest({
        key: API_END_POINTS.userVerifyOtp.KEY,

        data: {
          email,
          otp: trimmedOtp,
          accountType: 'User',
        },

        onSuccess: async response => {
          console.log('Verification Success:', response);

          try {
            const accessTokenFromResponse = response?.accessToken;

            const storedAccessToken = await AsyncStorage.getItem('accessToken');

            console.log(
              'Access Token From Response:',
              accessTokenFromResponse ? 'FOUND' : 'NOT FOUND',
            );

            console.log(
              'Access Token From Storage:',
              storedAccessToken ? 'FOUND' : 'NOT FOUND',
            );

            // ❌ Token nahi mila
            if (!accessTokenFromResponse || !storedAccessToken) {
              setLoading(false);

              Toast.show({
                type: 'error',
                text1: 'Login Failed',
                text2: 'Authentication token not found.',
              });

              navigation.replace('Login');
              return;
            }

            // ✅ Token mil gaya
            setLoading(false);

            Toast.show({
              type: 'success',
              text1: 'Login Successful',
              text2: 'Welcome to Rankers!',
            });

            navigation.replace('UserDashboard');
          } catch (error) {
            console.log('Token verification error:', error);

            setLoading(false);

            Toast.show({
              type: 'error',
              text1: 'Login Failed',
              text2: 'Unable to verify authentication.',
            });

            navigation.replace('Login');
          }
        },

        onError: error => {
          console.log('Verification Error:', error);

          setLoading(false);

          const message =
            error?.message ||
            error?.data?.message ||
            'Unable to verify OTP. Please try again.';

          Toast.show({
            type: 'error',
            text1: 'OTP Verification Failed',
            text2: message,
          });

          navigation.replace('Login');
        },
      }),
    );
  };
  return (
    <View style={styles.container}>
      {/* Background */}
      <View style={styles.ocean} />
      <View style={styles.oceanLight} />
      <View style={styles.overlay} />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.card}>
          {/* Logo */}
          <View style={styles.logoWrapper}>
            <Image
              source={require('../../assets/rankers.jpg')}
              style={styles.logo}
              resizeMode="cover"
            />
          </View>

          {/* Heading */}
          <View style={styles.headingContainer}>
            <Text style={styles.title}>Verify OTP</Text>

            <Text style={styles.subtitle}>Enter the 6-digit OTP sent to</Text>

            <Text style={styles.emailText}>{email}</Text>
          </View>

          {/* OTP Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Verification Code</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter 6-digit OTP"
              placeholderTextColor="rgba(255,255,255,0.45)"
              value={otp}
              onChangeText={text => {
                const numericValue = text.replace(/[^0-9]/g, '');
                setOtp(numericValue);
              }}
              keyboardType="number-pad"
              maxLength={6}
              editable={!loading}
              autoFocus
              selectionColor="#FFFFFF"
            />
          </View>

          {/* Verify Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.verifyButton,
              loading && styles.verifyButtonDisabled,
            ]}
            onPress={handleVerify}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Verifying...' : 'Verify OTP'}
            </Text>
          </TouchableOpacity>

          {/* Back */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            disabled={loading}
          >
            <Text style={styles.backText}>← Back to Login</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#031b2e',
    overflow: 'hidden',
  },

  ocean: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#063b5c',
  },

  oceanLight: {
    position: 'absolute',
    width: '180%',
    height: '70%',
    left: '-40%',
    bottom: '-10%',
    backgroundColor: 'rgba(0, 183, 255, 0.22)',
    borderRadius: 500,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 8, 20, 0.42)',
    zIndex: 1,
  },

  keyboardContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },

  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',

    paddingHorizontal: 26,
    paddingVertical: 32,

    borderRadius: 28,

    backgroundColor: 'rgba(255,255,255,0.12)',

    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 15,
    },
    shadowOpacity: 0.35,
    shadowRadius: 25,

    elevation: 15,
  },

  logoWrapper: {
    alignItems: 'center',
    marginBottom: 24,
  },

  logo: {
    width: 90,
    height: 90,

    borderRadius: 20,

    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },

  headingContainer: {
    alignItems: 'center',
    marginBottom: 28,
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
  },

  emailText: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '700',
    color: '#38bdf8',
    textAlign: 'center',
  },

  inputContainer: {
    marginBottom: 24,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 9,
  },

  input: {
    height: 54,

    borderRadius: 14,

    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',

    backgroundColor: 'rgba(255,255,255,0.10)',

    paddingHorizontal: 16,

    color: '#FFFFFF',

    fontSize: 20,
    fontWeight: '700',

    letterSpacing: 7,

    textAlign: 'center',
  },

  verifyButton: {
    height: 56,

    borderRadius: 14,

    alignItems: 'center',
    justifyContent: 'center',

    backgroundColor: '#0ea5e9',

    shadowColor: '#0ea5e9',

    shadowOffset: {
      width: 0,
      height: 8,
    },

    shadowOpacity: 0.35,
    shadowRadius: 12,

    elevation: 8,
  },

  verifyButtonDisabled: {
    opacity: 0.7,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  backButton: {
    alignItems: 'center',
    marginTop: 20,
  },

  backText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default VerifyOtpScreen;
