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
  const isYearTitle = /^\d{4}$/.test(String(year || '').trim());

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
        useNativeDriver: false,
      }).start();
    }
  }, [percentage, progressAnim, reduceMotion]);

  const animatedWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const statusDotColor = isCompleted
    ? '#10B981'
    : isStarted
    ? '#6366F1'
    : '#64748B';

  return (
    <View
      style={[
        styles.cardContainer,
        isStarted && !isCompleted && styles.cardContainerActive,
        isCompleted && styles.cardContainerCompleted,
      ]}
    >
      {/* 1. HEADER: CATEGORY + TITLE + SOLVED STATUS */}
      <View style={styles.topRow}>
        <View style={styles.titleColumn}>
          <View style={styles.categoryBadge}>
            <MaterialIcons
              name={categoryLabel === 'NEET PYQ' ? 'event-note' : 'category'}
              size={11}
              color="#38BDF8"
            />
            <Text style={styles.categoryBadgeText}>{categoryLabel}</Text>
          </View>

          <Text
            numberOfLines={2}
            style={[styles.yearText, !isYearTitle && styles.topicText]}
          >
            {year}
          </Text>
        </View>

        <View style={styles.rightStatusCol}>
          <View
            style={[
              styles.solvedPill,
              isCompleted && styles.solvedPillCompleted,
              isStarted && !isCompleted && styles.solvedPillActive,
            ]}
          >
            <View
              style={[styles.statusDot, { backgroundColor: statusDotColor }]}
            />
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
          <Text
            style={[
              styles.percentText,
              isCompleted && styles.percentTextCompleted,
              isStarted && !isCompleted && styles.percentTextActive,
            ]}
          >
            {percentage}% complete
          </Text>
        </View>
      </View>

      {/* 2. FULL-WIDTH ANIMATED PROGRESS BAR */}
      <View style={styles.progressBarTrack}>
        <Animated.View
          style={[
            styles.progressBarFill,
            isCompleted && styles.progressBarFillCompleted,
            { width: animatedWidth },
          ]}
        />
      </View>

      {/* 3. CLEAN 3-COLUMN METRICS STRIP */}
      <View style={styles.statsStrip}>
        <View style={styles.statColumn}>
          <MaterialIcons
            name="help-outline"
            size={14}
            color={isDark ? '#94A3B8' : '#64748B'}
          />
          <Text style={styles.statTotalText}>Total: {safeTotal}</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statColumn}>
          <MaterialIcons name="check-circle" size={14} color="#10B981" />
          <Text style={styles.statDoneText}>Done: {safeSolved}</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statColumn}>
          <MaterialIcons name="hourglass-empty" size={14} color="#F59E0B" />
          <Text style={styles.statLeftText}>Left: {remaining}</Text>
        </View>
      </View>

      {/* 4. ACTION BUTTONS */}
      <View style={styles.actionsRow}>
        <AnimatedPressable
          scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
          style={[
            styles.primaryButton,
            isCompleted && styles.primaryButtonCompleted,
          ]}
          onPress={onStart}
        >
          <Text style={styles.primaryButtonText}>{primaryLabel}</Text>
          <MaterialIcons name="arrow-forward" size={16} color="#FFFFFF" />
        </AnimatedPressable>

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
                  !isStarted
                    ? 'rgba(148, 163, 184, 0.4)'
                    : isDark
                    ? '#CBD5E1'
                    : '#475569'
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
      borderColor: isDark ? 'rgba(51, 65, 85, 0.75)' : '#E2E8F0',
      borderRadius: 18,
      padding: 16,
      marginBottom: 14,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.28 : 0.06,
      shadowRadius: 10,
      elevation: 3,
    },

    cardContainerActive: {
      borderColor: isDark
        ? 'rgba(99, 102, 241, 0.45)'
        : 'rgba(99, 102, 241, 0.28)',
    },

    cardContainerCompleted: {
      borderColor: isDark
        ? 'rgba(16, 185, 129, 0.45)'
        : 'rgba(16, 185, 129, 0.30)',
    },

    topRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },

    titleColumn: {
      flex: 1,
    },

    categoryBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 4,
      paddingVertical: 3,
      paddingHorizontal: 8,
      borderRadius: 8,
      backgroundColor: isDark
        ? 'rgba(56, 189, 248, 0.12)'
        : 'rgba(14, 165, 233, 0.10)',
      marginBottom: 6,
    },

    categoryBadgeText: {
      fontSize: 10,
      fontWeight: '800',
      color: isDark ? '#38BDF8' : '#0284C7',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },

    yearText: {
      fontSize: 24,
      fontWeight: '800',
      color: isDark ? '#F8FAFC' : '#0F172A',
      letterSpacing: -0.3,
    },

    topicText: {
      fontSize: 17.5,
      lineHeight: 23,
    },

    rightStatusCol: {
      alignItems: 'flex-end',
    },

    solvedPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingVertical: 4,
      paddingHorizontal: 9,
      borderRadius: 100,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(148, 163, 184, 0.25)' : '#E2E8F0',
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.65)' : '#F8FAFC',
    },

    solvedPillActive: {
      borderColor: isDark ? 'rgba(99, 102, 241, 0.5)' : '#C7D2FE',
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
    },

    solvedPillCompleted: {
      borderColor: isDark ? 'rgba(16, 185, 129, 0.5)' : '#A7F3D0',
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
    },

    statusDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },

    solvedPillText: {
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? '#94A3B8' : '#64748B',
    },

    solvedPillTextActive: {
      color: isDark ? '#A5B4FC' : '#4338CA',
    },

    solvedPillTextCompleted: {
      color: '#10B981',
    },

    percentText: {
      fontSize: 10.5,
      fontWeight: '600',
      color: isDark ? '#64748B' : '#94A3B8',
      marginTop: 4,
    },

    percentTextActive: {
      color: isDark ? '#A5B4FC' : '#4F46E5',
    },

    percentTextCompleted: {
      color: '#10B981',
    },

    progressBarTrack: {
      width: '100%',
      height: 5,
      backgroundColor: isDark ? '#0F172A' : '#E2E8F0',
      borderRadius: 3,
      marginTop: 12,
      marginBottom: 12,
      overflow: 'hidden',
    },

    progressBarFill: {
      height: '100%',
      backgroundColor: '#6366F1',
      borderRadius: 3,
    },

    progressBarFillCompleted: {
      backgroundColor: '#10B981',
    },

    statsStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.7)' : '#F8FAFC',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(51, 65, 85, 0.7)' : '#E2E8F0',
      borderRadius: 12,
      paddingVertical: 9,
      paddingHorizontal: 10,
      marginBottom: 14,
    },

    statColumn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },

    statDivider: {
      width: 1,
      height: 14,
      backgroundColor: isDark ? '#334155' : '#CBD5E1',
    },

    statTotalText: {
      fontSize: 11.5,
      fontWeight: '600',
      color: isDark ? '#CBD5E1' : '#475569',
    },

    statDoneText: {
      fontSize: 11.5,
      fontWeight: '700',
      color: '#10B981',
    },

    statLeftText: {
      fontSize: 11.5,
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
      height: 43,
      backgroundColor: '#4F46E5',
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      shadowColor: '#4F46E5',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      elevation: 3,
    },

    primaryButtonCompleted: {
      backgroundColor: '#059669',
      shadowColor: '#059669',
    },

    primaryButtonText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: '#FFFFFF',
    },

    resetButton: {
      height: 43,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(71, 85, 105, 0.7)' : '#CBD5E1',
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
      color: isDark ? '#CBD5E1' : '#475569',
    },

    resetButtonTextDisabled: {
      color: isDark ? 'rgba(148, 163, 184, 0.4)' : '#CBD5E1',
    },
  });
