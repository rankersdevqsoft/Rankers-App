import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  FlatList,
  InteractionManager,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import { useToast } from '../components/GlobalToast';
import { decryptPYQPayload } from '../utils/DecryptPYQ';
import { useTheme } from '../context/ThemeContext'; 
import { PyqTestSkeleton } from '../components/ScreenSkeletons';
import AutoImage from '../components/AutoImage';
import PYQLeaveModal from '../components/PYQLeaveModal';
import ReportQuestionSheet from '../components/ReportQuestionSheet';
import { markSolved, resetLocalProgress, saveLocalDraft, getLocalDraft } from '../utils/pyqStorage';
import {
  AnimatedScreen,
  SlideInView,
  ScaleInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
  useReducedMotion,
} from '../animations';

const CHUNK_SIZE = 25;

const mapRawQuestion = (item, fallbackYear, fallbackTopic) => ({
  id: item._id,
  year: item.year || fallbackYear,
  topic: item.topic || fallbackTopic,
  question: item.question,
  options: Array.isArray(item.options)
    ? item.options.map((opt) =>
        typeof opt === 'string' ? opt.replace(/[[\]"'\\]/g, '') : opt,
      )
    : [],
  correctAnswer: item.correctAnswer,
  explanation: item.explanation || 'No explanation provided.',
  questionImage: item.questionImage || item.image || '',
  explanationImage: item.explanationImage || item.explanationImg || '',
});

const PYQTestScreen = ({ route, navigation }) => {
  const { type = 'year', value = '' } = route?.params || {};

  const isTopicMode = type === 'topic';
  const year = isTopicMode ? undefined : value;
  const topic = isTopicMode ? value : undefined;

  const dispatch = useDispatch();
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  // --- Theme initialization ---
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);
  const reduceMotion = useReducedMotion();

  // --- Fetch / question states ---
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [totalQuestionCount, setTotalQuestionCount] = useState(0);
  const [loadedPageCount, setLoadedPageCount] = useState(0);
  const [totalPagesCount, setTotalPagesCount] = useState(1);
  const [isFetchingChunk, setIsFetchingChunk] = useState(false);

  // --- Quiz states ---
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResult, setShowResult] = useState(false);

  // --- Animation for instant, smooth question switching ---
  const questionAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      questionAnim.setValue(1);
      return;
    }
    questionAnim.setValue(0);
    Animated.timing(questionAnim, {
      toValue: 1,
      duration: 180,
      easing: ANIMATION_CONFIG.easing.easeOut,
      useNativeDriver: true,
    }).start();
  }, [currentIndex, questionAnim, reduceMotion]);

  // --- Submit states ---
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [serverResultData, setServerResultData] = useState(null);

  // --- Leave confirmation modal states ---
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [isSavingLeave, setIsSavingLeave] = useState(false);
  const [isDiscardingLeave, setIsDiscardingLeave] = useState(false);

  const testStartTimeRef = useRef(null);
  const paletteScrollRef = useRef(null);
  const savedIdsFetchedRef = useRef(false);
  const testKey = `${type}:${value}`;
  const hasInitializedRef = useRef(null);
  const isExitingRef = useRef(false);

  // --- Reels-style Chunked Streaming Refs ---
  const testSessionRef = useRef(0);
  const questionsRef = useRef([]);
  questionsRef.current = questions;
  const loadedPageRef = useRef(0);
  const totalPagesRef = useRef(1);
  const chunkFetchInFlightRef = useRef(false);
  const seenIdsRef = useRef(new Set());
  const pendingResumeRef = useRef(null); // null | { targetIndex }
  const pendingAdvanceNextRef = useRef(false);
  const prefetchTimerRef = useRef(null);

  // --- Saved question states ---
  const [savedIds, setSavedIds] = useState(new Set());
  const [savingQuestionId, setSavingQuestionId] = useState(null);

  // --- Report question states ---
  const [reportedIds, setReportedIds] = useState(new Set());
  const [reportModalQuestion, setReportModalQuestion] = useState(null);

  // Fetch saved & reported question IDs for the user (only once per mount)
  useEffect(() => {
    if (savedIdsFetchedRef.current) return;
    savedIdsFetchedRef.current = true;

    dispatch(
      httpRequest({
        key: API_END_POINTS.getUserSavedQuestionIds.KEY,
        onSuccess: (res) => {
          const ids = res?.data?.ids || res?.ids;
          if (Array.isArray(ids)) {
            setSavedIds(new Set(ids.map((id) => String(id))));
          }
        },
        onError: (err) => {
          console.log('Failed to fetch saved question IDs:', err);
        },
      }),
    );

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
        onError: (err) => {
          console.log('Failed to fetch reported question IDs:', err);
        },
      }),
    );
  }, [dispatch]);

  const handleToggleSave = (questionId) => {
    if (!questionId || savingQuestionId) return;
    const qIdStr = String(questionId);
    const wasSaved = savedIds.has(qIdStr);

    // Optimistic update
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (wasSaved) next.delete(qIdStr);
      else next.add(qIdStr);
      return next;
    });
    setSavingQuestionId(questionId);

    dispatch(
      httpRequest({
        key: API_END_POINTS.toggleSaveQuestion.KEY,
        params: { questionId },
        onSuccess: (res) => {
          setSavingQuestionId(null);
          const isNowSaved = res?.data?.isSaved ?? !wasSaved;
          toastRef.current?.success(
            isNowSaved
              ? 'Question saved to your collection'
              : 'Question removed from saved',
          );
        },
        onError: () => {
          setSavingQuestionId(null);
          // Revert on error
          setSavedIds((prev) => {
            const next = new Set(prev);
            if (wasSaved) next.add(qIdStr);
            else next.delete(qIdStr);
            return next;
          });
          toastRef.current?.error('Failed to update saved question');
        },
      }),
    );
  };

  // --- Back / Leave Confirmation Logic (Web Parity & Gestures) ---
  const handleBackPress = useCallback(() => {
    const attempted = Object.keys(answers).length;
    if (attempted > 0 && !showResult) {
      setShowLeaveModal(true);
      return true;
    }
    isExitingRef.current = true;
    navigation.goBack();
    return true;
  }, [answers, showResult, navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      const attempted = Object.keys(answers).length;
      if (attempted === 0 || showResult || isExitingRef.current) {
        return;
      }
      e.preventDefault();
      setShowLeaveModal(true);
    });

    return unsubscribe;
  }, [navigation, answers, showResult]);

  useEffect(() => {
    const onHardwareBack = () => {
      const attempted = Object.keys(answers).length;
      if (attempted > 0 && !showResult) {
        setShowLeaveModal(true);
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onHardwareBack,
    );
    return () => subscription.remove();
  }, [answers, showResult]);

  const handleResume = () => {
    setShowLeaveModal(false);
  };

  const handleSaveAndLeave = () => {
    setIsSavingLeave(true);
    saveLocalDraft(type, value, answers, currentIndex);
    dispatch(
      httpRequest({
        key: API_END_POINTS.savePyqProgress.KEY,
        data: {
          year,
          topic,
          answers,
          currentIndex,
          startTime: testStartTimeRef.current,
          totalQuestions: Math.max(totalQuestionCount, questions.length),
        },
        skipReduxStore: true,
        onSuccess: () => {
          setIsSavingLeave(false);
          setShowLeaveModal(false);
          isExitingRef.current = true;
          navigation.goBack();
        },
        onError: () => {
          setIsSavingLeave(false);
          setShowLeaveModal(false);
          isExitingRef.current = true;
          navigation.goBack();
        },
      }),
    );
  };

  const handleDiscardAndLeave = () => {
    setIsDiscardingLeave(true);
    resetLocalProgress(type, value);
    dispatch(
      httpRequest({
        key: API_END_POINTS.deletePyqProgress.KEY,
        params: { year, topic },
        data: { year, topic },
        onSuccess: () => {
          setIsDiscardingLeave(false);
          setShowLeaveModal(false);
          isExitingRef.current = true;
          navigation.goBack();
        },
        onError: () => {
          setIsDiscardingLeave(false);
          setShowLeaveModal(false);
          isExitingRef.current = true;
          navigation.goBack();
        },
      }),
    );
  };

  useEffect(() => {
    if (paletteScrollRef.current && questions.length > 0 && currentIndex < questions.length) {
      try {
        paletteScrollRef.current.scrollToIndex({
          index: currentIndex,
          viewPosition: 0.35,
          animated: true,
        });
      } catch (_) {}
    }
  }, [currentIndex, questions.length]);

  useEffect(() => {
    return () => {
      testSessionRef.current += 1;
      if (prefetchTimerRef.current) {
        clearTimeout(prefetchTimerRef.current);
      }
    };
  }, []);

  const decodeChunkQuestions = useCallback(
    async (res) => {
      let rawData = [];
      if (res?.data?.payload && res?.data?.iv && res?.data?.tag) {
        rawData = await decryptPYQPayload(res.data);
      } else if (Array.isArray(res?.data)) {
        rawData = res.data;
      }

      const fresh = [];
      for (let i = 0; i < rawData.length; i += 1) {
        const item = rawData[i];
        const qId = String(item?._id || '');
        if (qId && seenIdsRef.current.has(qId)) continue;
        if (qId) seenIdsRef.current.add(qId);
        fresh.push(mapRawQuestion(item, year, topic));
      }
      return fresh;
    },
    [year, topic]
  );

  const loadChunkPage = useCallback(
    (pageToLoad, sessionId) => {
      if (
        chunkFetchInFlightRef.current ||
        sessionId !== testSessionRef.current ||
        isExitingRef.current
      ) {
        return;
      }

      chunkFetchInFlightRef.current = true;
      setIsFetchingChunk(true);

      dispatch(
        httpRequest({
          key: API_END_POINTS.getUserAllPYQ.KEY,
          params: { year, topic, page: pageToLoad, limit: CHUNK_SIZE },
          skipReduxStore: true,
          onSuccess: async (res) => {
            if (sessionId !== testSessionRef.current || isExitingRef.current) {
              chunkFetchInFlightRef.current = false;
              return;
            }

            try {
              const decoded = await decodeChunkQuestions(res);
              if (sessionId !== testSessionRef.current) {
                chunkFetchInFlightRef.current = false;
                return;
              }

              const serverTotal = Number(res?.total) || 0;
              const serverTotalPages = Number(res?.totalPages) || 1;
              loadedPageRef.current = pageToLoad;
              totalPagesRef.current = serverTotalPages;
              setLoadedPageCount(pageToLoad);
              setTotalPagesCount(serverTotalPages);

              let mergedLen = questionsRef.current.length + decoded.length;
              setQuestions((prev) => {
                const next = decoded.length > 0 ? [...prev, ...decoded] : prev;
                mergedLen = next.length;
                return next;
              });

              if (serverTotal > 0) {
                setTotalQuestionCount(serverTotal);
              } else {
                setTotalQuestionCount(mergedLen);
              }

              // Check if a saved resume index was waiting for this chunk
              if (pendingResumeRef.current !== null) {
                const targetIdx = pendingResumeRef.current;
                if (targetIdx < mergedLen || pageToLoad >= serverTotalPages) {
                  const clamped = Math.min(Math.max(0, targetIdx), Math.max(0, mergedLen - 1));
                  pendingResumeRef.current = null;
                  setCurrentIndex(clamped);
                  setLoading(false);
                }
              }

              // If user tapped Next on the frontier while this chunk was fetching
              if (pendingAdvanceNextRef.current) {
                pendingAdvanceNextRef.current = false;
                setCurrentIndex((prevIdx) =>
                  prevIdx + 1 < mergedLen ? prevIdx + 1 : prevIdx
                );
              }

              chunkFetchInFlightRef.current = false;
              setIsFetchingChunk(false);

              // Background Reels-style silent prefetch for remaining chunks
              if (pageToLoad < serverTotalPages) {
                prefetchTimerRef.current = setTimeout(() => {
                  InteractionManager.runAfterInteractions(() => {
                    loadChunkPage(pageToLoad + 1, sessionId);
                  });
                }, 40);
              }
            } catch (err) {
              chunkFetchInFlightRef.current = false;
              setIsFetchingChunk(false);
              pendingAdvanceNextRef.current = false;
              console.log('❌ PYQ CHUNK DECRYPT ERROR:', err?.message || err);
            }
          },
          onError: () => {
            chunkFetchInFlightRef.current = false;
            setIsFetchingChunk(false);
            pendingAdvanceNextRef.current = false;
            if (pendingResumeRef.current !== null) {
              pendingResumeRef.current = null;
              setLoading(false);
            }
          },
        })
      );
    },
    [dispatch, year, topic, decodeChunkQuestions]
  );

  useEffect(() => {
    // Prevent duplicate initialization or re-runs when test is already loaded
    if (hasInitializedRef.current === testKey) {
      return;
    }
    hasInitializedRef.current = testKey;
    testSessionRef.current += 1;
    const sessionId = testSessionRef.current;

    if (prefetchTimerRef.current) {
      clearTimeout(prefetchTimerRef.current);
    }
    chunkFetchInFlightRef.current = false;
    loadedPageRef.current = 0;
    totalPagesRef.current = 1;
    seenIdsRef.current = new Set();
    pendingResumeRef.current = null;
    pendingAdvanceNextRef.current = false;

    setQuestions([]);
    setTotalQuestionCount(0);
    setLoadedPageCount(0);
    setTotalPagesCount(1);
    setIsFetchingChunk(false);
    setCurrentIndex(0);
    setAnswers({});
    setShowResult(false);
    setSubmitAttempted(false);
    setIsSubmitting(false);
    setSubmitError(false);
    setServerResultData(null);
    testStartTimeRef.current = Date.now();
    setLoading(true);

    let firstChunkLoaded = false;
    let progressResolved = false;
    let savedProgress = null;
    let chunk1Count = 0;
    let chunk1TotalPages = 1;

    const tryFinalizeInitialOpen = () => {
      if (!firstChunkLoaded || !progressResolved || sessionId !== testSessionRef.current) {
        return;
      }

      let resumeIdx = 0;
      if (
        savedProgress &&
        savedProgress.answers &&
        typeof savedProgress.answers === 'object' &&
        Object.keys(savedProgress.answers).length > 0
      ) {
        setAnswers(savedProgress.answers);
        if (savedProgress.startTime) {
          testStartTimeRef.current = savedProgress.startTime;
        }
        resumeIdx = Number(savedProgress.currentIndex) || 0;
        if (savedProgress.answers[resumeIdx] !== undefined) {
          // Find first unanswered question cleanly
          let firstUnsolved = 0;
          while (savedProgress.answers[firstUnsolved] !== undefined) {
            firstUnsolved += 1;
          }
          resumeIdx = firstUnsolved;
        }
      }

      if (resumeIdx < chunk1Count || chunk1TotalPages <= 1) {
        const clamped = Math.min(Math.max(0, resumeIdx), Math.max(0, chunk1Count - 1));
        setCurrentIndex(clamped);
        setLoading(false);
      } else {
        // Wait briefly for background prefetch to cross resumeIdx so Continue Test lands right on target Q
        pendingResumeRef.current = resumeIdx;
      }

      if (chunk1TotalPages > 1) {
        prefetchTimerRef.current = setTimeout(() => {
          InteractionManager.runAfterInteractions(() => {
            loadChunkPage(2, sessionId);
          });
        }, pendingResumeRef.current !== null ? 0 : 40);
      }
    };

    // Fetch Chunk 1 (only 25 questions) AND Progress in parallel!
    chunkFetchInFlightRef.current = true;
    dispatch(
      httpRequest({
        key: API_END_POINTS.getUserAllPYQ.KEY,
        params: { year, topic, page: 1, limit: CHUNK_SIZE },
        skipReduxStore: true,
        onSuccess: async (res) => {
          chunkFetchInFlightRef.current = false;
          if (sessionId !== testSessionRef.current) return;

          try {
            const firstChunk = await decodeChunkQuestions(res);
            if (sessionId !== testSessionRef.current) return;

            const serverTotal = Number(res?.total) || firstChunk.length;
            chunk1TotalPages = Number(res?.totalPages) || 1;
            chunk1Count = firstChunk.length;

            loadedPageRef.current = 1;
            totalPagesRef.current = chunk1TotalPages;
            setLoadedPageCount(1);
            setTotalPagesCount(chunk1TotalPages);
            setTotalQuestionCount(serverTotal);
            setQuestions(firstChunk);

            firstChunkLoaded = true;
            tryFinalizeInitialOpen();
          } catch (err) {
            console.log('❌ PYQ DECRYPT ERROR:', err);
            toastRef.current?.error('Unable to decrypt questions. Please try again.');
            setLoading(false);
          }
        },
        onError: () => {
          chunkFetchInFlightRef.current = false;
          if (sessionId !== testSessionRef.current) return;
          toastRef.current?.error('Failed to load questions. Please try again later.');
          setLoading(false);
        },
      })
    );

    dispatch(
      httpRequest({
        key: API_END_POINTS.getPyqProgress.KEY,
        params: { year, topic },
        skipReduxStore: true,
        onSuccess: async (progRes) => {
          const dbProgress = progRes?.data;
          if (
            dbProgress &&
            dbProgress.answers &&
            typeof dbProgress.answers === 'object' &&
            Object.keys(dbProgress.answers).length > 0
          ) {
            savedProgress = dbProgress;
          } else {
            savedProgress = await getLocalDraft(type, value);
          }
          progressResolved = true;
          tryFinalizeInitialOpen();
        },
        onError: async () => {
          savedProgress = await getLocalDraft(type, value);
          progressResolved = true;
          tryFinalizeInitialOpen();
        },
      })
    );
  }, [testKey, year, topic, type, value, dispatch, decodeChunkQuestions, loadChunkPage]);

  const currentQuestion = questions[currentIndex];
  const userSelection = answers[currentIndex];
  const isCurrentSaved = Boolean(
    currentQuestion &&
      savedIds.has(String(currentQuestion.id || currentQuestion._id)),
  );
  const isCurrentSaving = Boolean(
    currentQuestion &&
      savingQuestionId === (currentQuestion.id || currentQuestion._id),
  );
  const currentQuestionId = currentQuestion
    ? String(currentQuestion.id || currentQuestion._id)
    : '';
  const isCurrentReported = Boolean(
    currentQuestionId && reportedIds.has(currentQuestionId),
  );
  const reportContext =
    route?.params?.context === 'test' || type === 'test' ? 'test' : 'pyq';
  const effectiveTotalQuestions = Math.max(totalQuestionCount, questions.length);
  const hasMoreChunks = loadedPageCount < totalPagesCount;

  const syncProgressToServer = useCallback(
    (nextIdx, nextAnswers) => {
      saveLocalDraft(type, value, nextAnswers, nextIdx);
      if (Object.keys(nextAnswers).length === 0) return;
      dispatch(
        httpRequest({
          key: API_END_POINTS.savePyqProgress.KEY,
          data: {
            year,
            topic,
            answers: nextAnswers,
            currentIndex: nextIdx,
            startTime: testStartTimeRef.current,
            totalQuestions: Math.max(totalQuestionCount, questionsRef.current.length),
          },
          skipReduxStore: true,
          onError: (err) => {
            console.log('Failed to auto-save PYQ progress:', err);
          },
        })
      );
    },
    [dispatch, type, value, year, topic, totalQuestionCount]
  );

  const handleSelection = (selectedOpt) => {
    if (answers[currentIndex] != null) return;
    const nextAnswers = { ...answers, [currentIndex]: selectedOpt };
    setAnswers(nextAnswers);

    const qId = currentQuestion?.id || currentQuestion?._id;
    if (qId) {
      markSolved(type, value, qId);
    }
    syncProgressToServer(currentIndex, nextAnswers);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      syncProgressToServer(nextIdx, answers);

      // Look-ahead Reels buffer: trigger next chunk when approaching end of loaded buffer
      if (nextIdx >= questions.length - 6 && loadedPageRef.current < totalPagesRef.current) {
        loadChunkPage(loadedPageRef.current + 1, testSessionRef.current);
      }
    } else if (loadedPageRef.current < totalPagesRef.current) {
      pendingAdvanceNextRef.current = true;
      loadChunkPage(loadedPageRef.current + 1, testSessionRef.current);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      setCurrentIndex(prevIdx);
      syncProgressToServer(prevIdx, answers);
    }
  };

  const goToQuestion = (index) => {
    if (index === currentIndex || index < 0 || index >= questions.length) return;
    setCurrentIndex(index);
    syncProgressToServer(index, answers);
    if (index >= questions.length - 6 && loadedPageRef.current < totalPagesRef.current) {
      loadChunkPage(loadedPageRef.current + 1, testSessionRef.current);
    }
  };

  const calculateScore = () => {
    let right = 0;
    let wrong = 0;

    questions.forEach((q, i) => {
      if (answers[i]) {
        if (answers[i] === q.correctAnswer) right++;
        else wrong++;
      }
    });

    const totalCount = effectiveTotalQuestions;
    return {
      right,
      wrong,
      total: totalCount,
      attempted: Object.keys(answers).length,
      neetScore: right * 2,
      maxScore: totalCount * 2,
    };
  };

  const handleSubmitTest = () => {
    if (isSubmitting) return;

    const answersPayload = questions.map((q, i) => ({
      questionId: q.id,
      selectedOption: answers[i] || null,
    }));

    const timeTakenSeconds = testStartTimeRef.current
      ? Math.round((Date.now() - testStartTimeRef.current) / 1000)
      : undefined;

    setSubmitAttempted(true);
    setIsSubmitting(true);
    setSubmitError(false);

    dispatch(
      httpRequest({
        key: API_END_POINTS.submitPyqResult.KEY,
        data: {
          answers: answersPayload,
          year: year || undefined,
          topic: topic || undefined,
          timeTakenSeconds,
        },
        onSuccess: (res) => {
          setServerResultData(res?.data || null);
          setIsSubmitting(false);
          resetLocalProgress(type, value);
        },
        onError: () => {
          setSubmitError(true);
          setIsSubmitting(false);
        },
      }),
    );

    setShowResult(true);
  };

  const progress =
    effectiveTotalQuestions > 0
      ? ((currentIndex + 1) / effectiveTotalQuestions) * 100
      : 0;

  const displayTitle = isTopicMode ? value : `NEET ${year}`;

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <PyqTestSkeleton />
      </SafeAreaView>
    );
  }

  if (showResult) {
    const localScore = calculateScore();
    const usingServerData = !!serverResultData;

    const totalQuestions = serverResultData?.totalQuestions ?? localScore.total;
    const correctCount = serverResultData?.correctCount ?? localScore.right;
    const wrongCount = serverResultData?.wrongCount ?? localScore.wrong;
    const unattemptedCount =
      serverResultData?.unattemptedCount ??
      localScore.total - localScore.attempted;
    const displayScore = serverResultData?.score ?? localScore.neetScore;
    const displayMaxScore = serverResultData?.maxScore ?? localScore.maxScore;
    const attemptedCount = totalQuestions - unattemptedCount;

    return (
      <SafeAreaView style={styles.container}>
        <AnimatedScreen>
          <ScrollView contentContainerStyle={styles.resultScroll}>
            <ScaleInView duration={ANIMATION_CONFIG.duration.smooth}>
              <View style={styles.resultCard}>
                <Text style={styles.resultTitle}>Analysis Matrix 🏆</Text>

                <Text style={styles.resultSubtitle}>
                  NEET Evaluation Dashboard — Session {displayTitle}
                  {isSubmitting && ' · Saving...'}
                  {submitAttempted && !isSubmitting && usingServerData && ' · Saved ✓'}
                  {submitAttempted && !isSubmitting && submitError && ' · Save failed'}
                </Text>

                <View style={styles.scoreBox}>
                  <Text style={styles.scoreLabel}>NET OBTAINED SCORE</Text>
                  <Text style={styles.score}>
                    {displayScore}
                    <Text style={styles.maxScore}> / {displayMaxScore}</Text>
                  </Text>
                </View>

                <View style={styles.metricsRow}>
                  <View style={[styles.metricCard, styles.correctCard]}>
                    <Text style={styles.metricLabel}>CORRECT</Text>
                    <Text style={styles.correctText}>+{correctCount}</Text>
                  </View>

                  <View style={[styles.metricCard, styles.wrongCard]}>
                    <Text style={styles.metricLabel}>INCORRECT</Text>
                    <Text style={styles.wrongText}>-{wrongCount}</Text>
                  </View>

                  <View style={[styles.metricCard, styles.attemptedCard]}>
                    <Text style={styles.metricLabel}>ATTEMPTED</Text>
                    <Text style={styles.attemptedText}>
                      {attemptedCount} / {totalQuestions}
                    </Text>
                  </View>
                </View>

                <View style={styles.resultActions}>
                  <AnimatedPressable
                    scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                    style={styles.primaryButton}
                    onPress={() => {
                      setShowResult(false);
                      setCurrentIndex(0);
                      setAnswers({});
                      setServerResultData(null);
                      resetLocalProgress(type, value);
                      dispatch(
                        httpRequest({
                          key: API_END_POINTS.deletePyqProgress.KEY,
                          params: { year, topic },
                          data: { year, topic },
                        })
                      );
                      testStartTimeRef.current = Date.now();
                    }}
                  >
                    <Text style={styles.primaryButtonText}>Try Again</Text>
                  </AnimatedPressable>

                  <AnimatedPressable
                    scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                    style={styles.secondaryButton}
                    onPress={() => navigation.goBack()}
                  >
                    <Text style={styles.secondaryButtonText}>Back to Index</Text>
                  </AnimatedPressable>
                </View>
              </View>
            </ScaleInView>
          </ScrollView>
        </AnimatedScreen>
      </SafeAreaView>
    );
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.navbar}>
          <AnimatedPressable
            scaleTo={0.92}
            style={styles.backButton}
            onPress={() => {
              isExitingRef.current = true;
              navigation.goBack();
            }}
          >
            <Text style={styles.backButtonText}>←</Text>
          </AnimatedPressable>
          <View style={styles.brandSection}>
            <Text style={styles.brandTitle}>{displayTitle}</Text>
          </View>
        </View>
        <View style={styles.centerFill}>
          <Text style={styles.loadingText}>
            No questions found for {displayTitle}.
          </Text>
          <AnimatedPressable
            scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
            style={[styles.secondaryButton, { marginTop: 16 }]}
            onPress={() => {
              isExitingRef.current = true;
              navigation.goBack();
            }}
          >
            <Text style={styles.secondaryButtonText}>Back to Index</Text>
          </AnimatedPressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AnimatedScreen>
        <View style={styles.navbar}>
          <AnimatedPressable
            scaleTo={0.92}
            style={styles.backButton}
            onPress={handleBackPress}
          >
            <Text style={styles.backButtonText}>←</Text>
          </AnimatedPressable>

          <View style={styles.brandSection}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>
                {isTopicMode ? '📚' : value.slice(-2)}
              </Text>
            </View>
            <Text numberOfLines={1} style={styles.brandText}>
              {displayTitle}
            </Text>
          </View>

          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>

          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {currentIndex + 1}/{effectiveTotalQuestions}
            </Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.paletteCard}>
            <View style={styles.paletteHeader}>
              <Text style={styles.paletteTitle}>
                🎯 Question Palette
                {isFetchingChunk ? ' (Syncing...)' : ''}
              </Text>
              <View style={styles.legend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, styles.activeDot]} />
                  <Text style={styles.legendText}>Active</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, styles.correctDot]} />
                  <Text style={styles.legendText}>Right</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, styles.wrongDot]} />
                  <Text style={styles.legendText}>Wrong</Text>
                </View>
              </View>
            </View>

            <FlatList
              ref={paletteScrollRef}
              horizontal
              data={questions}
              keyExtractor={(question, index) => String(question?.id ?? index)}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.paletteScroll}
              initialNumToRender={16}
              maxToRenderPerBatch={16}
              windowSize={5}
              removeClippedSubviews={Platform.OS === 'android'}
              getItemLayout={(_, index) => ({
                length: 48,
                offset: 48 * index,
                index,
              })}
              onScrollToIndexFailed={({ index }) => {
                paletteScrollRef.current?.scrollToOffset({
                  offset: Math.max(0, index * 48 - 100),
                  animated: true,
                });
              }}
              renderItem={({ item: question, index }) => {
                let dotStyle = [styles.paletteDot];
                let numberStyle = [styles.paletteNumber];
                const isActiveOrAnswered =
                  index === currentIndex || !!answers[index];

                if (index === currentIndex) {
                  dotStyle.push(styles.currentDot);
                }

                if (answers[index]) {
                  if (answers[index] === question.correctAnswer) {
                    dotStyle.push(styles.correctPaletteDot);
                  } else {
                    dotStyle.push(styles.wrongPaletteDot);
                  }
                }

                if (isActiveOrAnswered) {
                  numberStyle.push(styles.paletteNumberActive);
                }

                return (
                  <AnimatedPressable
                    scaleTo={0.93}
                    style={dotStyle}
                    onPress={() => goToQuestion(index)}
                  >
                    <Text style={numberStyle}>{index + 1}</Text>
                  </AnimatedPressable>
                );
              }}
            />
          </View>

          <Animated.View
            style={[
              styles.questionCard,
              {
                opacity: questionAnim,
                transform: [
                  {
                    translateY: reduceMotion
                      ? 0
                      : questionAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [10, 0],
                        }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.questionHeader}>
              <Text style={styles.questionNumber}>#{currentIndex + 1}</Text>

              <View style={styles.questionHeaderActions}>
                <AnimatedPressable
                  scaleTo={0.92}
                  disabled={isCurrentReported}
                  onPress={() => {
                    if (!isCurrentReported && currentQuestionId) {
                      setReportModalQuestion({
                        id: currentQuestionId,
                        question: currentQuestion?.question || '',
                      });
                    }
                  }}
                  style={[
                    styles.reportButton,
                    isCurrentReported && styles.reportButtonReported,
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <MaterialIcons
                    name={isCurrentReported ? 'flag' : 'outlined-flag'}
                    size={16}
                    color={
                      isCurrentReported
                        ? '#d97706'
                        : isDark
                        ? '#94a3b8'
                        : '#64748b'
                    }
                  />
                  <Text
                    style={[
                      styles.reportButtonText,
                      isCurrentReported && styles.reportButtonTextReported,
                    ]}
                  >
                    {isCurrentReported ? 'Reported' : 'Report'}
                  </Text>
                </AnimatedPressable>

                <AnimatedPressable
                  scaleTo={0.92}
                  onPress={() =>
                    handleToggleSave(currentQuestion?.id || currentQuestion?._id)
                  }
                  disabled={isCurrentSaving}
                  style={[
                    styles.saveButton,
                    isCurrentSaved && styles.saveButtonActive,
                  ]}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  {isCurrentSaving ? (
                    <ActivityIndicator
                      size="small"
                      color={isCurrentSaved ? '#6366f1' : (isDark ? '#94a3b8' : '#64748b')}
                    />
                  ) : (
                    <>
                      <MaterialIcons
                        name={isCurrentSaved ? 'bookmark' : 'bookmark-border'}
                        size={18}
                        color={isCurrentSaved ? '#6366f1' : (isDark ? '#94a3b8' : '#64748b')}
                      />
                      <Text
                        style={[
                          styles.saveButtonText,
                          isCurrentSaved && styles.saveButtonTextActive,
                        ]}
                      >
                        {isCurrentSaved ? 'Saved' : 'Save'}
                      </Text>
                    </>
                  )}
                </AnimatedPressable>
              </View>
            </View>

            <Text style={styles.questionText}>{currentQuestion?.question}</Text>

            {Boolean(currentQuestion?.questionImage) && (
              <AutoImage uri={currentQuestion.questionImage} />
            )}

            <View style={styles.optionsContainer}>
              {currentQuestion?.options?.map((option, index) => {
                const isCorrect = option === currentQuestion.correctAnswer;
                const isUserChoice = userSelection === option;

                let optionStyle = [styles.optionButton];
                if (userSelection) {
                  if (isCorrect) optionStyle.push(styles.optionCorrect);
                  else if (isUserChoice) optionStyle.push(styles.optionWrong);
                  else optionStyle.push(styles.optionDisabled);
                }

                return (
                  <AnimatedPressable
                    key={index}
                    scaleTo={0.985}
                    disabled={!!userSelection}
                    style={optionStyle}
                    onPress={() => handleSelection(option)}
                  >
                    <View style={styles.optionBullet}>
                      <Text style={styles.optionBulletText}>
                        {String.fromCharCode(65 + index)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.optionText,
                        userSelection && isCorrect && styles.whiteText,
                        userSelection &&
                          isUserChoice &&
                          !isCorrect &&
                          styles.whiteText,
                      ]}
                    >
                      {option}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>
          </Animated.View>

          {userSelection && (
            <SlideInView from="bottom" distance={10} duration={240}>
              <View style={styles.explanationCard}>
                <Text style={styles.explanationTitle}>
                  💡 Detailed Solution Matrix
                </Text>
                <Text style={styles.explanationText}>
                  {currentQuestion?.explanation}
                </Text>
                {Boolean(currentQuestion?.explanationImage) && (
                  <AutoImage uri={currentQuestion.explanationImage} />
                )}
              </View>
            </SlideInView>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <AnimatedPressable
            scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
            disabled={currentIndex === 0}
            style={[styles.footerButton, currentIndex === 0 && styles.disabledButton]}
            onPress={handlePrevious}
          >
            <Text style={styles.footerButtonText}>← Prev</Text>
          </AnimatedPressable>

          {!hasMoreChunks && currentIndex === questions.length - 1 ? (
            <AnimatedPressable
              scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
              style={[styles.submitButton, isSubmitting && styles.disabledButton]}
              onPress={handleSubmitTest}
              disabled={isSubmitting}
            >
              <Text style={styles.submitText}>
                {isSubmitting ? 'Submitting...' : 'Submit Evaluation'}
              </Text>
            </AnimatedPressable>
          ) : (
            <AnimatedPressable
              scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
              style={[
                styles.footerButton,
                isFetchingChunk && currentIndex >= questions.length - 1 && styles.disabledButton,
              ]}
              onPress={handleNext}
              disabled={isFetchingChunk && currentIndex >= questions.length - 1}
            >
              <Text style={styles.footerButtonText}>
                {isFetchingChunk && currentIndex >= questions.length - 1
                  ? 'Loading Next...'
                  : 'Next →'}
              </Text>
            </AnimatedPressable>
          )}
        </View>

        {/* LEAVE TEST CONFIRMATION MODAL */}
        <PYQLeaveModal
          visible={showLeaveModal}
          attemptedCount={Object.keys(answers).length}
          totalQuestions={effectiveTotalQuestions}
          currentIndex={currentIndex}
          onResume={handleResume}
          onSaveAndLeave={handleSaveAndLeave}
          onDiscardAndLeave={handleDiscardAndLeave}
          isSaving={isSavingLeave}
          isDiscarding={isDiscardingLeave}
        />

        {/* REPORT QUESTION BOTTOM SHEET */}
        <ReportQuestionSheet
          visible={Boolean(reportModalQuestion)}
          onClose={() => setReportModalQuestion(null)}
          questionId={reportModalQuestion?.id}
          questionText={reportModalQuestion?.question}
          context={reportContext}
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

const createStyles = (isDark) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
  },

  centerFill: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  loadingText: {
    marginTop: 10,
    color: isDark ? '#94a3b8' : '#64748b',
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },

  navbar: {
    minHeight: 64,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: isDark ? '#334155' : '#e2e8f0',
  },

  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: isDark ? '#334155' : '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  backButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: isDark ? '#f8fafc' : '#0f172a',
  },

  brandSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  logo: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },

  logoText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },

  brandText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: isDark ? '#f8fafc' : '#0f172a',
  },

  progressContainer: {
    flex: 1,
    marginHorizontal: 12,
  },

  progressTrack: {
    height: 6,
    backgroundColor: isDark ? '#334155' : '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#6366f1',
  },

  counterBadge: {
    backgroundColor: isDark ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },

  counterText: {
    color: '#6366f1',
    fontSize: 11,
    fontWeight: '700',
  },

  content: {
    padding: 14,
    paddingBottom: 110,
  },

  paletteCard: {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },

  paletteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  paletteTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: isDark ? '#94a3b8' : '#64748b',
  },

  legend: {
    flexDirection: 'row',
    gap: 8,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 8,
    marginRight: 4,
  },

  activeDot: {
    backgroundColor: '#6366f1',
  },

  correctDot: {
    backgroundColor: '#10b981',
  },

  wrongDot: {
    backgroundColor: '#ef4444',
  },

  legendText: {
    fontSize: 9,
    color: isDark ? '#94a3b8' : '#64748b',
  },

  paletteScroll: {
    gap: 10,
  },

  paletteDot: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  currentDot: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
    borderWidth: 2,
  },

  correctPaletteDot: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },

  wrongPaletteDot: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },

  paletteNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: isDark ? '#94a3b8' : '#64748b',
  },

  paletteNumberActive: {
    color: '#ffffff',
  },

  questionCard: {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  },

  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  questionHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
    gap: 4,
  },

  reportButtonReported: {
    borderColor: isDark ? 'rgba(245, 158, 11, 0.4)' : '#fcd34d',
    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb',
    opacity: 0.85,
  },

  reportButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: isDark ? '#94a3b8' : '#64748b',
  },

  reportButtonTextReported: {
    color: '#d97706',
  },

  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
    gap: 4,
  },

  saveButtonActive: {
    borderColor: '#6366f1',
    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff',
  },

  saveButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: isDark ? '#94a3b8' : '#64748b',
  },

  saveButtonTextActive: {
    color: '#6366f1',
  },

  questionNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366f1',
  },

  questionText: {
    width: '100%',
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 25,
    color: isDark ? '#f8fafc' : '#0f172a',
    marginBottom: 22,
  },

  optionsContainer: {
    gap: 10,
  },

  optionButton: {
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
  },

  optionBullet: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: isDark ? '#334155' : '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  optionBulletText: {
    fontSize: 12,
    fontWeight: '700',
    color: isDark ? '#94a3b8' : '#64748b',
  },

  optionText: {
    flex: 1,
    fontSize: 14,
    color: isDark ? '#f8fafc' : '#0f172a',
    lineHeight: 20,
  },

  optionCorrect: {
    backgroundColor: '#10b981',
    borderColor: '#34d399',
  },

  optionWrong: {
    backgroundColor: '#ef4444',
    borderColor: '#f87171',
  },

  optionDisabled: {
    opacity: 0.45,
  },

  whiteText: {
    color: '#ffffff',
  },

  explanationCard: {
    backgroundColor: isDark ? 'rgba(168,85,247,0.1)' : 'rgba(168,85,247,0.06)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(168,85,247,0.3)',
    borderRadius: 14,
    padding: 18,
    marginBottom: 20,
  },

  explanationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#a855f7',
    marginBottom: 8,
  },

  explanationText: {
    fontSize: 14,
    lineHeight: 22,
    color: isDark ? '#cbd5e1' : '#64748b',
  },

  footer: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 12,
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    elevation: 5,
  },

  footerButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
  },

  footerButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: isDark ? '#94a3b8' : '#64748b',
  },

  disabledButton: {
    opacity: 0.5,
  },

  submitButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 25,
  },

  submitText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  resultScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },

  resultCard: {
    backgroundColor: isDark ? '#1e293b' : '#ffffff',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    padding: 24,
  },

  resultTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: isDark ? '#f8fafc' : '#0f172a',
    textAlign: 'center',
  },

  resultSubtitle: {
    fontSize: 13,
    color: isDark ? '#94a3b8' : '#64748b',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 24,
  },

  scoreBox: {
    backgroundColor: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.2)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },

  scoreLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366f1',
    letterSpacing: 1,
  },

  score: {
    fontSize: 38,
    fontWeight: '900',
    color: isDark ? '#f8fafc' : '#0f172a',
    marginTop: 5,
  },

  maxScore: {
    fontSize: 18,
    color: isDark ? '#94a3b8' : '#64748b',
    fontWeight: '600',
  },

  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },

  metricCard: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },

  correctCard: {
    backgroundColor: 'rgba(16,185,129,0.06)',
    borderColor: 'rgba(16,185,129,0.15)',
  },

  wrongCard: {
    backgroundColor: 'rgba(239,68,68,0.06)',
    borderColor: 'rgba(239,68,68,0.15)',
  },

  attemptedCard: {
    backgroundColor: 'rgba(59,130,246,0.06)',
    borderColor: 'rgba(59,130,246,0.15)',
  },

  metricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: isDark ? '#94a3b8' : '#64748b',
    marginBottom: 4,
  },

  correctText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#10b981',
  },

  wrongText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ef4444',
  },

  attemptedText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3b82f6',
  },

  resultActions: {
    gap: 10,
  },

  primaryButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },

  primaryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },

  secondaryButton: {
    backgroundColor: isDark ? '#0f172a' : '#f8fafc',
    borderWidth: 1,
    borderColor: isDark ? '#334155' : '#e2e8f0',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },

  secondaryButtonText: {
    color: isDark ? '#f8fafc' : '#0f172a',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default PYQTestScreen;