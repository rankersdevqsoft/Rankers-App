import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import { useToast } from '../components/GlobalToast';
import { useTheme } from '../context/ThemeContext';
import { SavedQuestionsSkeleton } from '../components/ScreenSkeletons';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import ReportQuestionSheet from '../components/ReportQuestionSheet';
import { trackClick } from '../utils/trackClick';
import {
  AnimatedScreen,
  SlideInView,
  FadeInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
} from '../animations';

const SavedQuestionsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(theme, isDark);
  const dispatch = useDispatch();
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [savedQuestions, setSavedQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [revealedSolutions, setRevealedSolutions] = useState(new Set());
  const [removingId, setRemovingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [reportedIds, setReportedIds] = useState(new Set());
  const [reportModalQuestion, setReportModalQuestion] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const listRef = useRef(null);

  const fetchSavedQuestions = useCallback(
    (isPullToRefresh = false) => {
      if (isPullToRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      dispatch(
        httpRequest({
          key: API_END_POINTS.getUserSavedQuestions.KEY,
          skipReduxStore: true,
          onSuccess: (res) => {
            const list = res?.data?.data || res?.data || [];
            if (Array.isArray(list)) {
              setSavedQuestions(list);
            } else {
              setSavedQuestions([]);
            }
            setLoading(false);
            setRefreshing(false);
          },
          onError: (err) => {
            console.log('Failed to fetch saved questions:', err);
            toastRef.current?.error('Failed to load saved questions');
            setLoading(false);
            setRefreshing(false);
          },
        }),
      );
    },
    [dispatch],
  );

  useEffect(() => {
    fetchSavedQuestions();
    dispatch(
      httpRequest({
        key: API_END_POINTS.getMyQuestionReports.KEY,
        silent: true,
        onSuccess: (res) => {
          const payload = res?.data?.data || res?.data || {};
          const activeIds = Array.isArray(payload.activeReportedQuestionIds)
            ? payload.activeReportedQuestionIds
            : Array.isArray(payload.reports)
            ? payload.reports
                .filter((r) => r.status === 'pending' || r.status === 'in_review')
                .map((r) => String(r.questionId || r.question))
            : [];
          setReportedIds(new Set(activeIds.map(String)));
        },
        onError: () => {},
      }),
    );
  }, [fetchSavedQuestions, dispatch]);

  const handleRefresh = () => {
    fetchSavedQuestions(true);
  };

  const performRemove = (questionId) => {
    if (!questionId || removingId) return;
    setRemovingId(questionId);

    // Snapshot for rollback
    const previousList = savedQuestions;

    // Optimistic removal
    setSavedQuestions((prev) =>
      prev.filter((q) => (q._id || q.id) !== questionId),
    );

    dispatch(
      httpRequest({
        key: API_END_POINTS.removeSavedQuestion.KEY,
        params: { questionId },
        onSuccess: () => {
          setRemovingId(null);
          toastRef.current?.success('Question removed from saved');
        },
        onError: (err) => {
          console.log('Failed to remove saved question:', err);
          setRemovingId(null);
          setSavedQuestions(previousList);
          toastRef.current?.error('Failed to remove question');
        },
      }),
    );
  };

  const confirmRemove = (questionId) => {
    setConfirmDeleteId(questionId);
  };

  const toggleSolution = (qId) => {
    setRevealedSolutions((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) {
        next.delete(qId);
      } else {
        next.add(qId);
      }
      return next;
    });
  };

  // Dynamic filter lists
  const subjects = useMemo(() => {
    const list = [
      ...new Set(savedQuestions.map((q) => q.subject).filter(Boolean)),
    ];
    return ['All', ...list];
  }, [savedQuestions]);

  const years = useMemo(() => {
    const list = [
      ...new Set(
        savedQuestions.map((q) => String(q.year || '')).filter(Boolean),
      ),
    ].sort((a, b) => Number(b) - Number(a));
    return ['All', ...list];
  }, [savedQuestions]);

  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return savedQuestions.filter((q) => {
      const matchesSearch =
        !query ||
        q.question?.toLowerCase().includes(query) ||
        q.topic?.toLowerCase().includes(query) ||
        q.subject?.toLowerCase().includes(query) ||
        q.explanation?.toLowerCase().includes(query) ||
        String(q.year || '').includes(query) ||
        (Array.isArray(q.options) &&
          q.options.some((opt) =>
            String(opt || '').toLowerCase().includes(query),
          ));

      const matchesSubject =
        selectedSubject === 'All' ||
        q.subject?.toLowerCase() === selectedSubject.toLowerCase();

      const matchesYear =
        selectedYear === 'All' || String(q.year) === String(selectedYear);

      return matchesSearch && matchesSubject && matchesYear;
    });
  }, [savedQuestions, searchQuery, selectedSubject, selectedYear]);

  // 📄 Pagination Calculations (10 items per page)
  const ITEMS_PER_PAGE = 10;
  const totalItems = filteredQuestions.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;

  // Reset to page 1 whenever search query or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedSubject, selectedYear]);

  // Clamp current page within bounds
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedQuestions = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredQuestions.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredQuestions, currentPage]);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSubject('All');
    setSelectedYear('All');
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <AnimatedPressable
          style={styles.backButton}
          scaleTo={0.92}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialIcons name="arrow-back" size={24} color={theme.text} />
        </AnimatedPressable>

        <View style={styles.titleWrapper}>
          <Text style={styles.screenTitle}>Saved Questions</Text>
          <Text style={styles.screenSubtitle}>
            Review & practice your bookmarked questions
          </Text>
        </View>

        <AnimatedPressable
          style={styles.refreshIconButton}
          scaleTo={0.92}
          onPress={handleRefresh}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialIcons
            name="refresh"
            size={22}
            color={theme.textSecondary}
          />
        </AnimatedPressable>
      </View>

      {/* Stats Counter Pill */}
      <View style={styles.counterRow}>
        <View style={styles.counterPill}>
          <MaterialIcons
            name="bookmark"
            size={16}
            color={theme.primary}
            style={styles.pillIcon}
          />
          <Text style={styles.counterPillText}>
            {savedQuestions.length}{' '}
            {savedQuestions.length === 1 ? 'Question' : 'Questions'} Saved
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <MaterialIcons
          name="search"
          size={20}
          color={theme.textMuted}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search within saved questions..."
          placeholderTextColor={theme.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            style={styles.searchClearButton}
            onPress={() => setSearchQuery('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialIcons name="close" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Subject Filter Chips */}
      {subjects.length > 2 && (
        <View style={styles.chipsSection}>
          <Text style={styles.chipSectionTitle}>Subject</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={subjects}
            keyExtractor={(item) => `subj-${item}`}
            contentContainerStyle={styles.chipsScroll}
            renderItem={({ item }) => {
              const active = selectedSubject === item;
              return (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setSelectedSubject(item)}
                  style={[
                    styles.chip,
                    active ? styles.chipActive : styles.chipInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      active ? styles.chipTextActive : styles.chipTextInactive,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      {/* Year Filter Chips */}
      {years.length > 2 && (
        <View style={styles.chipsSection}>
          <Text style={styles.chipSectionTitle}>Year</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={years}
            keyExtractor={(item) => `year-${item}`}
            contentContainerStyle={styles.chipsScroll}
            renderItem={({ item }) => {
              const active = selectedYear === item;
              return (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setSelectedYear(item)}
                  style={[
                    styles.chip,
                    active ? styles.chipActive : styles.chipInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      active ? styles.chipTextActive : styles.chipTextInactive,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}
    </View>
  );

  const renderEmptyComponent = () => {
    if (loading) return null;

    if (savedQuestions.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <MaterialIcons
              name="bookmark-border"
              size={48}
              color={theme.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>No saved questions yet!</Text>
          <Text style={styles.emptySubtitle}>
            When practicing previous year questions, tap the 'Save' bookmark
            button on any question to add it to your collection here for quick
            revision.
          </Text>
          <TouchableOpacity
            style={styles.emptyActionButton}
            activeOpacity={0.8}
            onPress={() => {
              trackClick('Explore PYQs from Saved Questions');
              navigation.navigate('UserDashboard', { screen: 'PYQ' });
            }}
          >
            <MaterialIcons
              name="menu-book"
              size={18}
              color="#ffffff"
              style={styles.btnIcon}
            />
            <Text style={styles.emptyActionButtonText}>Explore PYQs</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Has saved questions, but search/filter matched nothing
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconCircle}>
          <MaterialIcons name="search-off" size={44} color={theme.textMuted} />
        </View>
        <Text style={styles.emptyTitle}>No matching questions found</Text>
        <Text style={styles.emptySubtitle}>
          Try adjusting your search terms or selecting different subject/year
          filters.
        </Text>
        <TouchableOpacity
          style={styles.emptySecondaryButton}
          activeOpacity={0.8}
          onPress={resetFilters}
        >
          <MaterialIcons
            name="filter-alt-off"
            size={18}
            color={theme.primary}
            style={styles.btnIcon}
          />
          <Text style={styles.emptySecondaryButtonText}>Reset Filters</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderQuestionItem = ({ item, index }) => {
    const qId = item._id || item.id;
    const isSolutionRevealed = revealedSolutions.has(qId);
    const isRemoving = removingId === qId;
    const questionNumber = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;

    const card = (
      <View style={styles.questionCard}>
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={styles.badgesWrapper}>
            <View style={styles.indexBadge}>
              <Text style={styles.indexBadgeText}>#{questionNumber}</Text>
            </View>

            {Boolean(item.subject) && (
              <View style={styles.subjectBadge}>
                <Text style={styles.subjectBadgeText}>{item.subject}</Text>
              </View>
            )}

            {Boolean(item.year) && (
              <View style={styles.yearBadge}>
                <Text style={styles.yearBadgeText}>{item.year}</Text>
              </View>
            )}

            {Boolean(item.topic) && (
              <View style={styles.topicBadge}>
                <Text
                  style={styles.topicBadgeText}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.topic}
                </Text>
              </View>
            )}
          </View>

          {/* Card Actions: Report + Remove */}
          <View style={styles.cardHeaderActions}>
            {(() => {
              const isReported = reportedIds.has(String(qId));
              return (
                <AnimatedPressable
                  style={[
                    styles.reportButton,
                    isReported && styles.reportButtonReported,
                  ]}
                  scaleTo={0.92}
                  disabled={isReported}
                  onPress={() => {
                    if (!isReported && qId) {
                      setReportModalQuestion({
                        id: String(qId),
                        question: item.question || '',
                      });
                    }
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <MaterialIcons
                    name={isReported ? 'flag' : 'outlined-flag'}
                    size={15}
                    color={isReported ? '#d97706' : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.reportButtonText,
                      isReported && styles.reportButtonTextReported,
                    ]}
                  >
                    {isReported ? 'Reported' : 'Report'}
                  </Text>
                </AnimatedPressable>
              );
            })()}

            <AnimatedPressable
              style={styles.removeButton}
              scaleTo={0.9}
              disabled={isRemoving}
              onPress={() => confirmRemove(qId)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              {isRemoving ? (
                <ActivityIndicator size="small" color={theme.danger} />
              ) : (
                <MaterialIcons
                  name="delete-outline"
                  size={20}
                  color={theme.danger}
                />
              )}
            </AnimatedPressable>
          </View>
        </View>

        {/* Question Text */}
        <Text style={styles.questionText}>{item.question}</Text>

        {/* Question Image (if any) */}
        {Boolean(item.questionImage || item.image) && (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: item.questionImage || item.image }}
              style={styles.questionImage}
              resizeMode="contain"
            />
          </View>
        )}

        {/* Options List */}
        {Array.isArray(item.options) && item.options.length > 0 && (
          <View style={styles.optionsList}>
            {item.options.map((opt, optIdx) => {
              const optText =
                typeof opt === 'string'
                  ? opt.replace(/[[\]"'\\]/g, '')
                  : String(opt || '');

              const optLetter = String.fromCharCode(65 + optIdx);
              const isCorrectAnswer =
                (item.correctAnswer === optLetter ||
                  item.correctAnswer === optText ||
                  String(item.correctAnswer).trim().toLowerCase() ===
                    optText.trim().toLowerCase()) &&
                isSolutionRevealed;

              return (
                <View
                  key={`opt-${optIdx}`}
                  style={[
                    styles.optionItem,
                    isCorrectAnswer && styles.optionItemCorrect,
                  ]}
                >
                  <View
                    style={[
                      styles.optionLetterBadge,
                      isCorrectAnswer && styles.optionLetterBadgeCorrect,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionLetterText,
                        isCorrectAnswer && styles.optionLetterTextCorrect,
                      ]}
                    >
                      {optLetter}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.optionText,
                      isCorrectAnswer && styles.optionTextCorrect,
                    ]}
                  >
                    {optText}
                  </Text>

                  {isCorrectAnswer && (
                    <MaterialIcons
                      name="check-circle"
                      size={18}
                      color={theme.success}
                      style={styles.correctCheckIcon}
                    />
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Solution & Explanation Accordion Toggle */}
        <AnimatedPressable
          style={styles.solutionToggleBtn}
          scaleTo={0.985}
          onPress={() => toggleSolution(qId)}
        >
          <MaterialIcons
            name={isSolutionRevealed ? 'visibility-off' : 'visibility'}
            size={18}
            color={theme.primary}
          />
          <Text style={styles.solutionToggleText}>
            {isSolutionRevealed
              ? 'Hide Solution & Explanation'
              : 'View Solution & Explanation'}
          </Text>
          <MaterialIcons
            name={
              isSolutionRevealed ? 'keyboard-arrow-up' : 'keyboard-arrow-down'
            }
            size={20}
            color={theme.primary}
          />
        </AnimatedPressable>

        {/* Expanded Solution Section */}
        {isSolutionRevealed && (
          <FadeInView duration={220}>
            <View style={styles.solutionBox}>
              <View style={styles.solutionHeader}>
                <Text style={styles.solutionHeaderLabel}>Correct Answer:</Text>
                <Text style={styles.solutionHeaderValue}>
                  {item.correctAnswer || 'Not specified'}
                </Text>
              </View>

              {Boolean(item.explanation) && (
                <Text style={styles.explanationText}>{item.explanation}</Text>
              )}

              {Boolean(item.explanationImage) && (
                <View style={styles.imageContainer}>
                  <Image
                    source={{ uri: item.explanationImage }}
                    style={styles.questionImage}
                    resizeMode="contain"
                  />
                </View>
              )}
            </View>
          </FadeInView>
        )}
      </View>
    );

    if (index < 8) {
      return (
        <SlideInView
          key={qId}
          from="bottom"
          distance={12}
          delay={index * 45}
          duration={ANIMATION_CONFIG.duration.quick}
        >
          {card}
        </SlideInView>
      );
    }
    return card;
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
        <SavedQuestionsSkeleton />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <AnimatedScreen>
        <FlatList
          ref={listRef}
          data={paginatedQuestions}
          keyExtractor={(item, index) =>
            item._id || item.id || `saved-q-${index}`
          }
          renderItem={renderQuestionItem}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmptyComponent}
          ListFooterComponent={
            totalItems > ITEMS_PER_PAGE ? (
              <Pagination
                currentPage={currentPage}
                totalItems={totalItems}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={handlePageChange}
                itemLabel="questions"
              />
            ) : null
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        />

        {/* REMOVE QUESTION CONFIRMATION MODAL */}
        <ConfirmModal
          visible={Boolean(confirmDeleteId)}
          title="Remove Saved Question"
          description="Are you sure you want to remove this question from your saved collection?"
          icon="bookmark-remove"
          iconColor="#EF4444"
          confirmText="Remove"
          confirmButtonColor="#EF4444"
          cancelText="Cancel"
          loading={Boolean(removingId && removingId === confirmDeleteId)}
          onConfirm={() => {
            const qId = confirmDeleteId;
            setConfirmDeleteId(null);
            if (qId) performRemove(qId);
          }}
          onCancel={() => {
            if (!removingId) setConfirmDeleteId(null);
          }}
        />

        {/* REPORT QUESTION BOTTOM SHEET */}
        <ReportQuestionSheet
          visible={Boolean(reportModalQuestion)}
          onClose={() => setReportModalQuestion(null)}
          questionId={reportModalQuestion?.id}
          questionText={reportModalQuestion?.question}
          context="pyq"
          onReported={(reportedId) => {
            setReportedIds((prev) => {
              const next = new Set(prev);
              next.add(String(reportedId));
              return next;
            });
          }}
        />
      </AnimatedScreen>
    </SafeAreaView>
  );
};

const createStyles = (theme, isDark) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    loaderContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listContent: {
      paddingBottom: 40,
    },
    headerContainer: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 16,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    titleWrapper: {
      flex: 1,
    },
    screenTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: theme.text,
      letterSpacing: -0.3,
    },
    screenSubtitle: {
      fontSize: 12,
      color: theme.textSecondary,
      marginTop: 2,
    },
    refreshIconButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    counterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },
    counterPill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: 20,
      backgroundColor: isDark
        ? 'rgba(14, 165, 233, 0.15)'
        : 'rgba(14, 165, 233, 0.10)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(14, 165, 233, 0.3)'
        : 'rgba(14, 165, 233, 0.2)',
    },
    counterPillText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
    },
    pillIcon: {
      marginRight: 6,
    },
    btnIcon: {
      marginRight: 6,
    },
    correctCheckIcon: {
      marginLeft: 6,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      height: 46,
      marginBottom: 12,
    },
    searchIcon: {
      marginRight: 8,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: theme.text,
      paddingVertical: 0,
    },
    searchClearButton: {
      padding: 4,
    },
    chipsSection: {
      marginTop: 4,
      marginBottom: 8,
    },
    chipSectionTitle: {
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      color: theme.textSecondary,
      marginBottom: 6,
      marginLeft: 2,
    },
    chipsScroll: {
      gap: 8,
    },
    chip: {
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 20,
      borderWidth: 1,
    },
    chipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    chipInactive: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderColor: theme.border,
    },
    chipText: {
      fontSize: 12,
      fontWeight: '600',
    },
    chipTextActive: {
      color: '#ffffff',
    },
    chipTextInactive: {
      color: theme.textSecondary,
    },
    questionCard: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 14,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.25 : 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    badgesWrapper: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
    },
    indexBadge: {
      backgroundColor: isDark
        ? 'rgba(99, 102, 241, 0.2)'
        : 'rgba(99, 102, 241, 0.1)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(99, 102, 241, 0.4)'
        : 'rgba(99, 102, 241, 0.25)',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    indexBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#6366f1',
    },
    subjectBadge: {
      backgroundColor: isDark
        ? 'rgba(14, 165, 233, 0.15)'
        : 'rgba(14, 165, 233, 0.1)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(14, 165, 233, 0.3)'
        : 'rgba(14, 165, 233, 0.2)',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    subjectBadgeText: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.primary,
    },
    yearBadge: {
      backgroundColor: isDark ? '#334155' : '#f1f5f9',
      borderWidth: 1,
      borderColor: theme.border,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    yearBadgeText: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    topicBadge: {
      backgroundColor: isDark ? '#1e293b' : '#f8fafc',
      borderWidth: 1,
      borderColor: theme.border,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
      maxWidth: 160,
    },
    topicBadgeText: {
      fontSize: 11,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    cardHeaderActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginLeft: 8,
    },
    reportButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      height: 32,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
    },
    reportButtonReported: {
      borderColor: isDark ? 'rgba(245, 158, 11, 0.4)' : '#fcd34d',
      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb',
      opacity: 0.85,
    },
    reportButtonText: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    reportButtonTextReported: {
      color: '#d97706',
    },
    removeButton: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: isDark
        ? 'rgba(239, 68, 68, 0.15)'
        : 'rgba(239, 68, 68, 0.08)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    questionText: {
      fontSize: 15,
      fontWeight: '600',
      lineHeight: 22,
      color: theme.text,
      marginBottom: 12,
    },
    imageContainer: {
      marginVertical: 10,
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
    },
    questionImage: {
      width: '100%',
      height: 180,
    },
    optionsList: {
      gap: 8,
      marginBottom: 14,
    },
    optionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
    },
    optionItemCorrect: {
      borderColor: theme.success,
      backgroundColor: isDark
        ? 'rgba(16, 185, 129, 0.15)'
        : 'rgba(16, 185, 129, 0.08)',
    },
    optionLetterBadge: {
      width: 26,
      height: 26,
      borderRadius: 6,
      backgroundColor: isDark ? '#334155' : '#e2e8f0',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    optionLetterBadgeCorrect: {
      backgroundColor: theme.success,
    },
    optionLetterText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    optionLetterTextCorrect: {
      color: '#ffffff',
    },
    optionText: {
      flex: 1,
      fontSize: 13,
      fontWeight: '500',
      color: theme.text,
      lineHeight: 18,
    },
    optionTextCorrect: {
      fontWeight: '700',
      color: theme.success,
    },
    solutionToggleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      gap: 6,
    },
    solutionToggleText: {
      flex: 1,
      fontSize: 13,
      fontWeight: '600',
      color: theme.primary,
    },
    solutionBox: {
      marginTop: 8,
      padding: 14,
      borderRadius: 12,
      backgroundColor: isDark
        ? 'rgba(14, 165, 233, 0.08)'
        : 'rgba(14, 165, 233, 0.05)',
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(14, 165, 233, 0.25)'
        : 'rgba(14, 165, 233, 0.2)',
    },
    solutionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
      gap: 6,
    },
    solutionHeaderLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.primary,
    },
    solutionHeaderValue: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.success,
    },
    explanationText: {
      fontSize: 13,
      lineHeight: 20,
      color: isDark ? '#cbd5e1' : '#475569',
      marginTop: 4,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
      paddingVertical: 60,
    },
    emptyIconCircle: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: isDark
        ? 'rgba(14, 165, 233, 0.12)'
        : 'rgba(14, 165, 233, 0.08)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.text,
      marginBottom: 8,
      textAlign: 'center',
    },
    emptySubtitle: {
      fontSize: 13,
      lineHeight: 20,
      color: theme.textSecondary,
      textAlign: 'center',
      marginBottom: 20,
    },
    emptyActionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.primary,
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 12,
      shadowColor: theme.primary,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      elevation: 3,
    },
    emptyActionButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#ffffff',
    },
    emptySecondaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.primary,
      backgroundColor: 'transparent',
      paddingVertical: 9,
      paddingHorizontal: 18,
      borderRadius: 12,
    },
    emptySecondaryButtonText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.primary,
    },
  });

export default SavedQuestionsScreen;
