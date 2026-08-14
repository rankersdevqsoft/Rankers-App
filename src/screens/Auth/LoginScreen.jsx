import React, {useEffect, useRef, useState} from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useDispatch, useSelector} from 'react-redux';

import {httpRequest} from '../../redux/Action'; // Apne action ka path check kar lein
import {API_END_POINTS} from '../../api/ApiEndPonts'; // Apne API endpoints ka path check kar lein
import {RootStackParamList} from '../../navigation/RootNavigator';

const LoginScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const [email, setEmail] = useState('');

  // Redux state se loading state access karna (jaise web mein kiya tha)
  const loginState = useSelector((state) => state.apiReducer?.userSendSignup|| {});
  const { loading } = loginState;

  // Bubble & Bottle animations (jaise pehle the)
  const bubble1 = useRef(new Animated.Value(0)).current;
  const bubble2 = useRef(new Animated.Value(0)).current;
  const bubble3 = useRef(new Animated.Value(0)).current;
  const bottle1 = useRef(new Animated.Value(0)).current;
  const bottle2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateBubble = (animation, duration, delay) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animation, {
            toValue: 1,
            duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(animation, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };

    animateBubble(bubble1, 7000, 0);
    animateBubble(bubble2, 9000, 1500);
    animateBubble(bubble3, 8000, 3000);
  }, [bubble1, bubble2, bubble3]);

  const handleLogin = () => {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      Alert.alert('Email Required', 'Please enter your email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    // Redux httpRequest dispatch pattern
    dispatch(
      httpRequest({
        key: API_END_POINTS.userSendSignup.KEY, 
        data: {
          email: trimmedEmail,
        },
        onSuccess: (res) => {
          console.log('OTP Sent:', res);
          Alert.alert(
            'Success 🚀',
            'OTP has been sent successfully.',
            [
              {
                text: 'Continue',
                onPress: () => {
                  navigation.navigate('VerifyOTP', {
                    email: trimmedEmail,
                  });
                },
              },
            ],
            { cancelable: false },
          );
        },
        onError: (err) => {
          console.log('OTP Error:', err);
          const message =
            err?.response?.data?.message ||
            err?.message ||
            'Failed to send OTP. Please try again.';
          Alert.alert('Error', message);
        },
      })
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.ocean} />
      <View style={styles.oceanLight} />
      <View style={styles.overlay} />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.card}>
          <View style={styles.logoWrapper}>
            <Image
              source={require('../../assets/rankers.jpg')}
              style={styles.logo}
              resizeMode="cover"
            />
          </View>

          <View style={styles.headingContainer}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Login with OTP</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="user@rankers.com"
              placeholderTextColor="rgba(255,255,255,0.45)"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              selectionColor="#FFFFFF"
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.loginButton,
              loading && styles.loginButtonDisabled,
            ]}
            onPress={handleLogin}
            disabled={loading}>
            {loading ? (
              <View style={styles.loaderContainer}>
                <View style={styles.loader} />
                <Text style={styles.buttonText}>Sending OTP...</Text>
              </View>
            ) : (
              <Text style={styles.buttonText}>Send OTP</Text>
            )}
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
    maxWidth: 420,
    alignSelf: 'center',
    paddingHorizontal: 26,
    paddingVertical: 32,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 15 },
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
    fontSize: 15,
  },
  loginButton: {
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0ea5e9',
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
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
    borderColor: 'rgba(255,255,255,0.4)',
    borderTopColor: '#FFFFFF',
  },
});

export default LoginScreen;