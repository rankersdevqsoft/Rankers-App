import { Animated } from 'react-native';
import { ANIMATION_CONFIG } from './animationConfig';

/**
 * Reusable animation helper presets using React Native's Native Driver.
 */

export const fadeInPreset = (animatedValue, config = {}) => {
  const {
    duration = ANIMATION_CONFIG.duration.normal,
    easing = ANIMATION_CONFIG.easing.easeOut,
    useNativeDriver = ANIMATION_CONFIG.useNativeDriver,
    delay = 0,
  } = config;

  return Animated.timing(animatedValue, {
    toValue: 1,
    duration,
    delay,
    easing,
    useNativeDriver,
  });
};

export const fadeOutPreset = (animatedValue, config = {}) => {
  const {
    duration = ANIMATION_CONFIG.duration.quick,
    easing = ANIMATION_CONFIG.easing.accelerate,
    useNativeDriver = ANIMATION_CONFIG.useNativeDriver,
  } = config;

  return Animated.timing(animatedValue, {
    toValue: 0,
    duration,
    easing,
    useNativeDriver,
  });
};

export const slideUpPreset = (animatedTranslateY, config = {}) => {
  const {
    duration = ANIMATION_CONFIG.duration.normal,
    easing = ANIMATION_CONFIG.easing.easeOut,
    useNativeDriver = ANIMATION_CONFIG.useNativeDriver,
    delay = 0,
  } = config;

  return Animated.timing(animatedTranslateY, {
    toValue: 0,
    duration,
    delay,
    easing,
    useNativeDriver,
  });
};

export const scaleInPreset = (animatedScale, config = {}) => {
  const {
    duration = ANIMATION_CONFIG.duration.normal,
    easing = ANIMATION_CONFIG.easing.easeOut,
    useNativeDriver = ANIMATION_CONFIG.useNativeDriver,
    delay = 0,
  } = config;

  return Animated.timing(animatedScale, {
    toValue: 1,
    duration,
    delay,
    easing,
    useNativeDriver,
  });
};

export const pressInPreset = (animatedScale, targetScale = ANIMATION_CONFIG.scale.pressed) => {
  return Animated.timing(animatedScale, {
    toValue: targetScale,
    duration: ANIMATION_CONFIG.duration.instant,
    easing: ANIMATION_CONFIG.easing.easeOut,
    useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
  });
};

export const pressOutPreset = (animatedScale) => {
  return Animated.spring(animatedScale, {
    toValue: 1,
    tension: ANIMATION_CONFIG.spring.press.tension,
    friction: ANIMATION_CONFIG.spring.press.friction,
    useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
  });
};

export default {
  fadeInPreset,
  fadeOutPreset,
  slideUpPreset,
  scaleInPreset,
  pressInPreset,
  pressOutPreset,
};
