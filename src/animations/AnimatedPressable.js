import React, { useRef, useCallback } from 'react';
import { Animated, Pressable } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';
import { useReducedMotion } from './useReducedMotion';

const AnimatedTouchable = Animated.createAnimatedComponent(Pressable);

/**
 * Reusable AnimatedPressable component.
 * Provides subtle, tactile scale feedback (0.97 - 0.98) on press.
 * Runs 100% on native thread via useNativeDriver.
 * Preserves all standard Pressable / Touchable props and accessibility.
 *
 * @param {number} [props.scaleTo=0.98] Scale target when pressed
 * @param {boolean} [props.haptic=false]
 * @param {boolean} [props.disabled=false]
 */
export const AnimatedPressable = ({
  children,
  scaleTo = ANIMATION_CONFIG.scale.pressed,
  style,
  onPress,
  onPressIn,
  onPressOut,
  disabled = false,
  activeOpacity = 1,
  ...rest
}) => {
  const reduceMotion = useReducedMotion();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(
    (e) => {
      if (disabled) return;

      if (!reduceMotion) {
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: scaleTo,
            duration: ANIMATION_CONFIG.duration.instant,
            easing: ANIMATION_CONFIG.easing.easeOut,
            useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
          }),
          activeOpacity < 1
            ? Animated.timing(opacityAnim, {
                toValue: activeOpacity,
                duration: ANIMATION_CONFIG.duration.instant,
                useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
              })
            : null,
        ].filter(Boolean)).start();
      }

      if (onPressIn) onPressIn(e);
    },
    [disabled, reduceMotion, scaleAnim, opacityAnim, scaleTo, activeOpacity, onPressIn]
  );

  const handlePressOut = useCallback(
    (e) => {
      if (disabled) return;

      if (!reduceMotion) {
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: ANIMATION_CONFIG.spring.press.tension,
            friction: ANIMATION_CONFIG.spring.press.friction,
            useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
          }),
          activeOpacity < 1
            ? Animated.timing(opacityAnim, {
                toValue: 1,
                duration: ANIMATION_CONFIG.duration.instant,
                useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
              })
            : null,
        ].filter(Boolean)).start();
      }

      if (onPressOut) onPressOut(e);
    },
    [disabled, reduceMotion, scaleAnim, opacityAnim, activeOpacity, onPressOut]
  );

  return (
    <AnimatedTouchable
      disabled={disabled}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        typeof style === 'function' ? (state) => style(state) : style,
        {
          transform: [{ scale: reduceMotion ? 1 : scaleAnim }],
          opacity: activeOpacity < 1 ? opacityAnim : 1,
        },
      ]}
      {...rest}
    >
      {typeof children === 'function' ? (state) => children(state) : children}
    </AnimatedTouchable>
  );
};

export default React.memo(AnimatedPressable);
