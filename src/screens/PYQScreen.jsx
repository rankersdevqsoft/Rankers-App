import React, { useMemo, useState, useEffect } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,

} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import { useToast } from '../components/GlobalToast';
import { decryptPYQPayload } from '../utils/DecryptPYQ';
import NEETLoader from '../components/NEETLoader';


const PYQScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);
  const dispatch = useDispatch();

  // --- API & Data States ---
  // (Used here only to compute the index cards — year list,
  // topic list, and per-card question counts. The actual quiz
  // questions are now fetched independently by PYQTestScreen.)
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [years, setYears] = useState([]);
  const [topics, setTopics] = useState([]);

  // --- UI States ---
  const [filterMode, setFilterMode] = useState('year');
  const [searchQuery, setSearchQuery] = useState('');
  const toast = useToast();

  // --- API Call Implementation ---
  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = () => {
    setLoading(true);
    dispatch(
      httpRequest({
        key: API_END_POINTS.getUserAllPYQ.KEY,
        onSuccess: async (res) => {
          let data = [];

          if (res?.data?.payload && res?.data?.iv && res?.data?.tag) {
            try {
              data = await decryptPYQPayload(res.data);
            } catch (err) {
              console.log('❌ PYQ DECRYPT ERROR (full):', err);
              console.log('❌ PYQ DECRYPT ERROR MESSAGE:', err?.message);

              toast.error("Unable to decrypt questions. Please try again.");
              setLoading(false);
              return;
            }
          } else if (Array.isArray(res?.data)) {
            data = res.data;
          }

          setQuestions(data);

          const uniqueYears = [
            ...new Set(data.map((q) => q.year?.toString()).filter(Boolean)),
          ].sort((a, b) => b - a);
          setYears(uniqueYears);

          const uniqueTopics = [
            ...new Set(
              data.map((q) => q.topic?.toString().trim()).filter(Boolean)
            ),
          ].sort((a, b) => a.localeCompare(b));
          setTopics(uniqueTopics);

          setLoading(false);
        },
        onError: (err) => {
          toast.error("Failed to load questions. Please try again later.");
          setLoading(false);
        },
      })
    );
  };

  const filteredItems = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();
    const source = filterMode === 'year' ? years : topics;

    if (!search) {
      return source;
    }
    return source.filter(item => item.toLowerCase().includes(search));
  }, [filterMode, years, topics, searchQuery]);

  // --- Helpers ---
  const getQuestionCountByYear = year => {
    return questions.filter(question => question.year?.toString() === year).length;
  };

  const getQuestionCountByTopic = topic => {
    return questions.filter(question => question.topic === topic).length;
  };

  const handleFilterMode = mode => {
    setFilterMode(mode);
    setSearchQuery('');
  };

  // ==========================================================
  // CARD PRESS — just navigate with type + value. PYQTestScreen
  // now fetches and decrypts its own questions via the
  // getUserAllPYQ API using these year/topic params (same
  // pattern as the web version), so we don't need to pass a
  // pre-filtered questions array here anymore.
  // ==========================================================

  const handleCardPress = item => {
    // NOTE: 'PYQTest' must match the screen name you registered
    // for PYQTestScreen in your navigator.
    navigation.navigate('PYQTestScreen', {
      type: filterMode,
      value: item,
    });
  };

  // ---------------- INDEX SCREEN RENDER ----------------
  const renderCard = ({ item }) => {
    const isYearMode = filterMode === 'year';
    const count = isYearMode
      ? getQuestionCountByYear(item)
      : getQuestionCountByTopic(item);

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.card}
        onPress={() => handleCardPress(item)}
      >
        <View style={styles.cardTopRow}>
          <View style={[styles.badge, !isYearMode && styles.topicBadge]}>
            <Text style={[styles.badgeText, !isYearMode && styles.topicBadgeText]}>
              {isYearMode ? 'NEET PYQ' : 'SYLLABUS TOPIC'}
            </Text>
          </View>
        </View>

        <Text
          numberOfLines={isYearMode ? 1 : 3}
          style={[styles.cardTitle, !isYearMode && styles.topicCardTitle]}
        >
          {item}
        </Text>

        <View style={styles.questionCount}>
          <View style={styles.questionIcon}>
            <MaterialIcons
              name="quiz"
              size={13}
              color={isDark ? '#94a3b8' : '#64748b'}
            />
          </View>
          <Text style={styles.questionCountText}>{count} Questions Available</Text>
        </View>

        <View style={styles.cardAction}>
          <Text style={styles.cardActionText}>Start Mock Test</Text>
          <MaterialIcons name="arrow-forward" size={17} color="#059669" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.mainBackButton,
              { backgroundColor: isDark ? '#334155' : '#f1f5f9' },
            ]}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons
              name="arrow-back"
              size={20}
              color={isDark ? '#f8fafc' : '#0f172a'}
            /> 
          </TouchableOpacity>
          <View style={styles.mainTitleRow}>
            <MaterialIcons
              name="menu-book"
              size={25}
              color={isDark ? '#f8fafc' : '#0f172a'}
            />
            <Text style={styles.title}>Previous Year Questions</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
        <Text style={styles.subtitle}>
          Choose your preferred structural method to initialize mock test
          evaluations
        </Text>
      </View>

      <View style={styles.controlsContainer}>
        <View style={styles.modeCapsule}>
          <TouchableOpacity
             activeOpacity={0.8}
             style={[styles.modeButton, filterMode === 'year' && styles.activeModeButton]}
             onPress={() => handleFilterMode('year')}
          >
             <MaterialIcons name="calendar-today" size={17} color={filterMode === 'year' ? '#ffffff' : '#64748b'} />
             <Text style={[styles.modeText, filterMode === 'year' && styles.activeModeText]}>Year-Wise</Text>
          </TouchableOpacity>

          <TouchableOpacity
             activeOpacity={0.8}
             style={[styles.modeButton, filterMode === 'topic' && styles.activeModeButton]}
             onPress={() => handleFilterMode('topic')}
          >
             <MaterialIcons name="label" size={17} color={filterMode === 'topic' ? '#ffffff' : '#64748b'} />
             <Text style={[styles.modeText, filterMode === 'topic' && styles.activeModeText]}>Topic-Wise</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color="#64748b" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={filterMode === 'year' ? 'Search exam year...' : 'Search syllabus topic...'}
            placeholderTextColor={'#94a3b8'}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity activeOpacity={0.7} style={styles.clearButton} onPress={() => setSearchQuery('')}>
              <MaterialIcons name="close" size={18} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <NEETLoader />
          <Text style={{ marginTop: 10, color: isDark ? '#94a3b8' : '#64748b' }}>
            Decrypting Questions...
          </Text>
        </View>
      ) : filteredItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="find-in-page" size={42} color="#94a3b8" />
          </View>
          <Text style={styles.emptyTitle}>No Match Found</Text>
          <Text style={styles.emptyText}>
            No records found for your selected {filterMode === 'year' ? 'year' : 'topic'} parameters.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={item => item.toString()}
          renderItem={renderCard}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridContent}
        />
      )}
    </SafeAreaView>
  );
};

