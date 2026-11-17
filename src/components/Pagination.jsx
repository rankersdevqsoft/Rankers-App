import React from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../context/ThemeContext';
import { AnimatedPressable } from '../animations/AnimatedPressable';
import { ANIMATION_CONFIG } from '../animations/animationConfig';

/**
 * Reusable Mobile Pagination Component (10 items per page)
 * Enhanced with subtle press feedback on buttons.
 *
 * @param {Object} props
 * @param {number} props.currentPage - Active page number (1-based)
 * @param {number} props.totalItems - Total count of items
 * @param {number} [props.itemsPerPage=10] - Number of items per page
 * @param {Function} props.onPageChange - Callback when a new page is clicked (page: number) => void
 * @param {string} [props.itemLabel="items"] - Label for count display (e.g. "questions", "records")
 */
const Pagination = ({
  currentPage = 1,
  totalItems = 0,
  itemsPerPage = 10,
  onPageChange,
  itemLabel = 'items',
}) => {
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);

  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

  // If there are no items or only 1 page, don't show pagination
  if (totalItems <= itemsPerPage) {
    return null;
  }

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Compute smart sliding window for page buttons (compact for mobile)
  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  const handlePrev = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const pageNumbers = getPageNumbers();

  return (
    <View style={styles.container}>
      {/* 1. ITEM COUNT SUMMARY */}
      <Text style={styles.summaryText}>
        Showing <Text style={styles.summaryHighlight}>{startItem}–{endItem}</Text> of{' '}
        <Text style={styles.summaryHighlight}>{totalItems}</Text> {itemLabel}
      </Text>

      {/* 2. CONTROLS ROW */}
      <View style={styles.controlsRow}>
        {/* PREV BUTTON */}
        <AnimatedPressable
          scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
          disabled={currentPage === 1}
          style={[styles.navButton, currentPage === 1 && styles.navButtonDisabled]}
          onPress={handlePrev}
        >
          <MaterialIcons
            name="chevron-left"
            size={18}
            color={
              currentPage === 1
                ? isDark
                  ? 'rgba(148, 163, 184, 0.4)'
                  : '#CBD5E1'
                : isDark
                ? '#F8FAFC'
                : '#0F172A'
            }
          />
          <Text
            style={[
              styles.navButtonText,
              currentPage === 1 && styles.navButtonTextDisabled,
            ]}
          >
            Prev
          </Text>
        </AnimatedPressable>

        {/* PAGE NUMBER BUTTONS */}
        <View style={styles.pagesList}>
          {pageNumbers.map((pg, idx) => {
            if (pg === '...') {
              return (
                <Text key={`ellipsis-${idx}`} style={styles.ellipsisText}>
                  …
                </Text>
              );
            }

            const isActive = pg === currentPage;

            return (
              <AnimatedPressable
                key={`page-${pg}`}
                scaleTo={0.96}
                style={[styles.pageButton, isActive && styles.activePageButton]}
                onPress={() => onPageChange(Number(pg))}
              >
                <Text
                  style={[
                    styles.pageButtonText,
                    isActive && styles.activePageButtonText,
                  ]}
                >
                  {pg}
                </Text>
              </AnimatedPressable>
            );
          })}
        </View>

        {/* NEXT BUTTON */}
        <AnimatedPressable
          scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
          disabled={currentPage === totalPages}
          style={[
            styles.navButton,
            currentPage === totalPages && styles.navButtonDisabled,
          ]}
          onPress={handleNext}
        >
          <Text
            style={[
              styles.navButtonText,
              currentPage === totalPages && styles.navButtonTextDisabled,
            ]}
          >
            Next
          </Text>
          <MaterialIcons
            name="chevron-right"
            size={18}
            color={
              currentPage === totalPages
                ? isDark
                  ? 'rgba(148, 163, 184, 0.4)'
                  : '#CBD5E1'
                : isDark
                ? '#F8FAFC'
                : '#0F172A'
            }
          />
        </AnimatedPressable>
      </View>
    </View>
  );
};

export default React.memo(Pagination);

const createStyles = (isDark) =>
  StyleSheet.create({
    container: {
      width: '100%',
      paddingVertical: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },

    summaryText: {
      fontSize: 12,
      fontWeight: '500',
      color: isDark ? '#94A3B8' : '#64748B',
      marginBottom: 12,
      textAlign: 'center',
    },

    summaryHighlight: {
      fontWeight: '700',
      color: isDark ? '#F1F5F9' : '#0F172A',
    },

    controlsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },

    navButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      height: 36,
      paddingHorizontal: 10,
      borderRadius: 10,
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
    },

    navButtonDisabled: {
      opacity: 0.4,
      borderColor: isDark ? 'rgba(51, 65, 85, 0.5)' : '#E2E8F0',
    },

    navButtonText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: isDark ? '#F8FAFC' : '#0F172A',
    },

    navButtonTextDisabled: {
      color: isDark ? 'rgba(148, 163, 184, 0.4)' : '#CBD5E1',
    },

    pagesList: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },

    pageButton: {
      minWidth: 34,
      height: 36,
      paddingHorizontal: 6,
      borderRadius: 10,
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      alignItems: 'center',
      justifyContent: 'center',
    },

    activePageButton: {
      backgroundColor: '#4F46E5',
      borderColor: '#4F46E5',
      shadowColor: '#4F46E5',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.35,
      shadowRadius: 4,
      elevation: 3,
    },

    pageButtonText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: isDark ? '#CBD5E1' : '#334155',
    },

    activePageButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
    },

    ellipsisText: {
      fontSize: 13,
      fontWeight: '700',
      color: isDark ? '#64748B' : '#94A3B8',
      paddingHorizontal: 2,
    },
  });
