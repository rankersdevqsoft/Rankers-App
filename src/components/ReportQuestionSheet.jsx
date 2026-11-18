import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useDispatch } from 'react-redux';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import { useTheme } from '../context/ThemeContext';
import { useToast } from './GlobalToast';
import { AnimatedPressable, ANIMATION_CONFIG, useReducedMotion } from '../animations';

export const REPORT_REASONS = [
  { value: 'WRONG_ANSWER', label: 'Wrong Answer', hint: 'The marked correct option is incorrect' },
  { value: 'TYPO', label: 'Typo / Grammatical Error', hint: 'Spelling, formatting, or wording mistake' },
  { value: 'IMAGE_ISSUE', label: 'Image Issue', hint: 'Missing, blurry, or incorrect diagram/image' },
  { value: 'WRONG_EXPLANATION', label: 'Wrong Explanation', hint: 'The solution or rationale has an error' },
  { value: 'DUPLICATE', label: 'Duplicate Question', hint: 'This question appears multiple times' },
  { value: 'OTHER', label: 'Other', hint: 'Any other issue with this question' },
];

const MAX_DESCRIPTION_LENGTH = 500;

const ReportQuestionSheet = ({
  visible,
  onClose,
  questionId,
  questionText = '',
  context = 'pyq',
  onReported,
}) => {
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);
  const toast = useToast();
  const reduceMotion = useReducedMotion();

  const [modalVisible, setModalVisible] = useState(visible);
  const [selectedReason, setSelectedReason] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const slideAnim = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setSelectedReason('');
      setDescription('');
      setFormError('');
      setSubmitting(false);
      setModalVisible(true);

      if (reduceMotion) {
        slideAnim.setValue(1);
      } else {
        slideAnim.setValue(0);
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: ANIMATION_CONFIG.duration.quick || 220,
          easing: ANIMATION_CONFIG.easing.easeOut,
          useNativeDriver: true,
        }).start();
      }
    } else {
      Keyboard.dismiss();
      if (reduceMotion) {
        slideAnim.setValue(0);
        setModalVisible(false);
      } else {
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: ANIMATION_CONFIG.duration.instant || 160,
          easing: ANIMATION_CONFIG.easing.accelerate,
          useNativeDriver: true,
        }).start(() => {
          setModalVisible(false);
        });
      }
    }
  }, [visible, questionId, reduceMotion, slideAnim]);

  const handleClose = () => {
    if (submitting) return;
    Keyboard.dismiss();
    onClose?.();
  };

  const handleSubmit = () => {
    if (submitting) return;

    if (!questionId) {
      setFormError('Unable to identify this question.');
      return;
    }

    if (!selectedReason) {
      setFormError('Please select a reason for reporting this question.');
      return;
    }

    if (description.length > MAX_DESCRIPTION_LENGTH) {
      setFormError(`Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`);
      return;
    }

    Keyboard.dismiss();
    setFormError('');
    setSubmitting(true);

    dispatch(
      httpRequest({
        key: API_END_POINTS.createQuestionReport.KEY,
        silent: true,
        data: {
          questionId,
          reason: selectedReason,
          description: description.trim(),
          source: 'app',
          context,
        },
        onSuccess: (res) => {
          setSubmitting(false);
          const msg =
            res?.message ||
            res?.data?.message ||
            'Question reported successfully. Thank you!';
          toast?.success(msg);
          onReported?.(String(questionId));
          onClose?.();
        },
        onError: (err) => {
          setSubmitting(false);
          const status =
            err?.status ||
            err?.response?.status ||
            err?.errorDetails?.status;
          const errMsg =
            err?.message ||
            err?.data?.message ||
            err?.response?.data?.message ||
            err?.errorDetails?.data?.message ||
            'Failed to submit report. Please try again.';

          setFormError(errMsg);
          toast?.error(errMsg);

          if (status === 409) {
            onReported?.(String(questionId));
          }
        },
      }),
    );
  };

  if (!modalVisible) return null;

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [320, 0],
  });

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View style={[styles.backdrop, { opacity: slideAnim }]}>
          <Pressable style={styles.backdropTouchable} onPress={handleClose} />

          <Animated.View
            style={[
              styles.sheetContainer,
              {
                transform: [{ translateY: reduceMotion ? 0 : translateY }],
              },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.handleRow}>
              <View style={styles.handleBar} />
            </View>

            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.flagIconBox}>
                  <MaterialIcons name="outlined-flag" size={20} color="#f59e0b" />
                </View>
                <View style={styles.headerTitles}>
                  <Text style={styles.title}>Report Question</Text>
                  <Text style={styles.subtitle}>
                    Help us fix errors quickly
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleClose}
                disabled={submitting}
                style={styles.closeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <MaterialIcons
                  name="close"
                  size={20}
                  color={isDark ? '#94a3b8' : '#64748b'}
                />
              </TouchableOpacity>
            </View>

            {/* Scrollable Form */}
            <ScrollView
              ref={scrollRef}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {Boolean(questionText) && (
                <View style={styles.questionPreviewBox}>
                  <Text numberOfLines={2} style={styles.questionPreviewText}>
                    {questionText}
                  </Text>
                </View>
              )}

              <Text style={styles.sectionLabel}>
                Select a reason <Text style={styles.requiredMark}>*</Text>
              </Text>

              <View style={styles.reasonList}>
                {REPORT_REASONS.map((item) => {
                  const isSelected = selectedReason === item.value;
                  return (
                    <TouchableOpacity
                      key={item.value}
                      activeOpacity={0.75}
                      disabled={submitting}
                      onPress={() => {
                        setSelectedReason(item.value);
                        if (formError) setFormError('');
                      }}
                      style={[
                        styles.reasonItem,
                        isSelected && styles.reasonItemSelected,
                      ]}
                    >
                      <View
                        style={[
                          styles.radioOuter,
                          isSelected && styles.radioOuterSelected,
                        ]}
                      >
                        {isSelected && <View style={styles.radioInner} />}
                      </View>

                      <View style={styles.reasonTextCol}>
                        <Text
                          style={[
                            styles.reasonLabel,
                            isSelected && styles.reasonLabelSelected,
                          ]}
                        >
                          {item.label}
                        </Text>
                        <Text style={styles.reasonHint}>{item.hint}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Description Input */}
              <View style={styles.descriptionHeader}>
                <Text style={styles.sectionLabel}>
                  Additional details{' '}
                  <Text style={styles.optionalLabel}>(optional)</Text>
                </Text>
                <Text
                  style={[
                    styles.charCounter,
                    description.length >= MAX_DESCRIPTION_LENGTH &&
                      styles.charCounterLimit,
                  ]}
                >
                  {description.length} / {MAX_DESCRIPTION_LENGTH}
                </Text>
              </View>

              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={3}
                maxLength={MAX_DESCRIPTION_LENGTH}
                editable={!submitting}
                value={description}
                onChangeText={setDescription}
                placeholder="Describe the issue or mention a reference..."
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                textAlignVertical="top"
                onFocus={() => {
                  setTimeout(() => {
                    scrollRef.current?.scrollToEnd({ animated: true });
                  }, 150);
                }}
              />

              {Boolean(formError) && (
                <View style={styles.errorBox}>
                  <MaterialIcons name="error-outline" size={16} color="#ef4444" />
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              )}
            </ScrollView>

            {/* Footer Action Buttons */}
            <View style={styles.footer}>
              <AnimatedPressable
                scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                disabled={submitting}
                onPress={handleClose}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </AnimatedPressable>

              <AnimatedPressable
                scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                disabled={submitting || !selectedReason}
                onPress={handleSubmit}
                style={[
                  styles.submitBtn,
                  (submitting || !selectedReason) && styles.submitBtnDisabled,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <MaterialIcons name="flag" size={16} color="#ffffff" />
                    <Text style={styles.submitBtnText}>Submit Report</Text>
                  </>
                )}
              </AnimatedPressable>
            </View>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default React.memo(ReportQuestionSheet);

const createStyles = (isDark) =>
  StyleSheet.create({
    keyboardRoot: {
      flex: 1,
    },
    backdrop: {
      flex: 1,
      backgroundColor: isDark
        ? 'rgba(2, 6, 23, 0.8)'
        : 'rgba(15, 23, 42, 0.55)',
      justifyContent: 'flex-end',
    },
    backdropTouchable: {
      flex: 1,
    },
    sheetContainer: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      maxHeight: '88%',
      borderTopWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 16,
    },
    handleRow: {
      alignItems: 'center',
      paddingTop: 10,
      paddingBottom: 4,
    },
    handleBar: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: isDark ? '#475569' : '#cbd5e1',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#334155' : '#f1f5f9',
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    flagIconBox: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7',
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitles: {
      flex: 1,
    },
    title: {
      fontSize: 16,
      fontWeight: '800',
      color: isDark ? '#f8fafc' : '#0f172a',
    },
    subtitle: {
      fontSize: 12,
      color: isDark ? '#94a3b8' : '#64748b',
      marginTop: 1,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: isDark ? '#334155' : '#f1f5f9',
      alignItems: 'center',
      justifyContent: 'center',
    },
    scrollContent: {
      paddingHorizontal: 18,
      paddingTop: 14,
      paddingBottom: 16,
    },
    questionPreviewBox: {
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 14,
    },
    questionPreviewText: {
      fontSize: 12.5,
      lineHeight: 18,
      color: isDark ? '#94a3b8' : '#475569',
    },
    sectionLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: isDark ? '#f1f5f9' : '#1e293b',
      marginBottom: 8,
    },
    requiredMark: {
      color: '#ef4444',
    },
    optionalLabel: {
      fontWeight: '400',
      color: isDark ? '#94a3b8' : '#64748b',
    },
    reasonList: {
      gap: 8,
      marginBottom: 16,
    },
    reasonItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      paddingHorizontal: 12,
      paddingVertical: 11,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
    },
    reasonItemSelected: {
      borderColor: '#6366f1',
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : '#eef2ff',
    },
    radioOuter: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 2,
      borderColor: isDark ? '#64748b' : '#94a3b8',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 2,
    },
    radioOuterSelected: {
      borderColor: '#6366f1',
    },
    radioInner: {
      width: 9,
      height: 9,
      borderRadius: 4.5,
      backgroundColor: '#6366f1',
    },
    reasonTextCol: {
      flex: 1,
    },
    reasonLabel: {
      fontSize: 13.5,
      fontWeight: '600',
      color: isDark ? '#f1f5f9' : '#0f172a',
    },
    reasonLabelSelected: {
      color: isDark ? '#c7d2fe' : '#4338ca',
    },
    reasonHint: {
      fontSize: 11.5,
      color: isDark ? '#94a3b8' : '#64748b',
      marginTop: 1,
    },
    descriptionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    charCounter: {
      fontSize: 11.5,
      fontWeight: '600',
      color: isDark ? '#94a3b8' : '#64748b',
      marginBottom: 8,
    },
    charCounterLimit: {
      color: '#ef4444',
    },
    textArea: {
      minHeight: 84,
      maxHeight: 140,
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 13,
      lineHeight: 19,
      color: isDark ? '#f8fafc' : '#0f172a',
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(239, 68, 68, 0.35)' : '#fecaca',
    },
    errorText: {
      flex: 1,
      fontSize: 12.5,
      color: isDark ? '#fca5a5' : '#b91c1c',
      fontWeight: '500',
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: Platform.OS === 'ios' ? 28 : 16,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#334155' : '#f1f5f9',
    },
    cancelBtn: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#cbd5e1',
      backgroundColor: isDark ? '#0f172a' : '#f1f5f9',
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtnText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: isDark ? '#cbd5e1' : '#475569',
    },
    submitBtn: {
      flex: 1.4,
      height: 44,
      borderRadius: 12,
      backgroundColor: '#6366f1',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    submitBtnDisabled: {
      opacity: 0.5,
    },
    submitBtnText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: '#ffffff',
    },
  });
