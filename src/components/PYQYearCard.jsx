import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../context/ThemeContext';
import { AnimatedPressable } from '../animations/AnimatedPressable';
import { ANIMATION_CONFIG } from '../animations/animationConfig';
import { useReducedMotion } from '../animations/useReducedMotion';

/**
 * Reusable Card component for NEET PYQ Years (matching Web / Design screenshot)
 * Enhanced with smooth native press micro-interactions and animated progress bar.
 *
 * @param {Object} props
 * @param {string|number} props.year - Year (e.g. "2017")
 * @param {number} props.total - Total questions available
 * @param {number} props.solved - Total questions solved
 * @param {Function} props.onStart - Callback for Start / Continue button
 * @param {Function} props.onReset - Callback for Reset button
 * @param {boolean} [props.isResetting] - Loading state for reset action
 * @param {string} [props.categoryLabel="NEET PYQ"] - Category badge text
 */
const PYQYearCard = ({
  year,
  total = 0,
  solved = 0,
  onStart,
  onReset,
  isResetting = false,
  categoryLabel = 'NEET PYQ',
}) => {
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);
  const reduceMotion = useReducedMotion();

  const safeTotal = Math.max(0, Number(total) || 0);
  const safeSolved = Math.min(safeTotal, Math.max(0, Number(solved) || 0));
  const remaining = Math.max(0, safeTotal - safeSolved);
  const percentage =
    safeTotal > 0 ? Math.round((safeSolved / safeTotal) * 100) : 0;

  const isCompleted = safeTotal > 0 && safeSolved >= safeTotal;
  const isStarted = safeSolved > 0;

  const primaryLabel = isCompleted
    ? 'Review Test'
    : isStarted
    ? 'Continue Test'
    : 'Start Mock Test';

  // Animated progress width
  const progressAnim = useRef(new Animated.Value(reduceMotion ? percentage : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progressAnim.setValue(percentage);
    } else {
      Animated.timing(progressAnim, {
        toValue: percentage,
        duration: ANIMATION_CONFIG.duration.smooth,
        easing: ANIMATION_CONFIG.easing.easeOut,
        useNativeDriver: false, // width interpolation
      }).start();
    }
  }, [percentage, progressAnim, reduceMotion]);

  const animatedWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.cardContainer}>
      {/* 1. TOP HEADER ROW */}
      <View style={styles.topRow}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{categoryLabel}</Text>
        </View>

        <View style={styles.badgeProgressContainer}>
          <View
            style={[
              styles.solvedPill,
              isCompleted && styles.solvedPillCompleted,
              isStarted && !isCompleted && styles.solvedPillActive,
            ]}
          >
            <Text
              style={[
                styles.solvedPillText,
                isCompleted && styles.solvedPillTextCompleted,
                isStarted && !isCompleted && styles.solvedPillTextActive,
              ]}
            >
              Solved: {safeSolved}/{safeTotal}
            </Text>
          </View>

          {/* Mini progress bar below pill */}
          <View style={styles.progressBarTrack}>
            <Animated.View
              style={[
                styles.progressBarFill,
                isCompleted && styles.progressBarFillCompleted,
                { width: animatedWidth },
              ]}
            />
          </View>
        </View>
      </View>

      {/* 2. BIG YEAR TEXT */}
      <Text numberOfLines={1} style={styles.yearText}>
        {year}
      </Text>

      {/* 3. STATS CAPSULE ROW */}
      <View style={styles.statsCapsule}>
        {/* Total */}
        <View style={styles.statItem}>
          <MaterialIcons
            name="help-outline"
            size={13}
            color={isDark ? '#94A3B8' : '#64748B'}
          />
          <Text style={styles.statTotalText}>Total: {safeTotal}</Text>
        </View>

        <Text style={styles.statSeparator}>•</Text>

        {/* Done */}
        <View style={styles.statItem}>
          <MaterialIcons name="check-circle" size={13} color="#10B981" />
          <Text style={styles.statDoneText}>Done: {safeSolved}</Text>
        </View>

        <Text style={styles.statSeparator}>•</Text>

        {/* Left */}
        <View style={styles.statItem}>
          <MaterialIcons name="hourglass-empty" size={13} color="#F59E0B" />
          <Text style={styles.statLeftText}>Left: {remaining}</Text>
        </View>
      </View>

      {/* 4. BOTTOM BUTTONS ROW */}
      <View style={styles.actionsRow}>
        {/* Primary Action Button (Start / Continue) */}
        <AnimatedPressable
          scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
          style={styles.primaryButton}
          onPress={onStart}
        >
          <Text style={styles.primaryButtonText}>{primaryLabel}</Text>
          <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" />
        </AnimatedPressable>

        {/* Secondary Reset Button (Disabled when solved === 0) */}
        <AnimatedPressable
          scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
          disabled={!isStarted || isResetting}
          style={[
            styles.resetButton,
            (!isStarted || isResetting) && styles.resetButtonDisabled,
          ]}
          onPress={onReset}
        >
          {isResetting ? (
            <ActivityIndicator size="small" color="#94A3B8" />
          ) : (
            <>
              <MaterialIcons
                name="refresh"
                size={15}
                color={
                  !isStarted ? 'rgba(148, 163, 184, 0.4)' : isDark ? '#94A3B8' : '#64748B'
                }
              />
              <Text
                style={[
                  styles.resetButtonText,
                  !isStarted && styles.resetButtonTextDisabled,
                ]}
              >
                Reset
              </Text>
            </>
          )}
        </AnimatedPressable>
      </View>
    </View>
  );
};

