import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';
import { useReducedMotion } from './useReducedMotion';

/**
 * AnimatedScreen wrapper.
 * Provides subtle fade + translateY entrance on screen mount.
 * Duration: 320ms, smooth ease-out curve.
 * Zero layout shift, 100% native thread execution.
 */
export const AnimatedScreen = ({
  children,
  style,
  distance = ANIMATION_CONFIG.distance.screenEntrance,
  duration = ANIMATION_CONFIG.duration.normal,
  delay = 0,
  ...rest
}) => {
  const reduceMotion = useReducedMotion();
  const transitionAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      transitionAnim.setValue(1);
      return;
    }

    transitionAnim.setValue(0);
    const anim = Animated.timing(transitionAnim, {
      toValue: 1,
      duration,
      delay,
      easing: ANIMATION_CONFIG.easing.easeOut,
      useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
    });

    anim.start();

    return () => {
      anim.stop();
    };
  }, [transitionAnim, duration, delay, reduceMotion]);

  return (
    <Animated.View
      style={[
        styles.screen,
        style,
        {
          opacity: transitionAnim,
          transform: [
            {
              translateY: reduceMotion
                ? 0
                : transitionAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [distance, 0],
                  }),
            },
          ],
        },
      ]}
      {...rest}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});

export default React.memo(AnimatedScreen);
