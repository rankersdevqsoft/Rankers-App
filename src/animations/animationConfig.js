import { Easing, Platform } from 'react-native';

/**
 * Standard Animation Configurations for Rankers Mobile App
 * Ensures consistent timing, curves, and distances across all components.
 */
export const ANIMATION_CONFIG = {
  // Durations (in ms)
  duration: {
    instant: 150,
    quick: 220,
    normal: 320,
    smooth: 380,
    relaxed: 450,
    staggerDelay: 60,
  },

  // Easing curves
  easing: {
    // Premium smooth ease-out curves
    easeOut: Easing.bezier(0.16, 1, 0.3, 1),
    standard: Easing.bezier(0.2, 0, 0, 1),
    accelerate: Easing.bezier(0.4, 0, 1, 1),
    decelerate: Easing.bezier(0, 0, 0.2, 1),
    gentle: Easing.out(Easing.cubic),
  },

  // Spring configurations (natural and damped - no excessive bounce)
  spring: {
    press: {
      tension: 120,
      friction: 12,
      useNativeDriver: true,
    },
    modal: {
      tension: 100,
      friction: 11,
      useNativeDriver: true,
    },
    gentle: {
      tension: 80,
      friction: 10,
      useNativeDriver: true,
    },
  },

  // Distances (in px)
  distance: {
    subtle: 8,
    standard: 14,
    medium: 20,
    screenEntrance: 16,
  },

  // Scale multipliers
  scale: {
    pressed: 0.98,
    cardPressed: 0.975,
    buttonPressed: 0.97,
    modalInitial: 0.95,
  },

  // Native driver default
  useNativeDriver: Platform.OS !== 'web',
};

export default ANIMATION_CONFIG;