export default React.memo(PYQYearCard);

const createStyles = (isDark) =>
  StyleSheet.create({
    cardContainer: {
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(51, 65, 85, 0.7)' : '#E2E8F0',
      borderRadius: 16,
      paddingVertical: 18,
      paddingHorizontal: 16,
      marginBottom: 16,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.35 : 0.08,
      shadowRadius: 8,
      elevation: 3,
    },

    topRow: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },

    categoryBadge: {
      paddingVertical: 3,
      paddingHorizontal: 8,
      borderRadius: 100,
      backgroundColor: 'rgba(56, 189, 248, 0.12)',
    },

    categoryBadgeText: {
      fontSize: 10.5,
      fontWeight: '800',
      color: '#38BDF8',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },

    badgeProgressContainer: {
      alignItems: 'flex-end',
      minWidth: 80,
    },

    solvedPill: {
      paddingVertical: 3,
      paddingHorizontal: 9,
      borderRadius: 100,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(148, 163, 184, 0.3)' : '#CBD5E1',
      backgroundColor: isDark ? 'rgba(148, 163, 184, 0.08)' : '#F1F5F9',
    },

    solvedPillActive: {
      borderColor: '#6366F1',
      backgroundColor: 'rgba(99, 102, 241, 0.15)',
    },

    solvedPillCompleted: {
      borderColor: '#10B981',
      backgroundColor: 'rgba(16, 185, 129, 0.15)',
    },

    solvedPillText: {
      fontSize: 10.5,
      fontWeight: '700',
      color: isDark ? '#94A3B8' : '#64748B',
    },

    solvedPillTextActive: {
      color: isDark ? '#A5B4FC' : '#4F46E5',
    },

    solvedPillTextCompleted: {
      color: '#10B981',
    },

    progressBarTrack: {
      width: 72,
      height: 3.5,
      backgroundColor: isDark ? '#334155' : '#E2E8F0',
      borderRadius: 2,
      marginTop: 5,
      overflow: 'hidden',
    },

    progressBarFill: {
      height: '100%',
      backgroundColor: '#6366F1',
      borderRadius: 2,
    },

    progressBarFillCompleted: {
      backgroundColor: '#10B981',
    },

    yearText: {
      fontSize: 32,
      fontWeight: '800',
      color: '#38BDF8',
      textAlign: 'center',
      marginVertical: 14,
      letterSpacing: 0.5,
    },

    statsCapsule: {
      alignSelf: 'center',
      maxWidth: '100%',
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      borderRadius: 100,
      paddingVertical: 6,
      paddingHorizontal: 14,
      marginBottom: 16,
    },

    statItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },

    statSeparator: {
      fontSize: 11,
      color: isDark ? '#475569' : '#CBD5E1',
      marginHorizontal: 8,
    },

    statTotalText: {
      fontSize: 11,
      fontWeight: '600',
      color: isDark ? '#94A3B8' : '#64748B',
    },

    statDoneText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#10B981',
    },

    statLeftText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#F59E0B',
    },

    actionsRow: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    primaryButton: {
      flex: 1,
      height: 42,
      backgroundColor: '#4F46E5',
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      shadowColor: '#4F46E5',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.35,
      shadowRadius: 6,
      elevation: 3,
    },

    primaryButtonText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },

    resetButton: {
      height: 42,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(71, 85, 105, 0.6)' : '#CBD5E1',
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#F8FAFC',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },

    resetButtonDisabled: {
      opacity: 0.4,
    },

    resetButtonText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: isDark ? '#94A3B8' : '#64748B',
    },

    resetButtonTextDisabled: {
      color: isDark ? 'rgba(148, 163, 184, 0.4)' : '#CBD5E1',
    },
  });
