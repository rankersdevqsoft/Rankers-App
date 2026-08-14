import React, {
  useEffect,
  useRef,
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


const NEETLoader = ({
  visible = true,
  message = 'Preparing your dashboard...',
}) => {

  // =====================================================
  // THEME
  // =====================================================

  const {
    theme,
    isDark,
  } = useTheme();


  // =====================================================
  // ANIMATION VALUES
  // =====================================================

  const rotateAnim = useRef(
    new Animated.Value(0),
  ).current;

  const pulseAnim = useRef(
    new Animated.Value(1),
  ).current;

  const dot1Anim = useRef(
    new Animated.Value(0.35),
  ).current;

  const dot2Anim = useRef(
    new Animated.Value(0.35),
  ).current;

  const dot3Anim = useRef(
    new Animated.Value(0.35),
  ).current;


  // =====================================================
  // ANIMATIONS
  // =====================================================

  useEffect(() => {

    if (!visible) {
      return;
    }


    // =================================================
    // ROTATING RING
    // =================================================

    const rotation = Animated.loop(

      Animated.timing(
        rotateAnim,
        {
          toValue: 1,

          duration: 1200,

          easing: Easing.linear,

          useNativeDriver: true,
        },
      ),

    );


    // =================================================
    // ICON PULSE
    // =================================================

    const pulse = Animated.loop(

      Animated.sequence([

        Animated.timing(
          pulseAnim,
          {
            toValue: 1.08,

            duration: 650,

            easing: Easing.inOut(
              Easing.ease,
            ),

            useNativeDriver: true,
          },
        ),

        Animated.timing(
          pulseAnim,
          {
            toValue: 1,

            duration: 650,

            easing: Easing.inOut(
              Easing.ease,
            ),

            useNativeDriver: true,
          },
        ),

      ]),

    );


    // =================================================
    // DOT 1
    // =================================================

    const dot1 = Animated.loop(

      Animated.sequence([

        Animated.timing(
          dot1Anim,
          {
            toValue: 1,

            duration: 450,

            useNativeDriver: true,
          },
        ),

        Animated.timing(
          dot1Anim,
          {
            toValue: 0.35,

            duration: 450,

            useNativeDriver: true,
          },
        ),

      ]),

    );


    // =================================================
    // DOT 2
    // =================================================

    const dot2 = Animated.loop(

      Animated.sequence([

        Animated.delay(150),

        Animated.timing(
          dot2Anim,
          {
            toValue: 1,

            duration: 450,

            useNativeDriver: true,
          },
        ),

        Animated.timing(
          dot2Anim,
          {
            toValue: 0.35,

            duration: 450,

            useNativeDriver: true,
          },
        ),

      ]),

    );


    // =================================================
    // DOT 3
    // =================================================

    const dot3 = Animated.loop(

      Animated.sequence([

        Animated.delay(300),

        Animated.timing(
          dot3Anim,
          {
            toValue: 1,

            duration: 450,

            useNativeDriver: true,
          },
        ),

        Animated.timing(
          dot3Anim,
          {
            toValue: 0.35,

            duration: 450,

            useNativeDriver: true,
          },
        ),

      ]),

    );


    rotation.start();

    pulse.start();

    dot1.start();

    dot2.start();

    dot3.start();


    // =================================================
    // CLEANUP
    // =================================================

    return () => {

      rotation.stop();
      pulse.stop();
      dot1.stop();
      dot2.stop();
      dot3.stop();

      rotateAnim.stopAnimation();
      pulseAnim.stopAnimation();

      dot1Anim.stopAnimation();
      dot2Anim.stopAnimation();
      dot3Anim.stopAnimation();

    };

  }, [
    visible,
    rotateAnim,
    pulseAnim,
    dot1Anim,
    dot2Anim,
    dot3Anim,
  ]);


  // =====================================================
  // HIDE
  // =====================================================

  if (!visible) {
    return null;
  }


  // =====================================================
  // ROTATION
  // =====================================================

  const rotate =
    rotateAnim.interpolate({

      inputRange: [0, 1],

      outputRange: [
        '0deg',
        '360deg',
      ],

    });


  // =====================================================
  // THEME COLORS
  // =====================================================

  const overlayColor = isDark
    ? 'rgba(2, 6, 23, 0.78)'
    : 'rgba(15, 23, 42, 0.42)';


  const cardBackground =
    theme.card ||
    (
      isDark
        ? '#111827'
        : '#ffffff'
    );


  const primaryColor =
    theme.primary ||
    '#4f46e5';


  const textColor =
    theme.text ||
    (
      isDark
        ? '#f8fafc'
        : '#1e293b'
    );


  const secondaryTextColor =
    theme.textSecondary ||
    (
      isDark
        ? '#cbd5e1'
        : '#475569'
    );


  const mutedColor =
    theme.textMuted ||
    '#94a3b8';


  const iconBackground =
    isDark
      ? '#1e293b'
      : '#eef2ff';


  const ringSecondary =
    isDark
      ? '#818cf8'
      : '#a5b4fc';


  // =====================================================
  // UI
  // =====================================================

  return (

    <View
      style={[
        styles.overlay,
        {
          backgroundColor:
            overlayColor,
        },
      ]}>

      {/* =================================================
          LOADER CARD
      ================================================= */}

      <View
        style={[
          styles.loaderCard,
          {
            backgroundColor:
              cardBackground,

            borderColor:
              isDark
                ? '#334155'
                : '#e2e8f0',
          },
        ]}>

        {/* =============================================
            DOCTOR ICON
        ============================================= */}

        <View
          style={styles.iconWrapper}>

          {/* ROTATING RING */}

          <Animated.View
            style={[
              styles.outerRing,
              {
                borderTopColor:
                  primaryColor,

                borderBottomColor:
                  ringSecondary,

                transform: [
                  {
                    rotate,
                  },
                ],
              },
            ]}
          />

          {/* PULSING DOCTOR ICON */}

          <Animated.View
            style={[
              styles.iconContainer,
              {
                backgroundColor:
                  iconBackground,

                transform: [
                  {
                    scale:
                      pulseAnim,
                  },
                ],
              },
            ]}>

            <MaterialIcons
              name="health-and-safety"
              size={26}
              color={primaryColor}
            />

          </Animated.View>

        </View>


        {/* =================================================
            NEET
        ================================================= */}

        <Text
          style={[
            styles.title,
            {
              color:
                textColor,
            },
          ]}>

          NEET

        </Text>


        {/* =================================================
            SUBTITLE
        ================================================= */}

        <Text
          style={[
            styles.subtitle,
            {
              color:
                secondaryTextColor,
            },
          ]}>

          Preparing your learning space

        </Text>


        {/* =================================================
            MESSAGE
        ================================================= */}

        <Text
          style={[
            styles.message,
            {
              color:
                mutedColor,
            },
          ]}>

          {message}

        </Text>


        {/* =================================================
            ANIMATED DOTS
        ================================================= */}

        <View
          style={styles.dotsContainer}>

          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor:
                  primaryColor,

                opacity:
                  dot1Anim,

                transform: [
                  {
                    scale:
                      dot1Anim,
                  },
                ],
              },
            ]}
          />

          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor:
                  primaryColor,

                opacity:
                  dot2Anim,

                transform: [
                  {
                    scale:
                      dot2Anim,
                  },
                ],
              },
            ]}
          />

          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor:
                  primaryColor,

                opacity:
                  dot3Anim,

                transform: [
                  {
                    scale:
                      dot3Anim,
                  },
                ],
              },
            ]}
          />

        </View>

      </View>

    </View>
  );
};


// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({

  // ===================================================
  // OVERLAY
  // ===================================================

  overlay: {

    position: 'absolute',

    top: 0,
    left: 0,
    right: 0,
    bottom: 0,

    zIndex: 9999,

    justifyContent: 'center',

    alignItems: 'center',

  },


  // ===================================================
  // SMALL CARD
  // ===================================================

  loaderCard: {

    width: 235,

    paddingVertical: 22,

    paddingHorizontal: 18,

    borderRadius: 18,

    alignItems: 'center',

    justifyContent: 'center',

    borderWidth: 1,

    elevation: 14,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 7,
    },

    shadowOpacity: 0.16,

    shadowRadius: 15,

  },


  // ===================================================
  // ICON WRAPPER
  // ===================================================

  iconWrapper: {

    width: 64,

    height: 64,

    alignItems: 'center',

    justifyContent: 'center',

  },


  // ===================================================
  // ICON CIRCLE
  // ===================================================

  iconContainer: {

    width: 48,

    height: 48,

    borderRadius: 24,

    alignItems: 'center',

    justifyContent: 'center',

  },


  // ===================================================
  // ROTATING RING
  // ===================================================

  outerRing: {

    position: 'absolute',

    width: 62,

    height: 62,

    borderRadius: 31,

    borderWidth: 2.5,

    borderRightColor:
      'transparent',

    borderLeftColor:
      'transparent',

  },


  // ===================================================
  // TITLE
  // ===================================================

  title: {

    marginTop: 13,

    fontSize: 21,

    fontWeight: '900',

    letterSpacing: 2,

  },


  // ===================================================
  // SUBTITLE
  // ===================================================

  subtitle: {

    marginTop: 3,

    fontSize: 12,

    fontWeight: '700',

    textAlign: 'center',

  },


  // ===================================================
  // MESSAGE
  // ===================================================

  message: {

    marginTop: 5,

    fontSize: 10.5,

    lineHeight: 15,

    textAlign: 'center',

  },


  // ===================================================
  // DOTS
  // ===================================================

  dotsContainer: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    marginTop: 13,

    gap: 5,

  },


  // ===================================================
  // DOT
  // ===================================================

  dot: {

    width: 5.5,

    height: 5.5,

    borderRadius: 3,

  },

});


export default NEETLoader;