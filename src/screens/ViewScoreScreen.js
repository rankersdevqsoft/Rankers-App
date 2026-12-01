import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useDispatch } from 'react-redux';
import { httpRequest } from '../redux/Action';
import { API_END_POINTS } from '../api/ApiEndPonts';
import NEETLoader from '../components/NEETLoader';
import Pagination from '../components/Pagination';
import ReportQuestionSheet from '../components/ReportQuestionSheet';
import { useToast } from '../components/GlobalToast';
import { resetLocalProgress } from '../utils/pyqStorage';
import {
  AnimatedScreen,
  SlideInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
  useReducedMotion,
} from '../animations';

const ViewScoreScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const dispatch = useDispatch();
  const toast = useToast();
  const reduceMotion = useReducedMotion();

  // --- List & Tab States ---
  const [testList, setTestList] = useState([]);
  const [inProgressList, setInProgressList] = useState([]);
  const [activeTab, setActiveTab] = useState('completed'); // 'completed' | 'in_progress'
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const listRef = useRef(null);
  const hasLoadedOnceRef = useRef(false);
  const didAutoSwitchRef = useRef(false);

  // --- Submit In-Progress Modal States ---
  const [submittingProgressKey, setSubmittingProgressKey] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const confirmModalAnim = useRef(new Animated.Value(0)).current;

  // --- Detail States ---
  const [selectedTest, setSelectedTest] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);

  // --- Report States ---
  const [reportedIds, setReportedIds] = useState(new Set());
  const [reportModalQuestion, setReportModalQuestion] = useState(null);

  // ===================================================
  // FETCH COMPLETED & IN-PROGRESS LISTS
  // ===================================================

  const loadData = useCallback(
    (silent = false) => {
      if (!silent) {
        setListLoading(true);
        setListError(false);
      }

      // 1. Completed tests
      dispatch(
        httpRequest({
          key: API_END_POINTS.getMyPyqResults.KEY,
          silent,
          onSuccess: (res) => {
            const list = Array.isArray(res?.data) ? res.data : [];
            setTestList(list);
            setListLoading(false);
            setListError(false);
            hasLoadedOnceRef.current = true;
          },
          onError: (err) => {
            console.log('Failed to load test history:', err);
            if (!silent) {
              setListError(true);
            }
            setListLoading(false);
          },
        }),
      );

      // 2. In-progress draft tests
      dispatch(
        httpRequest({
          key: API_END_POINTS.getAllPyqProgress.KEY,
          silent: true,
          onSuccess: (res) => {
            const stats = res?.data || {};
            const inProg = Object.values(stats).filter(
              (item) => (Number(item?.solved) || 0) > 0,
            );
            setInProgressList(inProg);
          },
          onError: (err) => {
            console.log('Failed to load in-progress tests:', err);
          },
        }),
      );
    },
    [dispatch],
  );

  const loadReports = useCallback(() => {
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
  }, [dispatch]);

  useEffect(() => {
    loadData(false);
    loadReports();
  }, [loadData, loadReports]);

  // Refresh quietly when returning from PYQTestScreen
  useFocusEffect(
    useCallback(() => {
      if (hasLoadedOnceRef.current && !selectedTest) {
        loadData(true);
      }
    }, [loadData, selectedTest]),
  );

  // Auto-switch to In Progress tab if 0 completed tests & in-progress tests exist
  useEffect(() => {
    if (
      !listLoading &&
      !didAutoSwitchRef.current &&
      testList.length === 0 &&
      inProgressList.length > 0
    ) {
      didAutoSwitchRef.current = true;
      setActiveTab('in_progress');
    }
  }, [listLoading, testList.length, inProgressList.length]);

  // Modal animation
  useEffect(() => {
    if (confirmModal) {
      setConfirmModalVisible(true);
      if (reduceMotion) {
        confirmModalAnim.setValue(1);
      } else {
        confirmModalAnim.setValue(0);
        Animated.timing(confirmModalAnim, {
          toValue: 1,
          duration: ANIMATION_CONFIG.duration.quick,
          easing: ANIMATION_CONFIG.easing.easeOut,
          useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
        }).start();
      }
    } else {
      if (reduceMotion) {
        confirmModalAnim.setValue(0);
        setConfirmModalVisible(false);
      } else {
        Animated.timing(confirmModalAnim, {
          toValue: 0,
          duration: ANIMATION_CONFIG.duration.instant,
          easing: ANIMATION_CONFIG.easing.accelerate,
          useNativeDriver: ANIMATION_CONFIG.useNativeDriver,
        }).start(() => {
          setConfirmModalVisible(false);
        });
      }
    }
  }, [confirmModal, confirmModalAnim, reduceMotion]);

  // Android Hardware Back handling
  useEffect(() => {
    const onBack = () => {
      if (confirmModal) {
        if (!submittingProgressKey) {
          setConfirmModal(null);
        }
        return true;
      }
      if (reportModalQuestion) {
        setReportModalQuestion(null);
        return true;
      }
      if (selectedTest) {
        handleBackToList();
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [confirmModal, submittingProgressKey, reportModalQuestion, selectedTest]);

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
      }),
    );
  };

  const handleBackToList = () => {
    setSelectedTest(null);
    setDetailData(null);
    setDetailError(false);
  };

  // ===================================================
  // RESUME & SUBMIT IN-PROGRESS HANDLERS
  // ===================================================

  const handleResumeTest = (item) => {
    const isTopic = Boolean(item?.topic);
    navigation.navigate('PYQTestScreen', {
      type: isTopic ? 'topic' : 'year',
      value: isTopic ? item.topic : item.year,
    });
  };

  const handleConfirmSubmitProgress = (item) => {
    if (!item || submittingProgressKey) return;
    const itemKey = item.year ? `year_${item.year}` : `topic_${item.topic}`;
    setSubmittingProgressKey(itemKey);

    dispatch(
      httpRequest({
        key: API_END_POINTS.submitPyqProgressAsResult.KEY,
        data: {
          year: item.year || undefined,
          topic: item.topic || undefined,
        },
        onSuccess: async (res) => {
          setSubmittingProgressKey(null);
          setConfirmModal(null);
          await resetLocalProgress(
            item.topic ? 'topic' : 'year',
            item.topic || item.year,
          );
          toast?.success?.('Test submitted! Your score has been calculated.');
          loadData(true);
          if (res?.data) {
            handleSelectTest(res.data);
          } else {
            setActiveTab('completed');
          }
        },
        onError: (err) => {
          setSubmittingProgressKey(null);
          const message =
            err?.message ||
            err?.data?.message ||
            'Failed to submit test. Please try again.';
          toast?.error?.(message);
        },
      }),
    );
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

  const formatLastActive = (dateString) => {
    if (!dateString) return 'Recently';
    try {
      const d = new Date(dateString);
      const now = new Date();
      const isToday =
        d.getDate() === now.getDate() &&
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear();

      const timeStr = d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      if (isToday) return `Today, ${timeStr}`;

      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      const isYesterday =
        d.getDate() === yesterday.getDate() &&
        d.getMonth() === yesterday.getMonth() &&
        d.getFullYear() === yesterday.getFullYear();

      if (isYesterday) return `Yesterday, ${timeStr}`;

      return `${d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      })}, ${timeStr}`;
    } catch {
      return 'Recently';
    }
  };

  const getSessionLabel = (test) => {
    if (test?.topic) return decodeURIComponent(test.topic);
    if (test?.year) return `NEET PYQ ${test.year}`;
    return 'Practice Session';
  };

  // ===================================================
  // PAGINATION & TAB DATA
  // ===================================================

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const ITEMS_PER_PAGE = 10;
  const activeSourceList = activeTab === 'completed' ? testList : inProgressList;
  const totalItems = activeSourceList.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedList = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return activeSourceList.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [activeSourceList, currentPage]);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  // ===================================================
  // LIST HEADER (TITLE + TABS + BANNER)
  // ===================================================

  const renderListHeader = () => (
    <View>
      {/* Page Header */}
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
          Select any test to view detailed score breakdown or resume in-progress
          sessions.
        </Text>
      </View>

      {/* Tab Switcher: Completed Tests vs In Progress */}
      <View style={styles.tabBarWrapper}>
        <View style={styles.tabPillContainer}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleTabSwitch('completed')}
            style={[
              styles.tabButton,
              activeTab === 'completed' && styles.tabButtonActive,
            ]}
          >
            <MaterialIcons
              name="check-circle"
              size={14}
              color={
                activeTab === 'completed' ? '#FFFFFF' : theme.textSecondary
              }
            />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'completed' && styles.tabButtonTextActive,
              ]}
              numberOfLines={1}
            >
              Completed Tests
            </Text>
            <View
              style={[
                styles.tabCountBadge,
                activeTab === 'completed'
                  ? styles.tabCountBadgeActive
                  : styles.tabCountBadgeInactive,
              ]}
            >
              <Text
                style={[
                  styles.tabCountText,
                  activeTab === 'completed' && styles.tabCountTextActive,
                ]}
              >
                {testList.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleTabSwitch('in_progress')}
            style={[
              styles.tabButton,
              activeTab === 'in_progress' && styles.tabButtonActive,
            ]}
          >
            <MaterialIcons
              name="hourglass-top"
              size={14}
              color={
                activeTab === 'in_progress' ? '#FFFFFF' : theme.textSecondary
              }
            />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'in_progress' && styles.tabButtonTextActive,
              ]}
              numberOfLines={1}
            >
              In Progress
            </Text>
            {inProgressList.length > 0 && (
              <View
                style={[
                  styles.tabCountBadge,
                  activeTab === 'in_progress'
                    ? styles.amberBadgeActive
                    : styles.amberBadgeInactive,
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    activeTab === 'in_progress'
                      ? styles.amberBadgeTextActive
                      : styles.amberBadgeTextInactive,
                  ]}
                >
                  {inProgressList.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Banner on Completed tab if In-Progress tests exist */}
      {!listLoading &&
        !listError &&
        activeTab === 'completed' &&
        inProgressList.length > 0 && (
          <AnimatedPressable
            scaleTo={0.99}
            onPress={() => handleTabSwitch('in_progress')}
            style={styles.inProgressBanner}
          >
            <View style={styles.inProgressBannerLeft}>
              <MaterialIcons
                name="hourglass-top"
                size={18}
                color="#F59E0B"
              />
              <Text style={styles.inProgressBannerText}>
                You have{' '}
                <Text style={styles.inProgressBannerCount}>
                  {inProgressList.length}
                </Text>{' '}
                in-progress test{inProgressList.length > 1 ? 's' : ''} waiting to
                be resumed or submitted.
              </Text>
            </View>
            <View style={styles.inProgressBannerAction}>
              <Text style={styles.inProgressBannerLink}>Resume</Text>
              <MaterialIcons
                name="arrow-forward"
                size={14}
                color={isDark ? '#FCD34D' : '#92400E'}
              />
            </View>
          </AnimatedPressable>
        )}
    </View>
  );

  // ===================================================
  // COMPLETED TEST CARD
  // ===================================================

  const renderCompletedCard = (item, index) => {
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
            <Text style={styles.boldText}>{formatDate(item.createdAt)}</Text>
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
            <Text style={styles.viewScoreButtonText}>View Score</Text>
            <MaterialIcons name="arrow-forward" size={14} color="#FFFFFF" />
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
          delay={index * 40}
          duration={ANIMATION_CONFIG.duration.quick}
        >
          {card}
        </SlideInView>
      );
    }
    return card;
  };

  // ===================================================
  // IN-PROGRESS TEST CARD
  // ===================================================

  const renderInProgressCard = (item, index) => {
    const itemKey = item.year ? `year_${item.year}` : `topic_${item.topic}`;
    const title = item.topic
      ? decodeURIComponent(item.topic)
      : item.year
      ? `NEET PYQ ${item.year}`
      : 'Mock Practice Session';
    const subjectLabel = item.subject ? ` - ${item.subject}` : '';
    const isSubmittingThis = submittingProgressKey === itemKey;
    const progressPct = Math.min(100, Math.max(0, Number(item.percentage) || 0));

    const card = (
      <View style={styles.inProgCard}>
        {/* 1. Header Row: Badge + Title + Attempted Fraction */}
        <View style={styles.inProgHeader}>
          <View style={styles.inProgTitleBlock}>
            <View style={styles.inProgBadge}>
              <MaterialIcons name="hourglass-top" size={12} color="#F59E0B" />
              <Text style={styles.inProgBadgeText}>IN PROGRESS</Text>
            </View>
            <Text style={styles.inProgTitle} numberOfLines={2}>
              {title}
              {subjectLabel}
            </Text>
          </View>

          <View style={styles.inProgStatsRight}>
            <Text style={styles.inProgAttemptedText}>
              Attempted: {item.solved} / {item.totalQuestions} Qs
            </Text>
            <Text style={styles.inProgPctText}>({progressPct}% Completed)</Text>
          </View>
        </View>

        {/* 2. Last Active timestamp */}
        <View style={styles.lastActiveRow}>
          <MaterialIcons name="history" size={14} color={theme.textSecondary} />
          <Text style={styles.lastActiveText}>
            Last Active:{' '}
            <Text style={styles.boldText}>{formatLastActive(item.updatedAt)}</Text>
          </Text>
        </View>

        {/* 3. Sleek Progress Bar */}
        <View style={styles.inProgTrack}>
          <View
            style={[styles.inProgFill, { width: `${progressPct}%` }]}
          />
        </View>

        {/* 4. Action Buttons Row */}
        <View style={styles.inProgActions}>
          <AnimatedPressable
            scaleTo={0.97}
            disabled={isSubmittingThis}
            onPress={() => setConfirmModal(item)}
            style={[
              styles.endSubmitBtn,
              isSubmittingThis && styles.disabledBtn,
            ]}
          >
            {isSubmittingThis ? (
              <ActivityIndicator size="small" color="#10B981" />
            ) : (
              <MaterialIcons
                name="check-circle-outline"
                size={16}
                color={isDark ? '#34D399' : '#047857'}
              />
            )}
            <Text style={styles.endSubmitBtnText}>
              {isSubmittingThis ? 'Submitting...' : 'End & Submit'}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            scaleTo={0.97}
            onPress={() => handleResumeTest(item)}
            style={styles.resumeBtn}
          >
            <MaterialIcons name="play-arrow" size={18} color="#FFFFFF" />
            <Text style={styles.resumeBtnText}>Resume Test</Text>
          </AnimatedPressable>
        </View>
      </View>
    );

    if (index < 8) {
      return (
        <SlideInView
          key={itemKey}
          from="bottom"
          distance={12}
          delay={index * 40}
          duration={ANIMATION_CONFIG.duration.quick}
        >
          {card}
        </SlideInView>
      );
    }
    return card;
  };

  // ===================================================
  // CONFIRM END & SUBMIT MODAL
  // ===================================================

  const modalScale = confirmModalAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [ANIMATION_CONFIG.scale.modalInitial, 1],
  });

  const confirmModalTitle = confirmModal?.topic
    ? decodeURIComponent(confirmModal.topic)
    : `NEET PYQ ${confirmModal?.year || ''}`;

  const renderConfirmModal = () => {
    if (!confirmModalVisible) return null;
    const isSubmittingAny = submittingProgressKey !== null;
    const remaining =
      confirmModal?.remaining ??
      Math.max(
        0,
        (Number(confirmModal?.totalQuestions) || 0) -
          (Number(confirmModal?.solved) || 0),
      );

    return (
      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => {
          if (!isSubmittingAny) setConfirmModal(null);
        }}
      >
        <Animated.View
          style={[styles.modalOverlay, { opacity: confirmModalAnim }]}
        >
          <Animated.View
            style={[
              styles.modalCard,
              {
                opacity: confirmModalAnim,
                transform: [{ scale: reduceMotion ? 1 : modalScale }],
              },
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconBox}>
                <MaterialIcons name="check-circle" size={22} color="#10B981" />
              </View>
              <Text style={styles.modalTitle}>
                End Test & Calculate Score?
              </Text>
            </View>

            <Text style={styles.modalDesc}>
              You have answered{' '}
              <Text style={styles.boldText}>{confirmModal?.solved || 0}</Text>{' '}
              out of{' '}
              <Text style={styles.boldText}>
                {confirmModal?.totalQuestions || 0}
              </Text>{' '}
              questions in{' '}
              <Text style={styles.boldText}>{confirmModalTitle}</Text>.
              {'\n\n'}
              The remaining <Text style={styles.boldText}>{remaining}</Text>{' '}
              unanswered question{remaining !== 1 ? 's' : ''} will be marked as
              unattempted, and your final score report will be generated
              immediately.
            </Text>

            <View style={styles.modalActions}>
              <AnimatedPressable
                scaleTo={0.97}
                disabled={isSubmittingAny}
                onPress={() => setConfirmModal(null)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </AnimatedPressable>

              <AnimatedPressable
                scaleTo={0.97}
                disabled={isSubmittingAny}
                onPress={() => handleConfirmSubmitProgress(confirmModal)}
                style={[
                  styles.modalConfirmBtn,
                  isSubmittingAny && styles.disabledBtn,
                ]}
              >
                {isSubmittingAny ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <MaterialIcons name="check" size={16} color="#FFFFFF" />
                )}
                <Text style={styles.modalConfirmText}>
                  {isSubmittingAny
                    ? 'Submitting...'
                    : 'Yes, Submit & View Score'}
                </Text>
              </AnimatedPressable>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    );
  };

  // ===================================================
  // LIST SCREEN
  // ===================================================

  const renderListEmpty = () => {
    if (listLoading) {
      return (
        <View style={styles.centerCard}>
          <NEETLoader
            inline
            loadingText="Loading your test records..."
          />
        </View>
      );
    }

    if (listError) {
      return (
        <View style={styles.centerCard}>
          <MaterialIcons
            name="error-outline"
            size={42}
            color="#EF4444"
            style={styles.emptyErrorIcon}
          />
          <Text style={styles.emptyTitle}>
            Failed to load your test history.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadData(false)}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (activeTab === 'in_progress') {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>✅</Text>
          <Text style={styles.emptyTitle}>
            No in-progress tests found.
          </Text>
          <Text style={styles.emptyText}>
            All your mock tests are complete and submitted.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={styles.emptyTitle}>
          You haven't completed any test yet.
        </Text>
        <Text style={styles.emptyText}>
          Complete a PYQ or topic test to view your detailed score
          analysis.
        </Text>
      </View>
    );
  };

  if (!selectedTest) {
    return (
      <SafeAreaView style={styles.container}>
        <AnimatedScreen>
          <FlatList
            ref={listRef}
            data={listLoading || listError ? [] : paginatedList}
            keyExtractor={(item) =>
              activeTab === 'completed'
                ? item._id
                : item.year
                ? `year_${item.year}`
                : `topic_${item.topic}`
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
            ListHeaderComponent={renderListHeader()}
            ListFooterComponent={
              !listLoading && !listError && totalItems > ITEMS_PER_PAGE ? (
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalItems}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={handlePageChange}
                  itemLabel="tests"
                />
              ) : null
            }
            renderItem={({ item, index }) =>
              activeTab === 'completed'
                ? renderCompletedCard(item, index)
                : renderInProgressCard(item, index)
            }
            ListEmptyComponent={renderListEmpty()}
          />
          {renderConfirmModal()}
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
          {/* BACK TO ALL TESTS BUTTON */}
          <AnimatedPressable
            scaleTo={0.96}
            onPress={handleBackToList}
            style={styles.backButton}
          >
            <MaterialIcons name="arrow-back" size={16} color={theme.text} />
            <Text style={styles.backButtonText}>Back to All Tests</Text>
          </AnimatedPressable>

          {/* HEADER BANNER */}
          <SlideInView from="top" distance={12} duration={300}>
            <View style={styles.headerBanner}>
              <View style={styles.detailBadge}>
                <Text style={styles.detailBadgeText}>
                  {activeTest.year ? `PYQ ${activeTest.year}` : 'Topic Practice'}
                </Text>
              </View>
              <Text style={styles.detailTitle}>
                {getSessionLabel(activeTest)}
              </Text>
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

          {/* PROGRESS BAR */}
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
                  activeTest.percentage >= 50
                    ? styles.progressFillSuccess
                    : styles.progressFillDanger,
                  {
                    width: `${Math.min(
                      100,
                      Math.max(0, Number(activeTest.percentage) || 0),
                    )}%`,
                  },
                ]}
              />
            </View>
          </View>

          {/* QUESTION-WISE REVIEW */}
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
                  const qId = String(
                    answer.questionId?._id || answer.questionId || '',
                  );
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
                        <Text
                          style={[styles.questionText, styles.questionTextFlex]}
                        >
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
                              color={
                                isReported ? '#d97706' : theme.textSecondary
                              }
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
                            isUnattempted
                              ? styles.answerUnattempted
                              : answer.isCorrect
                              ? styles.answerCorrect
                              : styles.answerWrong,
                          ]}
                        >
                          {answer.selectedOption || 'Not Attempted'}
                        </Text>
                      </View>

                      {!answer.isCorrect && (
                        <View style={styles.answerLine}>
                          <Text style={styles.answerLabel}>
                            Correct Answer:{' '}
                          </Text>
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
// THEME-AWARE STYLES (MATCHING WEB VIEW SCORE)
// =====================================================

const createStyles = (theme, isDark) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    listContainer: {
      paddingHorizontal: 16,
      paddingTop: 18,
      paddingBottom: 32,
    },
    pageHeader: {
      marginBottom: 16,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 6,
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

    // --- Tab Switcher ---
    tabBarWrapper: {
      marginBottom: 18,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    tabPillContainer: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc',
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 999,
      padding: 4,
      gap: 4,
      maxWidth: '100%',
    },
    tabButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 13,
      borderRadius: 999,
      flexShrink: 1,
    },
    tabButtonActive: {
      backgroundColor: '#6366f1',
      shadowColor: '#6366f1',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 6,
      elevation: 3,
    },
    tabButtonText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: theme.textSecondary,
      flexShrink: 1,
    },
    tabButtonTextActive: {
      color: '#FFFFFF',
    },
    tabCountBadge: {
      paddingHorizontal: 7,
      paddingVertical: 1.5,
      borderRadius: 999,
    },
    tabCountBadgeActive: {
      backgroundColor: 'rgba(255,255,255,0.25)',
    },
    tabCountBadgeInactive: {
      backgroundColor: isDark ? '#334155' : '#e2e8f0',
    },
    tabCountText: {
      fontSize: 11,
      fontWeight: '700',
      color: theme.text,
    },
    tabCountTextActive: {
      color: '#FFFFFF',
    },
    amberBadgeActive: {
      backgroundColor: '#fbbf24',
    },
    amberBadgeInactive: {
      backgroundColor: 'rgba(245, 158, 11, 0.2)',
    },
    amberBadgeTextActive: {
      color: '#451a03',
    },
    amberBadgeTextInactive: {
      color: '#F59E0B',
    },

    // --- Amber In-Progress Banner on Completed Tab ---
    inProgressBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      padding: 13,
      borderRadius: 12,
      borderWidth: 1,
      marginBottom: 16,
      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB',
      borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
      shadowColor: '#F59E0B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 1,
    },
    inProgressBannerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      flex: 1,
    },
    inProgressBannerText: {
      fontSize: 12.5,
      lineHeight: 18,
      color: isDark ? '#FCD34D' : '#92400E',
      flex: 1,
    },
    inProgressBannerCount: {
      fontWeight: '800',
    },
    inProgressBannerAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      flexShrink: 0,
    },
    inProgressBannerLink: {
      fontSize: 12.5,
      fontWeight: '800',
      textDecorationLine: 'underline',
      color: isDark ? '#FCD34D' : '#92400E',
    },

    // --- Completed Test Card ---
    testCard: {
      backgroundColor: theme.card,
      paddingVertical: 18,
      paddingHorizontal: 16,
      borderRadius: 12,
      marginBottom: 14,
      borderLeftWidth: 6,
      borderLeftColor: '#3B82F6',
      borderWidth: 1,
      borderColor: theme.border,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.3 : 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    testLeft: {
      flex: 1,
      paddingRight: 6,
    },
    testBadge: {
      alignSelf: 'flex-start',
      backgroundColor: isDark ? '#334155' : '#EFF6FF',
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 5,
    },
    testBadgeText: {
      fontSize: 11.5,
      fontWeight: '600',
      color: '#3B82F6',
    },
    sessionTitle: {
      marginTop: 8,
      marginBottom: 4,
      fontSize: 16.5,
      lineHeight: 22,
      fontWeight: '700',
      color: theme.text,
    },
    attemptDate: {
      fontSize: 12.5,
      color: theme.textSecondary,
    },
    boldText: {
      fontWeight: '700',
      color: theme.text,
    },
    testRight: {
      alignItems: 'flex-end',
      gap: 8,
    },
    scoreSection: {
      alignItems: 'flex-end',
    },
    listScore: {
      fontSize: 19,
      fontWeight: '700',
      color: '#10B981',
    },
    listTotal: {
      fontSize: 13.5,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    percentageText: {
      marginTop: 2,
      fontSize: 11.5,
      color: theme.textSecondary,
    },
    viewScoreButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: '#6366f1',
      paddingVertical: 7,
      paddingHorizontal: 12,
      borderRadius: 10,
      shadowColor: '#6366f1',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.22,
      shadowRadius: 4,
      elevation: 2,
    },
    viewScoreButtonText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#FFFFFF',
    },

    // --- In-Progress Card ---
    inProgCard: {
      backgroundColor: theme.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      borderLeftWidth: 6,
      borderLeftColor: '#F59E0B',
      padding: 16,
      marginBottom: 14,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.3 : 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
    inProgHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 8,
    },
    inProgTitleBlock: {
      flex: 1,
      minWidth: '58%',
    },
    inProgBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 5,
      paddingVertical: 4,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: 'rgba(245, 158, 11, 0.15)',
      borderWidth: 1,
      borderColor: 'rgba(245, 158, 11, 0.3)',
      marginBottom: 7,
    },
    inProgBadgeText: {
      fontSize: 10.5,
      fontWeight: '800',
      letterSpacing: 0.6,
      color: '#F59E0B',
    },
    inProgTitle: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '800',
      color: theme.text,
    },
    inProgStatsRight: {
      alignItems: 'flex-end',
    },
    inProgAttemptedText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: '#F59E0B',
    },
    inProgPctText: {
      fontSize: 11.5,
      color: theme.textSecondary,
      marginTop: 2,
    },
    lastActiveRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginBottom: 11,
    },
    lastActiveText: {
      fontSize: 12,
      color: theme.textSecondary,
    },
    inProgTrack: {
      width: '100%',
      height: 10,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(51, 65, 85, 0.65)' : '#E5E7EB',
      overflow: 'hidden',
      marginBottom: 14,
    },
    inProgFill: {
      height: '100%',
      borderRadius: 999,
      backgroundColor: '#F59E0B',
    },
    inProgActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      flexWrap: 'wrap',
      gap: 10,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    endSubmitBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: isDark
        ? 'rgba(16, 185, 129, 0.4)'
        : 'rgba(5, 150, 105, 0.35)',
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#ECFDF5',
    },
    endSubmitBtnText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: isDark ? '#34D399' : '#047857',
    },
    resumeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      paddingVertical: 9,
      paddingHorizontal: 15,
      borderRadius: 11,
      backgroundColor: '#6366f1',
      shadowColor: '#6366f1',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 5,
      elevation: 2,
    },
    resumeBtnText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    disabledBtn: {
      opacity: 0.6,
    },

    // --- Empty / Error Cards ---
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
    emptyErrorIcon: {
      marginBottom: 10,
    },
    emptyIcon: {
      fontSize: 36,
      marginBottom: 10,
    },
    emptyTitle: {
      fontSize: 16.5,
      fontWeight: '700',
      color: theme.text,
      marginBottom: 6,
      textAlign: 'center',
    },
    emptyText: {
      fontSize: 13,
      color: theme.textSecondary,
      textAlign: 'center',
      lineHeight: 19,
    },
    retryButton: {
      marginTop: 14,
      backgroundColor: '#3B82F6',
      paddingVertical: 9,
      paddingHorizontal: 18,
      borderRadius: 8,
    },
    retryButtonText: {
      color: '#FFFFFF',
      fontWeight: '600',
      fontSize: 14,
    },

    // --- Confirmation Modal ---
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 18,
    },
    modalCard: {
      width: '100%',
      maxWidth: 420,
      backgroundColor: theme.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.35,
      shadowRadius: 20,
      elevation: 16,
    },
    modalHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 12,
    },
    modalIconBox: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalTitle: {
      fontSize: 17.5,
      fontWeight: '700',
      color: theme.text,
      flex: 1,
    },
    modalDesc: {
      fontSize: 13.5,
      lineHeight: 20,
      color: theme.textSecondary,
      marginBottom: 18,
    },
    modalActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: 10,
      flexWrap: 'wrap',
    },
    modalCancelBtn: {
      paddingVertical: 9,
      paddingHorizontal: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    modalCancelText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    modalConfirmBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 9,
      paddingHorizontal: 16,
      borderRadius: 10,
      backgroundColor: '#059669',
      shadowColor: '#10B981',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 5,
      elevation: 2,
    },
    modalConfirmText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },

    // --- Detail Screen ---
    detailContainer: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 40,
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
      paddingHorizontal: 13,
      borderRadius: 11,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    backButtonText: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.text,
    },
    headerBanner: {
      backgroundColor: theme.card,
      padding: 20,
      borderRadius: 12,
      borderLeftWidth: 6,
      borderLeftColor: '#3B82F6',
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 18,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    detailBadge: {
      alignSelf: 'flex-start',
      backgroundColor: isDark ? '#334155' : '#EFF6FF',
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 4,
    },
    detailBadgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: isDark ? '#60A5FA' : '#1D4ED8',
    },
    detailTitle: {
      marginTop: 8,
      marginBottom: 5,
      fontSize: 22,
      lineHeight: 29,
      fontWeight: '700',
      color: theme.text,
    },
    detailMeta: {
      fontSize: 13.5,
      lineHeight: 20,
      color: theme.textSecondary,
    },
    summaryRow: {
      flexDirection: 'row',
      gap: 14,
      marginBottom: 18,
    },
    summaryCard: {
      flex: 1,
      minHeight: 140,
      backgroundColor: theme.card,
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    summaryLabel: {
      fontSize: 13,
      color: theme.textSecondary,
      marginBottom: 8,
    },
    totalScore: {
      fontSize: 30,
      fontWeight: '700',
      color: '#3B82F6',
      marginBottom: 10,
    },
    totalQuestions: {
      fontSize: 15,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    percentageBadge: {
      alignSelf: 'flex-start',
      paddingVertical: 4,
      paddingHorizontal: 11,
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#EFF6FF',
      borderRadius: 20,
    },
    percentageBadgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: isDark ? '#60A5FA' : '#1D4ED8',
    },
    statRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    statValue: {
      fontSize: 13.5,
      fontWeight: '700',
      color: theme.text,
    },
    correctLabel: {
      fontSize: 13.5,
      fontWeight: '600',
      color: '#10B981',
    },
    incorrectLabel: {
      fontSize: 13.5,
      fontWeight: '600',
      color: '#EF4444',
    },
    unattemptedLabel: {
      fontSize: 13.5,
      fontWeight: '600',
      color: '#F59E0B',
    },
    progressCard: {
      backgroundColor: theme.card,
      padding: 18,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 18,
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
      backgroundColor: isDark ? '#334155' : '#E2E8F0',
      height: 11,
      borderRadius: 6,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 6,
    },
    progressFillSuccess: {
      backgroundColor: '#10B981',
    },
    progressFillDanger: {
      backgroundColor: '#EF4444',
    },
    reviewCard: {
      backgroundColor: theme.card,
      padding: 18,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    reviewTitle: {
      marginBottom: 14,
      fontSize: 17.5,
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
    answerUnattempted: {
      color: '#F59E0B',
    },
    answerCorrect: {
      color: '#10B981',
    },
    answerWrong: {
      color: '#EF4444',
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
  });

export default ViewScoreScreen;
