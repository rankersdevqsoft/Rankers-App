import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import { useToast } from '../components/GlobalToast';
import { decryptPYQPayload } from '../utils/DecryptPYQ';
import NEETLoader from '../components/NEETLoader';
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
} from '../animations';

const PYQScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);
  const dispatch = useDispatch();
  const toast = useToast();

  // --- API & Data States ---
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [years, setYears] = useState([]);
  const [topics, setTopics] = useState([]);

  // --- UI States ---
  const [filterMode, setFilterMode] = useState('year'); // 'year' | 'topic'
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const listRef = useRef(null);

  // --- Progress State (Synchronized with Backend MongoDB & Local Fallback) ---
  const [solvedMap, setSolvedMap] = useState({});
  const [resettingItem, setResettingItem] = useState(null);
  const [resetModalItem, setResetModalItem] = useState(null);

  // --- Helpers for question counts ---
  const getQuestionCountByYear = useCallback(
    (year) => {
      return questions.filter((q) => q.year?.toString() === year).length;
    },
    [questions]
  );

  const getQuestionCountByTopic = useCallback(
    (topic) => {
      return questions.filter((q) => q.topic?.toString().trim() === topic).length;
    },
    [questions]
  );

  // --- 1. Fetch & Decrypt Questions from Backend ---
  const fetchQuestions = useCallback(() => {
    setLoading(true);
    setHasError(false);

    dispatch(
      httpRequest({
        key: API_END_POINTS.getUserAllPYQ.KEY,
        onSuccess: async (res) => {
          let data = [];

          if (res?.data?.payload && res?.data?.iv && res?.data?.tag) {
            try {
              data = await decryptPYQPayload(res.data);
            } catch (err) {
              console.log('❌ PYQ DECRYPT ERROR:', err?.message);
              toast.error('Unable to decrypt questions. Please try again.');
              setLoading(false);
              setHasError(true);
              return;
            }
          } else if (Array.isArray(res?.data)) {
            data = res.data;
          }

          setQuestions(data);

          const uniqueYears = [
            ...new Set(data.map((q) => q.year?.toString()).filter(Boolean)),
          ].sort((a, b) => Number(b) - Number(a));
          setYears(uniqueYears);

          const uniqueTopics = [
            ...new Set(
              data.map((q) => q.topic?.toString().trim()).filter(Boolean)
            ),
          ].sort((a, b) => a.localeCompare(b));
          setTopics(uniqueTopics);

          setLoading(false);
        },
        onError: () => {
          toast.error('Failed to load questions. Please try again later.');
          setLoading(false);
          setHasError(true);
        },
      })
    );
  }, [dispatch, toast]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  // --- 2. Load Solved Progress Map ---
  const loadSolvedMap = useCallback(() => {
    if (questions.length === 0) return;

    dispatch(
      httpRequest({
        key: API_END_POINTS.getAllPyqProgress.KEY,
        onSuccess: async (res) => {
          const beStats = res?.data || {};
          const map = {};

          for (const yr of years) {
            const key = `year_${yr}`;
            const total = getQuestionCountByYear(yr);
            const beItem = beStats[key];
            const localSolved = await getSolvedCount('year', yr, total);
            const solved = beItem
              ? Math.min(Number(beItem.solved) || 0, total)
              : localSolved;
            const remaining = Math.max(0, total - solved);
            map[key] = { solved, remaining, total };
          }

          for (const tp of topics) {
            const key = `topic_${tp}`;
            const total = getQuestionCountByTopic(tp);
            const beItem = beStats[key];
            const localSolved = await getSolvedCount('topic', tp, total);
            const solved = beItem
              ? Math.min(Number(beItem.solved) || 0, total)
              : localSolved;
            const remaining = Math.max(0, total - solved);
            map[key] = { solved, remaining, total };
          }

          setSolvedMap(map);
        },
        onError: async () => {
          // Offline / LocalStorage Cache Fallback
          const map = {};
          for (const yr of years) {
            const total = getQuestionCountByYear(yr);
            const solved = await getSolvedCount('year', yr, total);
            map[`year_${yr}`] = {
              solved,
              remaining: Math.max(0, total - solved),
              total,
            };
          }
          for (const tp of topics) {
            const total = getQuestionCountByTopic(tp);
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
  }, [dispatch, questions.length, years, topics, getQuestionCountByYear, getQuestionCountByTopic]);

  useEffect(() => {
    if (questions.length > 0) {
      loadSolvedMap();
    }
  }, [questions, years, topics, loadSolvedMap]);

  useFocusEffect(
    useCallback(() => {
      if (questions.length > 0) {
        loadSolvedMap();
      }
    }, [questions.length, loadSolvedMap])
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
          key={`${item}-${index}`}
          from="bottom"
          distance={12}
          delay={index * 50}
          duration={ANIMATION_CONFIG.duration.quick}
        >
          {cardElement}
        </SlideInView>
      );
    }

    return cardElement;
  };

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

              <View style={styles.mainTitleRow}>
                <MaterialIcons
                  name="menu-book"
                  size={24}
                  color={isDark ? '#F8FAFC' : '#0F172A'}
                />
                <Text style={styles.title}>Previous Year Questions</Text>
              </View>

              <View style={styles.headerSpacer} />
            </View>

            <Text style={styles.subtitle}>
              Choose your preferred structural method to initialize mock test evaluations
            </Text>
          </View>
        </SlideInView>

        {/* CONTROLS (Year-Wise / Topic-Wise Switch & Search) */}
        <SlideInView from="bottom" distance={10} delay={60}>
          <View style={styles.controlsContainer}>
            <View style={styles.modeCapsule}>
              <AnimatedPressable
                scaleTo={0.96}
                style={[styles.modeButton, filterMode === 'year' && styles.activeModeButton]}
                onPress={() => handleFilterMode('year')}
              >
                <MaterialIcons
                  name="calendar-today"
                  size={15}
                  color={filterMode === 'year' ? '#FFFFFF' : '#94A3B8'}
                />
                <Text
                  style={[styles.modeText, filterMode === 'year' && styles.activeModeText]}
                >
                  Year-Wise
                </Text>
              </AnimatedPressable>

              <AnimatedPressable
                scaleTo={0.96}
                style={[styles.modeButton, filterMode === 'topic' && styles.activeModeButton]}
                onPress={() => handleFilterMode('topic')}
              >
                <MaterialIcons
                  name="label"
                  size={15}
                  color={filterMode === 'topic' ? '#FFFFFF' : '#94A3B8'}
                />
                <Text
                  style={[styles.modeText, filterMode === 'topic' && styles.activeModeText]}
                >
                  Topic-Wise
                </Text>
              </AnimatedPressable>
            </View>

            <View style={styles.searchContainer}>
              <MaterialIcons name="search" size={20} color="#64748B" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={
                  filterMode === 'year' ? 'Search exam year...' : 'Search syllabus topic...'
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
          <FadeInView style={styles.centerFill}>
            <NEETLoader />
            <Text style={styles.loadingText}>Syncing Medical PYQ Index...</Text>
          </FadeInView>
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
            keyExtractor={(item) => String(item)}
            renderItem={renderCard}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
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
      paddingTop: 16,
      paddingBottom: 16,
      paddingHorizontal: 16,
      alignItems: 'center',
    },

    headerTopRow: {
      width: '100%',
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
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

    mainTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },

    headerSpacer: {
      width: 38,
    },

    title: {
      fontSize: 20,
      fontWeight: '800',
      color: isDark ? '#F8FAFC' : '#0F172A',
      textAlign: 'center',
    },

    subtitle: {
      marginTop: 4,
      fontSize: 12,
      lineHeight: 18,
      color: isDark ? '#94A3B8' : '#64748B',
      textAlign: 'center',
      maxWidth: 340,
    },

    controlsContainer: {
      paddingHorizontal: 16,
      marginBottom: 16,
    },

    modeCapsule: {
      alignSelf: 'center',
      flexDirection: 'row',
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      borderRadius: 100,
      padding: 4,
      marginBottom: 12,
    },

    modeButton: {
      height: 36,
      paddingHorizontal: 16,
      borderRadius: 100,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },

    activeModeButton: {
      backgroundColor: '#4F46E5',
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
      height: 46,
      width: '100%',
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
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
      paddingBottom: 30,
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
