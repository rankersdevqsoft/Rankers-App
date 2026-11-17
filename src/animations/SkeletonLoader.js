import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';
import { useReducedMotion } from './useReducedMotion';
import { useTheme } from '../context/ThemeContext';

/**
 * Reusable SkeletonLoader component for data fetching placeholders.
 * Smoothly pulses opacity on the native thread.
 *
 * @param {number|string} [props.width='100%']
 * @param {number|string} [props.height=20]
 * @param {number} [props.borderRadius=8]
 */
export const SkeletonLoader = ({
  width = '100%',
  height = 20,
  borderRadius = 8,
  style,
  ...rest
}) => {
  const { isDark } = useTheme();
  const reduceMotion = useReducedMotion();
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (reduceMotion) {
      pulseAnim.setValue(0.6);
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.85,
          duration: 750,
          easing: ANIMATION_CONFIG.easing.easeOut,
          useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 750,
          easing: ANIMATION_CONFIG.easing.easeOut,
          useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
        }),
      ])
    );

    pulse.start();

    return () => {
      pulse.stop();
    };
  }, [pulseAnim, reduceMotion]);

  const baseColor = isDark ? '#334155' : '#E2E8F0';

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          backgroundColor: baseColor,
          opacity: reduceMotion ? 0.6 : pulseAnim,
        },
        style,
      ]}
      {...rest}
    />
  );
};

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden',
  },
});

export default React.memo(SkeletonLoader);
