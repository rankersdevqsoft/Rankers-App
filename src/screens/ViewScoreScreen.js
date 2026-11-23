import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useDispatch } from 'react-redux';
import { httpRequest } from '../redux/Action';
import { API_END_POINTS } from '../api/ApiEndPonts';
import NEETLoader from '../components/NEETLoader';
import Pagination from '../components/Pagination';
import ReportQuestionSheet from '../components/ReportQuestionSheet';
import {
  AnimatedScreen,
  SlideInView,
  ScaleInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
} from '../animations';

const ViewScoreScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const styles = createStyles(theme);
  const dispatch = useDispatch();

  // --- List States ---
  const [testList, setTestList] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const listRef = useRef(null);

  // --- Detail States ---
  const [selectedTest, setSelectedTest] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);

  // --- Report States ---
  const [reportedIds, setReportedIds] = useState(new Set());
  const [reportModalQuestion, setReportModalQuestion] = useState(null);

  // ===================================================
  // FETCH LIST (On Mount)
  // ===================================================

  const fetchTestHistory = () => {
    setListLoading(true);
    setListError(false);

    dispatch(
      httpRequest({
        key: API_END_POINTS.getMyPyqResults.KEY,
        onSuccess: (res) => {
          setTestList(Array.isArray(res?.data) ? res.data : []);
          setListLoading(false);
        },
        onError: (err) => {
          console.log('Failed to load test history:', err);
          setListError(true);
          setListLoading(false);
        },
      })
    );
  };

  useEffect(() => {
    fetchTestHistory();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===================================================
  // SELECT TEST & FETCH DETAILS
  // ===================================================

  const handleSelectTest = (test) => {
    setSelectedTest(test);
    setDetailData(null);
    setDetailError(false);
    setDetailLoading(true);

    dispatch(
      httpRequest({
        key: API_END_POINTS.getPyqResultById.KEY,
        params: { id: test._id },
        onSuccess: (res) => {
          setDetailData(res?.data || null);
          setDetailLoading(false);
        },
        onError: (err) => {
          console.log('Failed to load test detail:', err);
          setDetailError(true);
          setDetailLoading(false);
        },
      })
    );
  };

  // ===================================================
  // BACK
  // ===================================================

  const handleBackToList = () => {
    setSelectedTest(null);
    setDetailData(null);
    setDetailError(false);
  };

  // ===================================================
  // HELPERS
  // ===================================================

  const formatDate = (isoString) => {
    if (!isoString) return '—';
    try {
      return new Date(isoString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '—';
    }
  };

  const getSessionLabel = (test) => {
    if (test?.topic) return decodeURIComponent(test.topic);
    if (test?.year) return `NEET PYQ ${test.year}`;
    return 'Practice Session';
  };

  // ===================================================
  // 📄 PAGINATION (10 tests per page)
  // ===================================================

  const ITEMS_PER_PAGE = 10;
  const totalItems = testList.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedList = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return testList.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [testList, currentPage]);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  // ===================================================
  // LIST SCREEN
  // ===================================================

  if (!selectedTest) {
    return (
      <SafeAreaView style={styles.container}>
        <AnimatedScreen>
          <FlatList
            ref={listRef}
            data={paginatedList}
            keyExtractor={(item) => item._id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
            ListFooterComponent={
              totalItems > ITEMS_PER_PAGE ? (
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalItems}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={handlePageChange}
                  itemLabel="tests"
                />
              ) : null
            }
            ListHeaderComponent={() => (
              <View style={styles.pageHeader}>
                <View style={styles.headerRow}>
                  <AnimatedPressable
                    scaleTo={0.92}
                    onPress={() => navigation.goBack()}
                    style={styles.pageBackButton}
                  >
                    <MaterialIcons name="arrow-back" size={20} color={theme.text} />
                  </AnimatedPressable>
                  <Text style={styles.pageTitle} numberOfLines={1}>
                    My Test Attempt History
                  </Text>
                </View>
                <Text style={styles.pageSubtitle}>
                  Select any test to view detailed score breakdown and question review.
                </Text>
              </View>
            )}
            renderItem={({ item, index }) => {
              const card = (
                <AnimatedPressable
                  scaleTo={0.98}
                  onPress={() => handleSelectTest(item)}
                  style={styles.testCard}
                >
                  <View style={styles.testLeft}>
                    <View style={styles.testBadge}>
                      <Text style={styles.testBadgeText}>
                        {item.year ? `PYQ ${item.year}` : 'Topic Practice'}
                      </Text>
                    </View>
                    <Text numberOfLines={2} style={styles.sessionTitle}>
                      {getSessionLabel(item)}
                    </Text>
                    <Text style={styles.attemptDate}>
                      Attempted on:{' '}
                      <Text style={styles.boldText}>
                        {formatDate(item.createdAt)}
                      </Text>
                    </Text>
                  </View>

                  <View style={styles.testRight}>
                    <View style={styles.scoreSection}>
                      <Text style={styles.listScore}>
                        {item.score}
                        <Text style={styles.listTotal}> / {item.totalQuestions}</Text>
                      </Text>
                      <Text style={styles.percentageText}>
                        Percentage: {item.percentage}%
                      </Text>
                    </View>
                    <View style={styles.viewScoreButton}>
                      <Text style={styles.viewScoreButtonText}>View Score →</Text>
                    </View>
                  </View>
                </AnimatedPressable>
              );

              if (index < 8) {
                return (
                  <SlideInView
                    key={item._id}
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
            }}
          ListEmptyComponent={() => {
            if (listLoading) {
              return (
                <View style={styles.centerCard}>
                  <NEETLoader inline loadingText="Loading your test history..." />
                </View>
              );
            }

            if (listError) {
              return (
                <View style={styles.centerCard}>
                  <MaterialIcons name="error-outline" size={42} color="#EF4444" style={{ marginBottom: 10 }} />
                  <Text style={styles.emptyTitle}>Failed to load history</Text>
                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={fetchTestHistory}
                  >
                    <Text style={styles.retryButtonText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              );
            }

            return (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📊</Text>
                <Text style={styles.emptyTitle}>No Test Attempts</Text>
                <Text style={styles.emptyText}>
                  You haven't attempted any test yet.
                </Text>
              </View>
            );
          }}
        />
        </AnimatedScreen>
      </SafeAreaView>
    );
  }

  // ===================================================
  // ACTIVE TEST (DETAIL SCREEN)
  // ===================================================

  const activeTest = detailData || selectedTest;

  return (
    <SafeAreaView style={styles.container}>
      <AnimatedScreen>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.detailContainer}
        >
          {/* BACK */}
          <AnimatedPressable
            scaleTo={0.92}
            onPress={handleBackToList}
            style={styles.detailBackButton}
          >
            <MaterialIcons name="arrow-back" size={20} color={theme.text} />
          </AnimatedPressable>

          {/* HEADER */}
          <SlideInView from="top" distance={12} duration={300}>
            <View style={styles.headerBanner}>
              <View style={styles.detailBadge}>
                <Text style={styles.detailBadgeText}>
                  {activeTest.year ? `PYQ ${activeTest.year}` : 'Topic Practice'}
                </Text>
              </View>
              <Text style={styles.detailTitle}>{getSessionLabel(activeTest)}</Text>
              <Text style={styles.detailMeta}>
                Date Taken:{' '}
                <Text style={styles.boldText}>
                  {formatDate(activeTest.createdAt)}
                </Text>
                {activeTest.timeTakenSeconds != null && (
                  <Text>
                    {' '}
                    · Time Taken:{' '}
                    <Text style={styles.boldText}>
                      {Math.round(activeTest.timeTakenSeconds / 60)} min
                    </Text>
                  </Text>
                )}
              </Text>
            </View>
          </SlideInView>

        {/* SCORE SUMMARY */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Total Score</Text>
            <Text style={styles.totalScore}>
              {activeTest.score}
              <Text style={styles.totalQuestions}>
                {' '}
                / {activeTest.totalQuestions}
              </Text>
            </Text>
            <View style={styles.percentageBadge}>
              <Text style={styles.percentageBadgeText}>
                {activeTest.percentage}% Score
              </Text>
            </View>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Accuracy Stats</Text>
            <View style={styles.statRow}>
              <Text style={styles.correctLabel}>Correct:</Text>
              <Text style={styles.statValue}>{activeTest.correctCount} Qs</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.incorrectLabel}>Incorrect:</Text>
              <Text style={styles.statValue}>{activeTest.wrongCount} Qs</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.unattemptedLabel}>Unattempted:</Text>
              <Text style={styles.statValue}>
                {activeTest.unattemptedCount} Qs
              </Text>
            </View>
          </View>
        </View>

        {/* PROGRESS */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Overall Percentage</Text>
            <Text style={styles.progressPercentage}>
              {activeTest.percentage}%
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${activeTest.percentage}%`,
                  backgroundColor:
                    activeTest.percentage >= 50 ? '#10B981' : '#EF4444',
                },
              ]}
            />
          </View>
        </View>

        {/* QUESTION REVIEW */}
        <View style={styles.reviewCard}>
          <Text style={styles.reviewTitle}>Question-wise Review</Text>

          {detailLoading && (
            <View style={styles.loadingDetails}>
              <NEETLoader inline loadingText="Loading detailed answers..." />
            </View>
          )}

          {!detailLoading && detailError && (
            <View style={styles.loadingDetails}>
              <Text style={styles.loadingText}>
                Could not load question-wise details right now.
              </Text>
            </View>
          )}

          {!detailLoading && !detailError && detailData?.answers && (
            <View style={styles.answersContainer}>
              {detailData.answers.map((answer, index) => {
                const qId = String(answer.questionId?._id || answer.questionId || '');
                const questionText =
                  answer.questionId?.question || 'Question text unavailable';
                const isUnattempted = answer.selectedOption == null;
                const isReported = Boolean(qId && reportedIds.has(qId));

                let borderColor = '#F59E0B';
                if (!isUnattempted) {
                  borderColor = answer.isCorrect ? '#10B981' : '#EF4444';
                }

                return (
                  <View
                    key={qId || index}
                    style={[
                      styles.answerCard,
                      { borderLeftColor: borderColor },
                    ]}
                  >
                    <View style={styles.questionHeaderRow}>
                      <Text style={[styles.questionText, styles.questionTextFlex]}>
                        Q{index + 1}. {questionText}
                      </Text>

                      {Boolean(qId) && (
                        <AnimatedPressable
                          scaleTo={0.92}
                          disabled={isReported}
                          onPress={() => {
                            if (!isReported) {
                              setReportModalQuestion({
                                id: qId,
                                question: questionText,
                              });
                            }
                          }}
                          style={[
                            styles.reportButton,
                            isReported && styles.reportButtonReported,
                          ]}
                          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                        >
                          <MaterialIcons
                            name={isReported ? 'flag' : 'outlined-flag'}
                            size={14}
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
                      )}
                    </View>

                    <View style={styles.answerLine}>
                      <Text style={styles.answerLabel}>Your Answer: </Text>
                      <Text
                        style={[
                          styles.answerValue,
                          {
                            color: isUnattempted
                              ? '#F59E0B'
                              : answer.isCorrect
                              ? '#10B981'
                              : '#EF4444',
                          },
                        ]}
                      >
                        {answer.selectedOption || 'Not Attempted'}
                      </Text>
                    </View>

                    {!answer.isCorrect && (
                      <View style={styles.answerLine}>
                        <Text style={styles.answerLabel}>Correct Answer: </Text>
                        <Text style={styles.correctAnswerValue}>
                          {answer.correctAnswer}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <ReportQuestionSheet
        visible={Boolean(reportModalQuestion)}
        onClose={() => setReportModalQuestion(null)}
        questionId={reportModalQuestion?.id}
        questionText={reportModalQuestion?.question}
        context={activeTest?.year ? 'pyq' : 'test'}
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

// =====================================================
// THEME-AWARE STYLES
// =====================================================

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    listContainer: {
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 30,
    },
    pageHeader: {
      marginBottom: 20,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 6,
    },
    pageTitle: {
      margin: 0,
      fontSize: 22,
      fontWeight: '700',
      color: theme.text,
      flex: 1,
      letterSpacing: -0.3,
    },
    pageSubtitle: {
      fontSize: 13.5,
      lineHeight: 20,
      color: theme.textSecondary,
    },
    testCard: {
      backgroundColor: theme.card,
      paddingVertical: 20,
      paddingHorizontal: 18,
      borderRadius: 12,
      marginBottom: 16,
      borderLeftWidth: 6,
      borderLeftColor: theme.primary,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    testLeft: {
      flex: 1,
      paddingRight: 10,
    },
    testBadge: {
      alignSelf: 'flex-start',
      backgroundColor: theme.primaryLight,
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 4,
    },
    testBadgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
    },
    sessionTitle: {
      marginTop: 8,
      marginBottom: 5,
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '600',
      color: theme.text,
    },
    attemptDate: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    boldText: {
      fontWeight: '700',
      color: theme.text,
    },
    testRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    scoreSection: {
      alignItems: 'flex-end',
    },
    listScore: {
      fontSize: 20,
      fontWeight: '700',
      color: '#10B981',
    },
    listTotal: {
      fontSize: 14,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    percentageText: {
      marginTop: 3,
      fontSize: 12,
      color: theme.textSecondary,
    },
    viewScoreButton: {
      backgroundColor: theme.primary,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 6,
    },
    viewScoreButtonText: {
      fontSize: 13,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    centerCard: {
      backgroundColor: theme.card,
      paddingVertical: 45,
      paddingHorizontal: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyCard: {
      backgroundColor: theme.card,
      paddingVertical: 45,
      paddingHorizontal: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.border,
      alignItems: 'center',
    },
    emptyIcon: {
      fontSize: 42,
      marginBottom: 10,
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.text,
      marginBottom: 6,
    },
    emptyText: {
      fontSize: 14,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    retryButton: {
      marginTop: 15,
      backgroundColor: theme.primary,
      paddingVertical: 8,
      paddingHorizontal: 20,
      borderRadius: 6,
    },
    retryButtonText: {
      color: '#FFFFFF',
      fontWeight: '600',
      fontSize: 14,
    },
    detailContainer: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 40,
    },
    headerBanner: {
      backgroundColor: theme.card,
      padding: 24,
      borderRadius: 12,
      borderLeftWidth: 6,
      borderLeftColor: theme.primary,
      marginBottom: 24,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    detailBadge: {
      alignSelf: 'flex-start',
      backgroundColor: theme.primaryLight,
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 4,
    },
    detailBadgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primaryDark || theme.primary,
    },
    detailTitle: {
      marginTop: 8,
      marginBottom: 5,
      fontSize: 24,
      lineHeight: 31,
      fontWeight: '700',
      color: theme.text,
    },
    detailMeta: {
      fontSize: 14,
      lineHeight: 21,
      color: theme.textSecondary,
    },
    summaryRow: {
      flexDirection: 'row',
      gap: 16,
      marginBottom: 24,
    },
    summaryCard: {
      flex: 1,
      minHeight: 150,
      backgroundColor: theme.card,
      padding: 20,
      borderRadius: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    summaryLabel: {
      fontSize: 14,
      color: theme.textSecondary,
      marginBottom: 8,
    },
    totalScore: {
      fontSize: 32,
      fontWeight: '700',
      color: theme.primary,
      marginBottom: 10,
    },
    totalQuestions: {
      fontSize: 16,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    percentageBadge: {
      alignSelf: 'flex-start',
      paddingVertical: 4,
      paddingHorizontal: 12,
      backgroundColor: theme.primaryLight,
      borderRadius: 20,
    },
    percentageBadgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primaryDark || theme.primary,
    },
    statRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    statValue: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.text,
    },
    correctLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: '#10B981',
    },
    incorrectLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: '#EF4444',
    },
    unattemptedLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: '#F59E0B',
    },
    progressCard: {
      backgroundColor: theme.card,
      padding: 20,
      borderRadius: 12,
      marginBottom: 24,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    progressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    progressTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.text,
    },
    progressPercentage: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.text,
    },
    progressTrack: {
      width: '100%',
      backgroundColor: theme.border,
      height: 12,
      borderRadius: 6,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 6,
    },
    reviewCard: {
      backgroundColor: theme.card,
      padding: 20,
      borderRadius: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    reviewTitle: {
      marginBottom: 16,
      fontSize: 18,
      fontWeight: '700',
      color: theme.text,
    },
    answersContainer: {
      gap: 12,
    },
    answerCard: {
      padding: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.border,
      borderLeftWidth: 4,
      backgroundColor: theme.card,
    },
    questionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 8,
    },
    questionTextFlex: {
      flex: 1,
      marginBottom: 0,
    },
    reportButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 7,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.background,
    },
    reportButtonReported: {
      borderColor: '#fcd34d',
      backgroundColor: 'rgba(245, 158, 11, 0.12)',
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
    questionText: {
      marginBottom: 8,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '600',
      color: theme.text,
    },
    answerLine: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginBottom: 4,
    },
    answerLabel: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    answerValue: {
      fontSize: 13,
      fontWeight: '700',
    },
    correctAnswerValue: {
      fontSize: 13,
      fontWeight: '700',
      color: '#10B981',
    },
    loadingDetails: {
      paddingVertical: 24,
      alignItems: 'center',
    },
    loadingText: {
      fontSize: 14,
      color: theme.textSecondary,
    },
    pageBackButton: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailBackButton: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    backButton: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      paddingVertical: 9,
      paddingHorizontal: 12,
      borderRadius: 10,
      marginBottom: 16,
    },
  });

export default ViewScoreScreen;