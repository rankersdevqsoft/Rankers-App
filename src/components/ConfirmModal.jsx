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
 * Reusable Confirmation Modal Component (Replaces system Alert)
 *
 * @param {Object} props
 * @param {boolean} props.visible - Modal visibility
 * @param {string} props.title - Modal title text
 * @param {string} props.description - Modal description / warning text
 * @param {string} [props.infoText] - Optional note/info text
 * @param {string} [props.icon="warning"] - MaterialIcons name
 * @param {string} [props.iconColor="#f59e0b"] - Icon and icon background tint color
 * @param {string} [props.confirmText="Confirm"] - Text for confirm button
 * @param {string} [props.confirmButtonColor="#EF4444"] - Background color for confirm button
 * @param {string} [props.cancelText="Cancel"] - Text for cancel button
 * @param {Function} props.onConfirm - Confirm press handler
 * @param {Function} props.onCancel - Cancel press handler
 * @param {boolean} [props.loading=false] - Loading indicator for confirm button
 */
const ConfirmModal = ({
  visible,
  title,
  description,
  infoText,
  icon = 'warning',
  iconColor = '#f59e0b',
  confirmText = 'Confirm',
  confirmButtonColor = '#EF4444',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
}) => {
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* ICON BADGE */}
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: `${iconColor}22` },
            ]}
          >
            <MaterialIcons name={icon} size={28} color={iconColor} />
          </View>

          {/* TITLE */}
          <Text style={styles.title}>{title}</Text>

          {/* DESCRIPTION */}
          {Boolean(description) && (
            <Text style={styles.description}>{description}</Text>
          )}

          {/* OPTIONAL INFO BOX */}
          {Boolean(infoText) && (
            <View style={styles.infoBox}>
              <MaterialIcons
                name="info-outline"
                size={16}
                color={isDark ? '#38BDF8' : '#0284C7'}
              />
              <Text style={styles.infoText}>{infoText}</Text>
            </View>
          )}

          {/* ACTIONS ROW */}
          <View style={styles.buttonsRow}>
            {/* CANCEL BUTTON */}
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={loading}
              style={styles.cancelButton}
              onPress={onCancel}
            >
              <Text style={styles.cancelButtonText}>{cancelText}</Text>
            </TouchableOpacity>

            {/* CONFIRM BUTTON */}
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={loading}
              style={[
                styles.confirmButton,
                { backgroundColor: confirmButtonColor },
                loading && styles.confirmButtonDisabled,
              ]}
              onPress={onConfirm}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmButtonText}>{confirmText}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ConfirmModal;

const createStyles = (isDark) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: isDark
        ? 'rgba(2, 6, 23, 0.82)'
        : 'rgba(15, 23, 42, 0.55)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 20,
    },

    card: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(51, 65, 85, 0.7)' : '#E2E8F0',
      borderRadius: 20,
      paddingVertical: 22,
      paddingHorizontal: 20,
      alignItems: 'center',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.35,
      shadowRadius: 16,
      elevation: 10,
    },

    iconWrapper: {
      width: 54,
      height: 54,
      borderRadius: 27,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },

    title: {
      fontSize: 18,
      fontWeight: '800',
      color: isDark ? '#F8FAFC' : '#0F172A',
      textAlign: 'center',
      marginBottom: 8,
    },

    description: {
      fontSize: 13,
      lineHeight: 19,
      color: isDark ? '#94A3B8' : '#64748B',
      textAlign: 'center',
      marginBottom: 16,
    },

    infoBox: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: isDark ? 'rgba(56, 189, 248, 0.1)' : '#F0F9FF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(56, 189, 248, 0.25)' : '#BAE6FD',
      borderRadius: 10,
      paddingVertical: 8,
      paddingHorizontal: 10,
      marginBottom: 16,
    },

    infoText: {
      flex: 1,
      fontSize: 12,
      lineHeight: 16,
      color: isDark ? '#BAE6FD' : '#0369A1',
      fontWeight: '500',
    },

    buttonsRow: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    cancelButton: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#CBD5E1',
      backgroundColor: isDark ? '#0F172A' : '#F1F5F9',
      alignItems: 'center',
      justifyContent: 'center',
    },

    cancelButtonText: {
      fontSize: 13,
      fontWeight: '600',
      color: isDark ? '#CBD5E1' : '#475569',
    },

    confirmButton: {
      flex: 1,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#EF4444',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 5,
      elevation: 3,
    },

    confirmButtonDisabled: {
      opacity: 0.6,
    },

    confirmButtonText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });
