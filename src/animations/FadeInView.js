import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';
import { useReducedMotion } from './useReducedMotion';

/**
 * Reusable FadeInView component.
 * Smoothly animates opacity from 0 to 1 on mount.
 */
export const FadeInView = ({
  children,
  duration = ANIMATION_CONFIG.duration.normal,
  delay = 0,
  style,
  onAnimationEnd,
  ...rest
}) => {
  const reduceMotion = useReducedMotion();
  const opacityAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacityAnim.setValue(1);
      if (onAnimationEnd) onAnimationEnd();
      return;
    }

    opacityAnim.setValue(0);
    const animation = Animated.timing(opacityAnim, {
      toValue: 1,
      duration,
      delay,
      easing: ANIMATION_CONFIG.easing.easeOut,
      useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
    });

    animation.start(() => {
      if (onAnimationEnd) onAnimationEnd();
    });

    return () => {
      animation.stop();
    };
  }, [opacityAnim, duration, delay, reduceMotion, onAnimationEnd]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: opacityAnim,
        },
      ]}
      {...rest}
    >
      {children}
    </Animated.View>
  );
};

export default React.memo(FadeInView);