export default PYQScreen;

const createStyles = isDark =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
    },

    header: {
      paddingTop: 20,
      paddingBottom: 20,
      paddingHorizontal: 14,
      alignItems: 'center',
    },

    title: {
      fontSize: 23,
      fontWeight: '800',
      color: isDark ? '#f8fafc' : '#0f172a',
      textAlign: 'center',
    },

    subtitle: {
      marginTop: 7,
      fontSize: 12,
      lineHeight: 18,
      color: isDark ? '#94a3b8' : '#64748b',
      textAlign: 'center',
      maxWidth: 340,
    },

    controlsContainer: {
      paddingHorizontal: 14,
      marginBottom: 20,
    },

    modeCapsule: {
      alignSelf: 'center',
      flexDirection: 'row',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 100,
      padding: 4,
      marginBottom: 14,
    },

    modeButton: {
      minHeight: 40,
      paddingHorizontal: 15,
      borderRadius: 100,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },

    activeModeButton: {
      backgroundColor: '#6366f1',
    },

    modeText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: isDark ? '#94a3b8' : '#64748b',
    },

    activeModeText: {
      color: '#ffffff',
    },

    searchContainer: {
      height: 48,
      width: '100%',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
    },

    searchInput: {
      flex: 1,
      height: '100%',
      paddingVertical: 0,
      fontSize: 14,
      color: isDark ? '#f8fafc' : '#0f172a',
    },

    clearButton: {
      width: 30,
      height: 30,
      justifyContent: 'center',
      alignItems: 'center',
    },

    gridContent: {
      paddingHorizontal: 14,
      paddingBottom: 30,
    },

    columnWrapper: {
      justifyContent: 'space-between',
      marginBottom: 12,
    },

    card: {
      width: '48.5%',
      minHeight: 190,
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 16,
      paddingVertical: 18,
      paddingHorizontal: 12,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
      elevation: 2,
    },

    cardTopRow: {
      marginBottom: 12,
      alignItems: 'center',
    },

    badge: {
      backgroundColor: 'rgba(56,189,248,0.12)',
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 20,
    },

    badgeText: {
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 0.5,
      color: '#38bdf8',
    },

    topicBadge: {
      backgroundColor: 'rgba(244,63,94,0.12)',
    },

    topicBadgeText: {
      color: '#f43f5e',
    },

    cardTitle: {
      fontSize: 28,
      fontWeight: '800',
      color: '#38bdf8',
      textAlign: 'center',
      marginBottom: 12,
    },

    topicCardTitle: {
      fontSize: 15,
      lineHeight: 21,
      color: isDark ? '#f8fafc' : '#0f172a',
    },

    questionCount: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
      paddingVertical: 5,
      paddingHorizontal: 8,
      borderRadius: 8,
      marginBottom: 15,
    },

    questionIcon: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: isDark ? '#334155' : '#e2e8f0',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 6,
    },

    questionCountText: {
      fontSize: 10,
      color: isDark ? '#94a3b8' : '#64748b',
      fontWeight: '500',
    },

    cardAction: {
      marginTop: 'auto',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },

    cardActionText: {
      fontSize: 11.5,
      fontWeight: '600',
      color: '#059669',
    },

    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 16,
      marginHorizontal: 14,
      marginBottom: 20,
      paddingHorizontal: 20,
    },

    emptyIcon: {
      fontSize: 44,
      marginBottom: 8,
    },

    emptyTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: isDark ? '#f8fafc' : '#0f172a',
      marginBottom: 6,
    },

    emptyText: {
      fontSize: 13,
      lineHeight: 19,
      color: isDark ? '#94a3b8' : '#64748b',
      textAlign: 'center',
      maxWidth: 300,
    },

    mainTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },

    headerTopRow: {
      width: '100%',
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },

    mainBackButton: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },

    headerSpacer: {
      width: 38,
    },
  });