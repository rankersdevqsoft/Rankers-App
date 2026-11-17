import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';
import { useReducedMotion } from './useReducedMotion';

/**
 * Reusable SlideInView component.
 * Slides and fades in smoothly from a specified direction.
 *
 * @param {'bottom' | 'top' | 'left' | 'right'} [props.from='bottom']
 * @param {number} [props.distance=16]
 * @param {number} [props.duration=320]
 * @param {number} [props.delay=0]
 */
export const SlideInView = ({
  children,
  from = 'bottom',
  distance = ANIMATION_CONFIG.distance.standard,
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

  const getTransform = () => {
    if (reduceMotion) return [];

    switch (from) {
      case 'top':
        return [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-distance, 0],
            }),
          },
        ];
      case 'left':
        return [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-distance, 0],
            }),
          },
        ];
      case 'right':
        return [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [distance, 0],
            }),
          },
        ];
      case 'bottom':
      default:
        return [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [distance, 0],
            }),
          },
        ];
    }
  };

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: getTransform(),
        },
      ]}
      {...rest}
    >
      {children}
    </Animated.View>
  );
};

export default React.memo(SlideInView);
