import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  Animated,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import { useToast } from '../components/GlobalToast';
import { PyqListSkeleton } from '../components/ScreenSkeletons';
import PYQYearCard from '../components/PYQYearCard';
import ConfirmModal from '../components/ConfirmModal';
import Pagination from '../components/Pagination';
import { getSolvedCount, resetLocalProgress } from '../utils/pyqStorage';
import {
  AnimatedScreen,
  SlideInView,
  FadeInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
  useReducedMotion,
} from '../animations';

const PYQ_SUMMARY_CACHE_KEY = '@rankers_pyq_summary_v1';

const PYQScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);
  const dispatch = useDispatch();
  const toast = useToast();

  // --- Summary States (Fast aggregated index, no 6k+ full payload download) ---
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [years, setYears] = useState([]);
  const [topics, setTopics] = useState([]);
  const [yearCounts, setYearCounts] = useState({});
  const [topicCounts, setTopicCounts] = useState({});

  // --- UI States ---
  const [filterMode, setFilterMode] = useState('year'); // 'year' | 'topic'
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [segmentWidth, setSegmentWidth] = useState(0);
  const segmentSlideAnim = useRef(new Animated.Value(0)).current;
  const [currentPage, setCurrentPage] = useState(1);
  const listRef = useRef(null);
  const hasLoadedSummaryRef = useRef(false);

  useEffect(() => {
    const target = filterMode === 'year' ? 0 : 1;
    if (reduceMotion) {
      segmentSlideAnim.setValue(target);
      return;
    }
    Animated.spring(segmentSlideAnim, {
      toValue: target,
      tension: 85,
      friction: 11,
      useNativeDriver: true,
    }).start();
  }, [filterMode, segmentSlideAnim, reduceMotion]);

  // --- Progress State (Synchronized with Backend MongoDB & Local Fallback) ---
  const [solvedMap, setSolvedMap] = useState({});
  const [resettingItem, setResettingItem] = useState(null);
  const [resetModalItem, setResetModalItem] = useState(null);

  const getQuestionCountByYear = useCallback(
    (yr) => yearCounts[yr] || 0,
    [yearCounts]
  );

  const getQuestionCountByTopic = useCallback(
    (tp) => topicCounts[tp] || 0,
    [topicCounts]
  );

  const applySummaryData = useCallback((summaryData) => {
    const yearList = Array.isArray(summaryData?.years) ? summaryData.years : [];
    const topicList = Array.isArray(summaryData?.topics) ? summaryData.topics : [];

    const yNames = [];
    const yCounts = {};
    yearList.forEach((item) => {
      const y = String(item?.year || '').trim();
      if (y) {
        yNames.push(y);
        yCounts[y] = Number(item?.count) || 0;
      }
    });
    yNames.sort((a, b) => Number(b) - Number(a));

    const tNames = [];
    const tCounts = {};
    topicList.forEach((item) => {
      const t = String(item?.topic || '').trim();
      if (t) {
        tNames.push(t);
        tCounts[t] = Number(item?.count) || 0;
      }
    });
    tNames.sort((a, b) => a.localeCompare(b));

    hasLoadedSummaryRef.current = yNames.length > 0 || tNames.length > 0;
    setYears(yNames);
    setTopics(tNames);
    setYearCounts(yCounts);
    setTopicCounts(tCounts);
  }, []);

  // --- 1. Fetch Lightweight PYQ Summary (years & topics + counts in <50ms) ---
  const fetchQuestions = useCallback(() => {
    if (!hasLoadedSummaryRef.current) {
      setLoading(true);
    }
    setHasError(false);

    dispatch(
      httpRequest({
        key: API_END_POINTS.getPyqSummary.KEY,
        skipReduxStore: true,
        onSuccess: (res) => {
          const summaryData = res?.data || {};
          applySummaryData(summaryData);
          AsyncStorage.setItem(
            PYQ_SUMMARY_CACHE_KEY,
            JSON.stringify(summaryData)
          ).catch(() => {});
          setLoading(false);
        },
        onError: () => {
          if (!hasLoadedSummaryRef.current) {
            toast.error('Failed to load questions. Please try again later.');
            setHasError(true);
          }
          setLoading(false);
        },
      })
    );
  }, [dispatch, toast, applySummaryData]);

  // Hydrate instant cache on mount + refresh from network in parallel
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(PYQ_SUMMARY_CACHE_KEY)
      .then((cached) => {
        if (!mounted || !cached) return;
        const parsed = JSON.parse(cached);
        if (parsed && (parsed.years?.length || parsed.topics?.length)) {
          applySummaryData(parsed);
          setLoading(false);
        }
      })
      .catch(() => {});

    fetchQuestions();
    return () => {
      mounted = false;
    };
  }, [applySummaryData, fetchQuestions]);

  // --- 2. Load Solved Progress Map ---
  const loadSolvedMap = useCallback(() => {
    if (years.length === 0 && topics.length === 0) return;

    dispatch(
      httpRequest({
        key: API_END_POINTS.getAllPyqProgress.KEY,
        skipReduxStore: true,
        onSuccess: async (res) => {
          const beStats = res?.data || {};
          const map = {};

          for (const yr of years) {
            const key = `year_${yr}`;
            const total = yearCounts[yr] || 0;
            const beItem = beStats[key];
            const solved = beItem
              ? Math.min(Number(beItem.solved) || 0, total)
              : await getSolvedCount('year', yr, total);
            map[key] = { solved, remaining: Math.max(0, total - solved), total };
          }

          for (const tp of topics) {
            const key = `topic_${tp}`;
            const total = topicCounts[tp] || 0;
            const beItem = beStats[key];
            const solved = beItem
              ? Math.min(Number(beItem.solved) || 0, total)
              : await getSolvedCount('topic', tp, total);
            map[key] = { solved, remaining: Math.max(0, total - solved), total };
          }

          setSolvedMap(map);
        },
        onError: async () => {
          // Offline / LocalStorage Cache Fallback
          const map = {};
          for (const yr of years) {
            const total = yearCounts[yr] || 0;
            const solved = await getSolvedCount('year', yr, total);
            map[`year_${yr}`] = {
              solved,
              remaining: Math.max(0, total - solved),
              total,
            };
          }
          for (const tp of topics) {
            const total = topicCounts[tp] || 0;
            const solved = await getSolvedCount('topic', tp, total);
            map[`topic_${tp}`] = {
              solved,
              remaining: Math.max(0, total - solved),
              total,
            };
          }
          setSolvedMap(map);
        },
      })
    );
  }, [dispatch, years, topics, yearCounts, topicCounts]);

  useEffect(() => {
    if (years.length > 0 || topics.length > 0) {
      loadSolvedMap();
    }
  }, [years, topics, loadSolvedMap]);

  useFocusEffect(
    useCallback(() => {
      if (years.length > 0 || topics.length > 0) {
        loadSolvedMap();
      }
    }, [years.length, topics.length, loadSolvedMap])
  );

  // --- Filtered items by search query ---
  const filteredItems = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();
    const source = filterMode === 'year' ? years : topics;

    if (!search) return source;
    return source.filter((item) => item.toLowerCase().includes(search));
  }, [filterMode, years, topics, searchQuery]);

  // Pagination Calculations (10 items per page)
  const ITEMS_PER_PAGE = 10;
  const totalItems = filteredItems.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;

  useEffect(() => {
    setCurrentPage(1);
  }, [filterMode, searchQuery]);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredItems, currentPage]);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const handleFilterMode = (mode) => {
    setFilterMode(mode);
    setSearchQuery('');
  };

  // --- 3. Navigate to PYQ Test Screen ---
  const handleCardPress = (item) => {
    navigation.navigate('PYQTestScreen', {
      type: filterMode,
      value: item,
    });
  };

  // --- 4. Reset Progress ---
  const handleReset = (item) => {
    const statKey = `${filterMode}_${item}`;
    const currentSolved = solvedMap[statKey]?.solved || 0;
    if (currentSolved === 0) {
      toast.info('No progress to reset');
      return;
    }
    if (resettingItem === item) return;
    setResetModalItem(item);
  };

  const executeReset = async () => {
    if (!resetModalItem) return;
    const item = resetModalItem;
    const isYearMode = filterMode === 'year';
    const label = isYearMode ? `Year ${item}` : item;
    const statKey = `${filterMode}_${item}`;
    const totalCount = isYearMode
      ? getQuestionCountByYear(item)
      : getQuestionCountByTopic(item);

    setResettingItem(item);

    await resetLocalProgress(filterMode, item);

    setSolvedMap((prev) => ({
      ...prev,
      [statKey]: { solved: 0, remaining: totalCount, total: totalCount },
    }));

    const payloadData = isYearMode
      ? { year: String(item) }
      : { topic: String(item) };

    dispatch(
      httpRequest({
        key: API_END_POINTS.deletePyqProgress.KEY,
        params: payloadData,
        data: payloadData,
        onSuccess: () => {
          setResettingItem(null);
          setResetModalItem(null);
          toast.success(`Progress reset successfully for "${label}"!`);
          loadSolvedMap();
        },
        onError: (err) => {
          setResettingItem(null);
          setResetModalItem(null);
          console.log('Failed to reset backend progress:', err);
          toast.error('Failed to reset progress on server. Reset locally.');
          loadSolvedMap();
        },
      })
    );
  };

  // --- Render Individual Card Item with Subtle Stagger on first items ---
  const renderCard = ({ item, index }) => {
    const isYearMode = filterMode === 'year';
    const total = isYearMode
      ? getQuestionCountByYear(item)
      : getQuestionCountByTopic(item);
    const statKey = `${filterMode}_${item}`;
    const solved = solvedMap[statKey]?.solved || 0;

    const cardElement = (
      <PYQYearCard
        year={item}
        total={total}
        solved={solved}
        isResetting={resettingItem === item}
        categoryLabel={isYearMode ? 'NEET PYQ' : 'SYLLABUS TOPIC'}
        onStart={() => handleCardPress(item)}
        onReset={() => handleReset(item)}
      />
    );

    // Stagger animation only for first 8 items on current page to keep scroll 60 FPS
    if (index < 8) {
      return (
        <SlideInView
          key={`${filterMode}-${currentPage}-${item}`}
          from="bottom"
          distance={14}
          delay={index * 55}
          duration={ANIMATION_CONFIG.duration.normal}
        >
          {cardElement}
        </SlideInView>
      );
    }

    return cardElement;
  };

  const tabTrackWidth = segmentWidth > 8 ? (segmentWidth - 8) / 2 : 0;
  const activeCountLabel = !loading
    ? `${totalItems} ${filterMode === 'year' ? 'Years' : 'Topics'}`
    : '';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <AnimatedScreen>
        {/* HEADER SECTION */}
        <SlideInView from="top" distance={10} duration={300}>
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <AnimatedPressable
                scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                style={styles.mainBackButton}
                onPress={() => navigation.goBack()}
              >
                <MaterialIcons
                  name="arrow-back"
                  size={20}
                  color={isDark ? '#F8FAFC' : '#0F172A'}
                />
              </AnimatedPressable>

              <View style={styles.headerTitleBlock}>
                <Text style={styles.title}>Previous Year Questions</Text>
                <Text numberOfLines={1} style={styles.subtitle}>
                  Practice NEET papers by year or topic
                </Text>
              </View>

              {activeCountLabel ? (
                <View style={styles.countChip}>
                  <Text style={styles.countChipText}>{activeCountLabel}</Text>
                </View>
              ) : (
                <View style={styles.headerSpacer} />
              )}
            </View>
          </View>
        </SlideInView>

        {/* CONTROLS (Animated Sliding Segmented Control & Search) */}
        <SlideInView from="bottom" distance={10} delay={60}>
          <View style={styles.controlsContainer}>
            <View
              style={styles.modeCapsule}
              onLayout={(e) => setSegmentWidth(e.nativeEvent.layout.width)}
            >
              {tabTrackWidth > 0 && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.modeActiveIndicator,
                    {
                      width: tabTrackWidth,
                      transform: [
                        {
                          translateX: segmentSlideAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, tabTrackWidth],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              )}

              <AnimatedPressable
                scaleTo={0.97}
                style={styles.modeButton}
                onPress={() => handleFilterMode('year')}
              >
                <MaterialIcons
                  name="calendar-today"
                  size={15}
                  color={filterMode === 'year' ? '#FFFFFF' : '#94A3B8'}
                />
                <Text
                  style={[
                    styles.modeText,
                    filterMode === 'year' && styles.activeModeText,
                  ]}
                >
                  Year-Wise
                </Text>
              </AnimatedPressable>

              <AnimatedPressable
                scaleTo={0.97}
                style={styles.modeButton}
                onPress={() => handleFilterMode('topic')}
              >
                <MaterialIcons
                  name="label"
                  size={15}
                  color={filterMode === 'topic' ? '#FFFFFF' : '#94A3B8'}
                />
                <Text
                  style={[
                    styles.modeText,
                    filterMode === 'topic' && styles.activeModeText,
                  ]}
                >
                  Topic-Wise
                </Text>
              </AnimatedPressable>
            </View>

            <View
              style={[
                styles.searchContainer,
                isSearchFocused && styles.searchContainerFocused,
              ]}
            >
              <MaterialIcons
                name="search"
                size={20}
                color={isSearchFocused ? '#6366F1' : '#64748B'}
              />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                placeholder={
                  filterMode === 'year'
                    ? 'Search exam year...'
                    : 'Search syllabus topic...'
                }
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
              />
              {searchQuery.length > 0 && (
                <AnimatedPressable
                  scaleTo={0.9}
                  style={styles.clearButton}
                  onPress={() => setSearchQuery('')}
                >
                  <MaterialIcons name="close" size={18} color="#94A3B8" />
                </AnimatedPressable>
              )}
            </View>
          </View>
        </SlideInView>

        {/* MAIN CONTENT AREA */}
        {loading ? (
          <PyqListSkeleton />
        ) : hasError ? (
          <FadeInView style={styles.emptyContainer}>
            <MaterialIcons name="error-outline" size={48} color="#EF4444" />
            <Text style={styles.emptyTitle}>Failed to Load Questions</Text>
            <Text style={styles.emptyText}>
              Unable to fetch previous year questions. Please check your internet connection.
            </Text>
            <AnimatedPressable
              scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
              style={styles.retryButton}
              onPress={fetchQuestions}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </AnimatedPressable>
          </FadeInView>
        ) : filteredItems.length === 0 ? (
          <FadeInView style={styles.emptyContainer}>
            <MaterialIcons name="find-in-page" size={46} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Match Found</Text>
            <Text style={styles.emptyText}>
              No records found for your selected {filterMode === 'year' ? 'year' : 'topic'} parameters.
            </Text>
            {searchQuery.length > 0 && (
              <AnimatedPressable
                scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                style={styles.retryButton}
                onPress={() => setSearchQuery('')}
              >
                <Text style={styles.retryButtonText}>Clear Filter</Text>
              </AnimatedPressable>
            )}
          </FadeInView>
        ) : (
          <FlatList
            ref={listRef}
            data={paginatedItems}
            keyExtractor={(item) => `${filterMode}-${item}`}
            renderItem={renderCard}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: Math.max(insets.bottom, 16) + 120 },
            ]}
            ListFooterComponent={
              totalItems > ITEMS_PER_PAGE ? (
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalItems}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={handlePageChange}
                  itemLabel={filterMode === 'year' ? 'years' : 'topics'}
                />
              ) : null
            }
          />
        )}

        {/* RESET CONFIRMATION MODAL */}
        <ConfirmModal
          visible={Boolean(resetModalItem)}
          title="Reset Mock Test Progress"
          description={
            resetModalItem
              ? `All progress for ${
                  filterMode === 'year' ? `Year ${resetModalItem}` : resetModalItem
                } will be deleted (${
                  solvedMap[`${filterMode}_${resetModalItem}`]?.solved || 0
                } answered questions will be cleared).`
              : ''
          }
          infoText="This action cannot be undone. All your answered questions for this set will be wiped."
          icon="refresh"
          iconColor="#F59E0B"
          confirmText="Reset Now"
          confirmButtonColor="#EF4444"
          cancelText="Cancel"
          loading={Boolean(resettingItem)}
          onConfirm={executeReset}
          onCancel={() => {
            if (!resettingItem) setResetModalItem(null);
          }}
        />
      </AnimatedScreen>
    </SafeAreaView>
  );
};

