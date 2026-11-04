import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../context/ThemeContext';

/**
 * Leave Test Session Confirmation Modal (Matches Web Parity & Screenshot)
 *
 * @param {Object} props
 * @param {boolean} props.visible - Modal visibility
 * @param {number} props.attemptedCount - Number of answered questions
 * @param {number} props.totalQuestions - Total questions in test
 * @param {number} props.currentIndex - Current question index (0-based)
 * @param {Function} props.onResume - Continue Solving handler
 * @param {Function} props.onSaveAndLeave - Save & Leave handler
 * @param {Function} props.onDiscardAndLeave - Discard Progress & Leave handler
 * @param {boolean} [props.isSaving=false] - Loading state for Save & Leave
 * @param {boolean} [props.isDiscarding=false] - Loading state for Discard & Leave
 */
const PYQLeaveModal = ({
  visible,
  attemptedCount = 0,
  totalQuestions = 0,
  currentIndex = 0,
  onResume,
  onSaveAndLeave,
  onDiscardAndLeave,
  isSaving = false,
  isDiscarding = false,
}) => {
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);

  const remainingCount = Math.max(0, totalQuestions - attemptedCount);
  const currentQDisplay = `${Math.min(currentIndex + 1, totalQuestions)}/${totalQuestions}`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onResume}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* 1. WARNING ICON CIRCLE */}
          <View style={styles.iconCircle}>
            <MaterialIcons name="warning" size={28} color="#F59E0B" />
          </View>

          {/* 2. TITLE */}
          <Text style={styles.title}>Leave Test Session?</Text>

          {/* 3. DESCRIPTION */}
          <Text style={styles.description}>
            Your progress has been{' '}
            <Text style={styles.boldDesc}>automatically saved</Text>. If you
            leave now, you can resume right where you left off when you return.
          </Text>

          {/* 4. STATS BOX */}
          <View style={styles.statsBox}>
            <View style={styles.statCol}>
              <Text style={styles.statVal}>{attemptedCount}</Text>
              <Text style={styles.statLbl}>ANSWERED</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCol}>
              <Text style={styles.statVal}>{remainingCount}</Text>
              <Text style={styles.statLbl}>REMAINING</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCol}>
              <Text style={styles.statVal}>{currentQDisplay}</Text>
              <Text style={styles.statLbl}>CURRENT Q</Text>
            </View>
          </View>

          {/* 5. ACTION BUTTONS */}
          <View style={styles.actionsContainer}>
            {/* BUTTON 1: CONTINUE SOLVING (RESUME) */}
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={isSaving || isDiscarding}
              style={styles.resumeButton}
              onPress={onResume}
            >
              <Text style={styles.resumeButtonText}>
                Continue Solving (Resume)
              </Text>
            </TouchableOpacity>

            {/* BUTTON 2: SAVE & LEAVE */}
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={isSaving || isDiscarding}
              style={styles.saveLeaveButton}
              onPress={onSaveAndLeave}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveLeaveButtonText}>Save & Leave</Text>
              )}
            </TouchableOpacity>

            {/* BUTTON 3: DISCARD PROGRESS & LEAVE */}
            <TouchableOpacity
              activeOpacity={0.7}
              disabled={isSaving || isDiscarding}
              style={styles.discardButton}
              onPress={onDiscardAndLeave}
            >
              {isDiscarding ? (
                <ActivityIndicator size="small" color="#EF4444" />
              ) : (
                <Text style={styles.discardButtonText}>
                  Discard Progress & Leave
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default PYQLeaveModal;

const createStyles = (isDark) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: isDark
        ? 'rgba(2, 6, 23, 0.85)'
        : 'rgba(15, 23, 42, 0.60)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 22,
    },

    card: {
      width: '100%',
      maxWidth: 350,
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(51, 65, 85, 0.7)' : '#E2E8F0',
      borderRadius: 20,
      paddingVertical: 24,
      paddingHorizontal: 20,
      alignItems: 'center',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.4,
      shadowRadius: 18,
      elevation: 10,
    },

    iconCircle: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: 'rgba(245, 158, 11, 0.14)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },

    title: {
      fontSize: 20,
      fontWeight: '800',
      color: isDark ? '#F8FAFC' : '#0F172A',
      textAlign: 'center',
      marginBottom: 10,
    },

    description: {
      fontSize: 13,
      lineHeight: 19,
      color: isDark ? '#94A3B8' : '#64748B',
      textAlign: 'center',
      marginBottom: 18,
      paddingHorizontal: 4,
    },

    boldDesc: {
      fontWeight: '700',
      color: isDark ? '#F1F5F9' : '#0F172A',
    },

    // Stats Box
    statsBox: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDark ? '#111827' : '#F1F5F9',
      borderWidth: 1,
      borderColor: isDark ? '#2D3748' : '#E2E8F0',
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 8,
      marginBottom: 18,
    },

    statCol: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },

    statDivider: {
      width: 1,
      height: 28,
      backgroundColor: isDark ? '#374151' : '#CBD5E1',
    },

    statVal: {
      fontSize: 17,
      fontWeight: '800',
      color: isDark ? '#60A5FA' : '#2563EB',
      marginBottom: 4,
    },

    statLbl: {
      fontSize: 10,
      fontWeight: '700',
      color: isDark ? '#94A3B8' : '#64748B',
      letterSpacing: 0.5,
    },

    // Actions
    actionsContainer: {
      width: '100%',
      alignItems: 'stretch',
    },

    resumeButton: {
      width: '100%',
      height: 44,
      borderRadius: 12,
      backgroundColor: '#8B5CF6',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#8B5CF6',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      elevation: 3,
      marginBottom: 10,
    },

    resumeButtonText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: '#FFFFFF',
    },

    saveLeaveButton: {
      width: '100%',
      height: 44,
      borderRadius: 12,
      backgroundColor: isDark ? '#263449' : '#E2E8F0',
      borderWidth: 1,
      borderColor: isDark ? '#37475F' : '#CBD5E1',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },

    saveLeaveButtonText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: isDark ? '#F8FAFC' : '#0F172A',
    },

    discardButton: {
      width: '100%',
      paddingVertical: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },

    discardButtonText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#EF4444',
    },
  });
