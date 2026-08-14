import React, {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';

import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import {
  useTheme,
} from '../context/ThemeContext';


// =====================================================
// NEETLoader
// -----------------------------------------------------
// - Background HAMESHA transparent hai — koi dark/light
//   overlay nahi dikhega. Sirf ek chhota "doctor" style
//   loader badge center me float karega, jab tak
//   visible=true hai (yani jab tak API response nahi aata).
// - Card ka size chhota rakha hai (140px) taaki peeche ka
//   content clearly dikhta rahe.
// =====================================================

const NEETLoader = ({
  visible = true,
  loadingText = 'Loading...',
  message, // backward-compatible prop name
}) => {

  const {
    theme,
    isDark,
  } = useTheme();

  const displayText = message || loadingText;

  const rotate = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const heartbeat = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;


  // =====================================================
  // ENTRY / EXIT FADE (chhota sa smooth fade, bg nahi
  // aata isliye ye sirf badge ka apna fade hai)
  // =====================================================

  useEffect(() => {

    Animated.timing(fade, {
      toValue: visible ? 1 : 0,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();

  }, [visible, fade]);


  // =====================================================
  // ANIMATIONS — ring rotate, icon pulse, heartbeat sweep
  // =====================================================

  useEffect(() => {

    if (!visible) {
      return;
    }

    rotate.setValue(0);
    pulse.setValue(1);
    heartbeat.setValue(0);

    const rotateAnimation = Animated.loop(
      Animated.timing(rotate, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.12,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    // Heartbeat / EKG-style sweeping highlight — doctor feel
    const heartbeatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(heartbeat, {
          toValue: 1,
          duration: 900,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(heartbeat, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    rotateAnimation.start();
    pulseAnimation.start();
    heartbeatAnimation.start();

    return () => {
      rotateAnimation.stop();
      pulseAnimation.stop();
      heartbeatAnimation.stop();
      rotate.stopAnimation();
      pulse.stopAnimation();
      heartbeat.stopAnimation();
    };

  }, [visible, rotate, pulse, heartbeat]);


  if (!visible) {
    return null;
  }


  // =====================================================
  // COLORS
  // =====================================================

  const primary =
    theme.primary || (isDark ? '#60a5fa' : '#2563eb');

  const card =
    theme.card || (isDark ? 'rgba(17,24,39,0.96)' : 'rgba(255,255,255,0.98)');

  const text =
    theme.text || (isDark ? '#f8fafc' : '#0f172a');

  const secondary =
    theme.textSecondary || (isDark ? '#94a3b8' : '#64748b');

  const rotateValue = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const heartbeatTranslate = heartbeat.interpolate({
    inputRange: [0, 1],
    outputRange: [-40, 40],
  });


  return (

    <View
      pointerEvents="box-none"
      style={styles.overlay}
    >

      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: card,
            borderColor: isDark ? '#1e293b' : '#e2e8f0',
            opacity: fade,
            transform: [
              {
                scale: fade.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.9, 1],
                }),
              },
            ],
          },
        ]}
      >

        {/* =================================================
            ICON — rotating scan ring + pulsing doctor icon
        ================================================= */}

        <View style={styles.loader}>

          <Animated.View
            style={[
              styles.ring,
              {
                borderTopColor: primary,
                borderRightColor: primary,
                transform: [{ rotate: rotateValue }],
              },
            ]}
          />

          <Animated.View
            style={[
              styles.iconBox,
              {
                backgroundColor: isDark ? '#1e293b' : '#eff6ff',
                transform: [{ scale: pulse }],
              },
            ]}
          >
            <MaterialIcons
              name="medical-services"
              size={22}
              color={primary}
            />
          </Animated.View>          

        </View>


        {/* =================================================
            LOADING TEXT
        ================================================= */}

        <Text
          numberOfLines={1}
          style={[styles.loadingText, { color: text }]}
        >
          {displayText}
        </Text>

        <Text style={[styles.subText, { color: secondary }]}>
          Please wait
        </Text>

      </Animated.View>

    </View>
  );
};


// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({

  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    // NOTE: backgroundColor intentionally NOT set here
    // -> stays fully transparent, no dim/backdrop ever.
  },

  card: {
    width: 140,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },

  loader: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },

  ring: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },

  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  ekgClip: {
    position: 'absolute',
    bottom: -6,
    width: 40,
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },

  ekgSweep: {
    width: 14,
    height: 2,
    borderRadius: 1,
  },

  loadingText: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },

  subText: {
    marginTop: 2,
    fontSize: 9,
    fontWeight: '500',
  },

});


export default NEETLoader;