export default PYQScreen;

const createStyles = (isDark) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#0F172A' : '#F8FAFC',
    },

    header: {
      paddingTop: 12,
      paddingBottom: 12,
      paddingHorizontal: 16,
    },

    headerTopRow: {
      width: '100%',
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    mainBackButton: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      alignItems: 'center',
      justifyContent: 'center',
    },

    headerTitleBlock: {
      flex: 1,
    },

    headerSpacer: {
      width: 38,
    },

    title: {
      fontSize: 18,
      fontWeight: '800',
      color: isDark ? '#F8FAFC' : '#0F172A',
      letterSpacing: -0.2,
    },

    subtitle: {
      marginTop: 2,
      fontSize: 11.5,
      color: isDark ? '#94A3B8' : '#64748B',
    },

    countChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(99, 102, 241, 0.35)' : '#E0E7FF',
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.14)' : '#EEF2FF',
    },

    countChipText: {
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? '#A5B4FC' : '#4F46E5',
    },

    controlsContainer: {
      paddingHorizontal: 16,
      marginBottom: 14,
    },

    modeCapsule: {
      width: '100%',
      flexDirection: 'row',
      position: 'relative',
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      borderRadius: 14,
      padding: 4,
      marginBottom: 10,
    },

    modeActiveIndicator: {
      position: 'absolute',
      top: 4,
      left: 4,
      bottom: 4,
      borderRadius: 10,
      backgroundColor: '#4F46E5',
      shadowColor: '#4F46E5',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.28,
      shadowRadius: 5,
      elevation: 2,
    },

    modeButton: {
      flex: 1,
      height: 36,
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      zIndex: 1,
    },

    modeText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: isDark ? '#94A3B8' : '#64748B',
    },

    activeModeText: {
      color: '#FFFFFF',
    },

    searchContainer: {
      height: 45,
      width: '100%',
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      borderRadius: 13,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
    },

    searchContainerFocused: {
      borderColor: '#6366F1',
    },

    searchInput: {
      flex: 1,
      height: '100%',
      paddingVertical: 0,
      paddingHorizontal: 8,
      fontSize: 13.5,
      color: isDark ? '#F8FAFC' : '#0F172A',
    },

    clearButton: {
      width: 30,
      height: 30,
      justifyContent: 'center',
      alignItems: 'center',
    },

    listContent: {
      paddingHorizontal: 16,
      paddingBottom: 100,
    },

    centerFill: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingBottom: 40,
    },

    loadingText: {
      marginTop: 12,
      fontSize: 13,
      fontWeight: '500',
      color: isDark ? '#94A3B8' : '#64748B',
    },

    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: isDark ? '#334155' : '#E2E8F0',
      borderRadius: 16,
      marginHorizontal: 16,
      marginBottom: 30,
      paddingHorizontal: 20,
      paddingVertical: 40,
    },

    emptyTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: isDark ? '#F8FAFC' : '#0F172A',
      marginTop: 12,
      marginBottom: 6,
    },

    emptyText: {
      fontSize: 12.5,
      lineHeight: 18,
      color: isDark ? '#94A3B8' : '#64748B',
      textAlign: 'center',
      maxWidth: 280,
      marginBottom: 16,
    },

    retryButton: {
      paddingVertical: 9,
      paddingHorizontal: 20,
      borderRadius: 10,
      backgroundColor: '#4F46E5',
    },

    retryButtonText: {
      fontSize: 13,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });
