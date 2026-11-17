import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';
import { useReducedMotion } from './useReducedMotion';

/**
 * Reusable ScaleInView component.
 * Scale from initialScale (default 0.95) to 1.0 along with opacity fade-in.
 */
export const ScaleInView = ({
  children,
  initialScale = ANIMATION_CONFIG.scale.modalInitial,
  duration = ANIMATION_CONFIG.duration.normal,
  delay = 0,
  style,
  onAnimationEnd,
  ...rest
}) => {
  const reduceMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      if (onAnimationEnd) onAnimationEnd();
      return;
    }

    progress.setValue(0);
    const animation = Animated.timing(progress, {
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
  }, [progress, duration, delay, reduceMotion, onAnimationEnd]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              scale: reduceMotion
                ? 1
                : progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [initialScale, 1],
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

export default React.memo(ScaleInView);
