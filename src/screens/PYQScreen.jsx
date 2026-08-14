import React, { useMemo, useState } from 'react';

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

const DUMMY_YEARS = ['2024', '2023', '2022', '2021', '2020'];

const DUMMY_TOPICS = [
  'Anatomy',
  'Physiology',
  'Biochemistry',
  'Pathology',
  'Pharmacology',
];

const DUMMY_QUESTIONS = [
  {
    id: '1',
    question: 'Which bone is the longest bone in the human body?',
    options: ['Femur', 'Tibia', 'Humerus', 'Radius'],
    correctAnswer: 'Femur',
    explanation:
      'The femur is the longest and strongest bone in the human body.',
    year: '2024',
    topic: 'Anatomy',
  },

  {
    id: '2',
    question: 'What is the normal resting heart rate in an adult?',
    options: [
      '20–40 beats/min',
      '60–100 beats/min',
      '120–150 beats/min',
      '150–180 beats/min',
    ],
    correctAnswer: '60–100 beats/min',
    explanation:
      'The normal resting heart rate for most adults is approximately 60–100 beats per minute.',
    year: '2024',
    topic: 'Physiology',
  },

  {
    id: '3',
    question: 'Which molecule is known as the energy currency of the cell?',
    options: ['DNA', 'RNA', 'ATP', 'Glucose'],
    correctAnswer: 'ATP',
    explanation:
      'ATP, or adenosine triphosphate, is the primary energy currency of cells.',
    year: '2024',
    topic: 'Biochemistry',
  },

  {
    id: '4',
    question: 'Which cell is primarily responsible for antibody production?',
    options: ['T lymphocyte', 'B lymphocyte', 'Neutrophil', 'Macrophage'],
    correctAnswer: 'B lymphocyte',
    explanation:
      'B lymphocytes differentiate into plasma cells which produce antibodies.',
    year: '2024',
    topic: 'Pathology',
  },

  {
    id: '5',
    question: 'Which drug class is commonly used to reduce fever?',
    options: ['Antipyretics', 'Antibiotics', 'Anticoagulants', 'Antacids'],
    correctAnswer: 'Antipyretics',
    explanation:
      'Antipyretic medicines are used to reduce elevated body temperature or fever.',
    year: '2024',
    topic: 'Pharmacology',
  },

  {
    id: '6',
    question: 'How many chambers are present in the human heart?',
    options: ['2', '3', '4', '5'],
    correctAnswer: '4',
    explanation:
      'The human heart has four chambers: two atria and two ventricles.',
    year: '2024',
    topic: 'Anatomy',
  },

  {
    id: '7',
    question: 'Which organ primarily filters blood and produces urine?',
    options: ['Liver', 'Heart', 'Kidney', 'Lung'],
    correctAnswer: 'Kidney',
    explanation:
      'The kidneys filter blood and remove waste products through urine formation.',
    year: '2024',
    topic: 'Physiology',
  },

  {
    id: '8',
    question: 'Which vitamin is also known as ascorbic acid?',
    options: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'],
    correctAnswer: 'Vitamin C',
    explanation: 'Vitamin C is chemically known as ascorbic acid.',
    year: '2024',
    topic: 'Biochemistry',
  },

  {
    id: '9',
    question: 'Which blood cells are mainly involved in immunity?',
    options: ['RBCs', 'WBCs', 'Platelets', 'Reticulocytes'],
    correctAnswer: 'WBCs',
    explanation:
      'White blood cells play a major role in protecting the body against infections.',
    year: '2024',
    topic: 'Pathology',
  },

  {
    id: '10',
    question: 'Which route of administration is directly into a vein?',
    options: ['Oral', 'Intramuscular', 'Intravenous', 'Subcutaneous'],
    correctAnswer: 'Intravenous',
    explanation:
      'Intravenous administration delivers medication directly into a vein.',
    year: '2024',
    topic: 'Pharmacology',
  },
];

const PYQScreen = () => {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const styles = createStyles(isDark);

  const [screen, setScreen] = useState('index');

  const [selectedType, setSelectedType] = useState('year');

  const [selectedValue, setSelectedValue] = useState('');

  const [questions] = useState(DUMMY_QUESTIONS);

  const [years] = useState(DUMMY_YEARS);

  const [topics] = useState(DUMMY_TOPICS);

  const [filterMode, setFilterMode] = useState('year');

  const [searchQuery, setSearchQuery] = useState('');

  const [currentIndex, setCurrentIndex] = useState(0);

  const [answers, setAnswers] = useState({});

  const [showResult, setShowResult] = useState(false);

  const quizQuestions = useMemo(() => {
    if (!selectedValue) {
      return DUMMY_QUESTIONS;
    }

    return DUMMY_QUESTIONS.map((question, index) => ({
      ...question,

      id: `${selectedValue}-${index + 1}`,

      year: selectedType === 'year' ? selectedValue : question.year,

      topic: selectedType === 'topic' ? selectedValue : question.topic,
    }));
  }, [selectedValue, selectedType]);

  const filteredItems = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    const source = filterMode === 'year' ? years : topics;

    if (!search) {
      return source;
    }

    return source.filter(item => item.toLowerCase().includes(search));
  }, [filterMode, years, topics, searchQuery]);

  const getQuestionCountByYear = year => {
    return questions.filter(question => question.year === year).length;
  };

  const getQuestionCountByTopic = topic => {
    return questions.filter(question => question.topic === topic).length;
  };

  const handleFilterMode = mode => {
    setFilterMode(mode);

    setSearchQuery('');
  };

  const handleCardPress = item => {
    setSelectedType(filterMode);

    setSelectedValue(item);

    setCurrentIndex(0);

    setAnswers({});

    setShowResult(false);

    setScreen('quiz');
  };

  const handleBackToIndex = () => {
    setScreen('index');

    setCurrentIndex(0);

    setAnswers({});

    setShowResult(false);
  };

  const currentQuestion = quizQuestions[currentIndex];

  const userSelection = answers[currentIndex];

  const handleSelection = selectedOption => {
    if (userSelection) {
      return;
    }

    setAnswers(previous => ({
      ...previous,

      [currentIndex]: selectedOption,
    }));
  };

  const handleNext = () => {
    if (currentIndex < quizQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handlePaletteClick = index => {
    setCurrentIndex(index);
  };

  const calculateScore = () => {
    let right = 0;

    let wrong = 0;

    quizQuestions.forEach((question, index) => {
      if (answers[index]) {
        if (answers[index] === question.correctAnswer) {
          right++;
        } else {
          wrong++;
        }
      }
    });

    const attempted = Object.keys(answers).length;

    const total = quizQuestions.length;

    const score = right * 2;

    const maxScore = total * 2;

    return {
      right,
      wrong,
      attempted,
      total,
      score,
      maxScore,
    };
  };

  const handleSubmit = () => {
    setShowResult(true);
  };

  if (screen === 'quiz') {
    const progress =
      quizQuestions.length > 0
        ? ((currentIndex + 1) / quizQuestions.length) * 100
        : 0;

    if (showResult) {
      const result = calculateScore();

      return (
        <SafeAreaView style={styles.container}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.resultScroll}
          >
            <View style={styles.resultCard}>
              <Text style={styles.resultTitle}>Analysis Matrix 🏆</Text>

              <Text style={styles.resultSubtitle}>
                NEET Evaluation Dashboard — {selectedValue}
              </Text>

              <View style={styles.scoreBox}>
                <Text style={styles.scoreLabel}>NET OBTAINED SCORE</Text>

                <Text style={styles.scoreValue}>
                  {result.score}

                  <Text style={styles.maxScore}> / {result.maxScore}</Text>
                </Text>
              </View>

              <View style={styles.metricsRow}>
                <View style={[styles.metricCard, styles.correctMetric]}>
                  <Text style={styles.metricLabel}>CORRECT</Text>

                  <Text style={styles.correctValue}>+{result.right}</Text>
                </View>

                <View style={[styles.metricCard, styles.wrongMetric]}>
                  <Text style={styles.metricLabel}>INCORRECT</Text>

                  <Text style={styles.wrongValue}>-{result.wrong}</Text>
                </View>

                <View style={[styles.metricCard, styles.attemptedMetric]}>
                  <Text style={styles.metricLabel}>ATTEMPTED</Text>

                  <Text style={styles.attemptedValue}>
                    {result.attempted} / {result.total}
                  </Text>
                </View>
              </View>

              <View style={styles.resultActions}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.primaryButton}
                  onPress={() => {
                    setShowResult(false);

                    setCurrentIndex(0);

                    setAnswers({});
                  }}
                >
                  <Text style={styles.primaryButtonText}>Try Again</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.secondaryButton}
                  onPress={handleBackToIndex}
                >
                  <Text style={styles.secondaryButtonText}>Back to Index</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.testNavbar}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.mainBackButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons
              name="arrow-back"
              size={20}
              color={isDark ? '#f8fafc' : '#0f172a'}
            />
          </TouchableOpacity>

          <View style={styles.testLogo}>
            {selectedType === 'topic' ? (
              <MaterialIcons name="menu-book" size={19} color="#ffffff" />
            ) : (
              <MaterialIcons name="school" size={19} color="#ffffff" />
            )}
          </View>

          <View style={styles.testTitleContainer}>
            <Text numberOfLines={1} style={styles.testTitle}>
              {selectedType === 'topic'
                ? selectedValue
                : `NEET ${selectedValue}`}
            </Text>
          </View>

          <View style={styles.testProgressContainer}>
            <View style={styles.testProgressTrack}>
              <View
                style={[
                  styles.testProgressFill,
                  {
                    width: `${progress}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {currentIndex + 1}/{quizQuestions.length}
            </Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.quizContent}
        >
          <View style={styles.paletteCard}>
            <View style={styles.paletteHeader}>
              <View style={styles.titleWithIconSmall}>
                <MaterialIcons name="grid-view" size={17} color="#6366f1" />

                <Text style={styles.paletteTitle}>Question Palette</Text>
              </View>

              <View style={styles.legend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, styles.activeLegend]} />

                  <Text style={styles.legendText}>Active</Text>
                </View>

                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, styles.correctLegend]} />

                  <Text style={styles.legendText}>Right</Text>
                </View>

                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, styles.wrongLegend]} />

                  <Text style={styles.legendText}>Wrong</Text>
                </View>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.paletteScroll}
            >
              {quizQuestions.map((question, index) => {
                let dotStyle = [styles.paletteDot];

                if (index === currentIndex) {
                  dotStyle.push(styles.currentPaletteDot);
                }

                if (answers[index]) {
                  if (answers[index] === question.correctAnswer) {
                    dotStyle.push(styles.correctPaletteDot);
                  } else {
                    dotStyle.push(styles.wrongPaletteDot);
                  }
                }

                return (
                  <TouchableOpacity
                    key={question.id}
                    activeOpacity={0.8}
                    style={dotStyle}
                    onPress={() => handlePaletteClick(index)}
                  >
                    <Text
                      style={[
                        styles.paletteNumber,

                        index === currentIndex && styles.activePaletteNumber,

                        answers[index] && styles.whitePaletteNumber,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.questionCard}>
            <View style={styles.questionHeader}>
              <Text style={styles.questionNumber}>#{currentIndex + 1}</Text>

              <Text style={styles.questionText}>
                {currentQuestion?.question}
              </Text>
            </View>

            <View style={styles.optionsContainer}>
              {currentQuestion?.options.map((option, index) => {
                const isCorrect = option === currentQuestion.correctAnswer;

                const isUserChoice = userSelection === option;

                let optionStyle = [styles.optionButton];

                if (userSelection) {
                  if (isCorrect) {
                    optionStyle.push(styles.correctOption);
                  } else if (isUserChoice) {
                    optionStyle.push(styles.wrongOption);
                  } else {
                    optionStyle.push(styles.disabledOption);
                  }
                }

                return (
                  <TouchableOpacity
                    key={index}
                    activeOpacity={0.8}
                    disabled={!!userSelection}
                    style={optionStyle}
                    onPress={() => handleSelection(option)}
                  >
                    <View
                      style={[
                        styles.optionBullet,

                        userSelection && isCorrect && styles.correctBullet,

                        userSelection &&
                          isUserChoice &&
                          !isCorrect &&
                          styles.wrongBullet,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionBulletText,

                          userSelection &&
                            (isCorrect || isUserChoice) &&
                            styles.whiteText,
                        ]}
                      >
                        {String.fromCharCode(65 + index)}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.optionText,

                        userSelection &&
                          (isCorrect || isUserChoice) &&
                          styles.whiteText,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {userSelection && (
            <View style={styles.explanationCard}>
              <Text style={styles.explanationTitle}>
                💡 Detailed Solution Matrix
              </Text>

              <Text style={styles.explanationText}>
                {currentQuestion?.explanation}
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={currentIndex === 0}
            style={[
              styles.footerButton,

              currentIndex === 0 && styles.disabledFooterButton,
            ]}
            onPress={handlePrevious}
          >
            <MaterialIcons name="arrow-back" size={18} color="#64748b" />

            <Text style={styles.footerButtonText}>Prev</Text>
          </TouchableOpacity>

          {currentIndex === quizQuestions.length - 1 ? (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.submitButton}
              onPress={handleSubmit}
            >
              <Text style={styles.submitButtonText}>Submit Evaluation</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.footerButton}
              onPress={handleNext}
            >
              <MaterialIcons name="arrow-forward" size={18} color="#64748b" />
              <Text style={styles.footerButtonText}>Next</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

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
            <Text
              style={[styles.badgeText, !isYearMode && styles.topicBadgeText]}
            >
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

          <Text style={styles.questionCountText}>10 Questions Available</Text>
        </View>

        <View style={styles.cardAction}>
          <Text style={styles.cardActionText}>Start Mock Test</Text>

          <MaterialIcons name="arrow-forward" size={17} color="#059669" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          {/* BACK BUTTON */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.mainBackButton,
              {
                backgroundColor: isDark ? '#334155' : '#f1f5f9',
              },
            ]}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons
              name="arrow-back"
              size={20}
              color={isDark ? '#f8fafc' : '#0f172a'}
            />
          </TouchableOpacity>

          {/* TITLE */}
          <View style={styles.mainTitleRow}>
            <MaterialIcons
              name="menu-book"
              size={25}
              color={isDark ? '#f8fafc' : '#0f172a'}
            />

            <Text style={styles.title}>Previous Year Questions</Text>
          </View>

          {/* RIGHT SPACER */}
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
            style={[
              styles.modeButton,

              filterMode === 'year' && styles.activeModeButton,
            ]}
            onPress={() => handleFilterMode('year')}
          >
            <MaterialIcons
              name="calendar-today"
              size={17}
              color={filterMode === 'year' ? '#ffffff' : '#64748b'}
            />

            <Text
              style={[
                styles.modeText,

                filterMode === 'year' && styles.activeModeText,
              ]}
            >
              Year-Wise
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.modeButton,

              filterMode === 'topic' && styles.activeModeButton,
            ]}
            onPress={() => handleFilterMode('topic')}
          >
            <MaterialIcons
              name="label"
              size={17}
              color={filterMode === 'topic' ? '#ffffff' : '#64748b'}
            />

            <Text
              style={[
                styles.modeText,

                filterMode === 'topic' && styles.activeModeText,
              ]}
            >
              Topic-Wise
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color="#64748b" />

          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              filterMode === 'year'
                ? 'Search exam year...'
                : 'Search syllabus topic...'
            }
            placeholderTextColor={'#94a3b8'}
            style={styles.searchInput}
          />

          {searchQuery.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <MaterialIcons name="close" size={18} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {filteredItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <MaterialIcons name="find-in-page" size={42} color="#94a3b8" />
          </View>

          <Text style={styles.emptyTitle}>No Match Found</Text>

          <Text style={styles.emptyText}>
            No records found for your selected{' '}
            {filterMode === 'year' ? 'year' : 'topic'} parameters.
          </Text>

          {searchQuery.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.resetButton}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.resetButtonText}>Clear Filter</Text>
            </TouchableOpacity>
          )}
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

    modeIcon: {
      fontSize: 14,
      marginRight: 6,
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

    searchIcon: {
      fontSize: 15,
      marginRight: 8,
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

    clearText: {
      fontSize: 14,
      color: isDark ? '#94a3b8' : '#64748b',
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

      shadowOffset: {
        width: 0,
        height: 3,
      },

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
      width: 17,
      height: 17,
      borderRadius: 9,
      backgroundColor: isDark ? '#334155' : '#e2e8f0',
      textAlign: 'center',
      lineHeight: 17,
      fontSize: 10,
      fontWeight: '800',
      color: isDark ? '#94a3b8' : '#64748b',
      marginRight: 5,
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

    arrow: {
      fontSize: 17,
      color: '#059669',
      marginLeft: 4,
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

    resetButton: {
      marginTop: 16,
      backgroundColor: '#6366f1',
      paddingVertical: 9,
      paddingHorizontal: 16,
      borderRadius: 8,
    },

    resetButtonText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#ffffff',
    },

    testNavbar: {
      minHeight: 64,
      paddingHorizontal: 10,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#334155' : '#e2e8f0',
    },

    backButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? '#334155' : '#f1f5f9',
      marginRight: 7,
    },

    backButtonText: {
      fontSize: 20,
      color: isDark ? '#f8fafc' : '#0f172a',
      fontWeight: '600',
    },

    testLogo: {
      width: 34,
      height: 34,
      borderRadius: 9,
      backgroundColor: '#6366f1',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 7,
    },

    testLogoText: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '800',
    },

    testTitleContainer: {
      flex: 1,
      minWidth: 70,
    },

    testTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: isDark ? '#f8fafc' : '#0f172a',
    },

    testProgressContainer: {
      flex: 1,
      marginHorizontal: 10,
    },

    testProgressTrack: {
      height: 6,
      backgroundColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 10,
      overflow: 'hidden',
    },

    testProgressFill: {
      height: '100%',
      backgroundColor: '#6366f1',
    },

    counterBadge: {
      backgroundColor: 'rgba(99,102,241,0.1)',
      borderWidth: 1,
      borderColor: 'rgba(99,102,241,0.2)',
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
    },

    counterText: {
      color: '#6366f1',
      fontSize: 10,
      fontWeight: '700',
    },

    quizContent: {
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
      gap: 7,
    },

    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    legendDot: {
      width: 7,
      height: 7,
      borderRadius: 7,
      marginRight: 3,
    },

    activeLegend: {
      backgroundColor: '#6366f1',
    },

    correctLegend: {
      backgroundColor: '#10b981',
    },

    wrongLegend: {
      backgroundColor: '#ef4444',
    },

    legendText: {
      fontSize: 8,
      color: isDark ? '#94a3b8' : '#64748b',
    },

    paletteScroll: {
      gap: 10,
    },

    paletteDot: {
      width: 38,
      height: 38,
      minWidth: 38,
      borderRadius: 8,
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      alignItems: 'center',
      justifyContent: 'center',
    },

    currentPaletteDot: {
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

    titleWithIcon: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },

    titleWithIconSmall: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },

    mainTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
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

    arrow: {
      marginLeft: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },

    activePaletteNumber: {
      color: '#ffffff',
    },

    whitePaletteNumber: {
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
      alignItems: 'flex-start',
      marginBottom: 22,
    },

    questionNumber: {
      fontSize: 11,
      fontWeight: '700',
      color: '#6366f1',
      marginRight: 10,
      marginTop: 3,
    },

    questionText: {
      flex: 1,
      fontSize: 17,
      fontWeight: '600',
      lineHeight: 25,
      color: isDark ? '#f8fafc' : '#0f172a',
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
      lineHeight: 20,
      color: isDark ? '#f8fafc' : '#0f172a',
    },

    correctOption: {
      backgroundColor: '#10b981',
      borderColor: '#34d399',
    },

    wrongOption: {
      backgroundColor: '#ef4444',
      borderColor: '#f87171',
    },

    disabledOption: {
      opacity: 0.45,
    },

    correctBullet: {
      backgroundColor: 'rgba(0,0,0,0.2)',
    },

    wrongBullet: {
      backgroundColor: 'rgba(0,0,0,0.2)',
    },

    whiteText: {
      color: '#ffffff',
    },

    explanationCard: {
      backgroundColor: isDark
        ? 'rgba(168,85,247,0.12)'
        : 'rgba(168,85,247,0.06)',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: isDark ? 'rgba(168,85,247,0.45)' : 'rgba(168,85,247,0.3)',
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
      color: isDark ? '#94a3b8' : '#64748b',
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

    disabledFooterButton: {
      opacity: 0.25,
    },

    submitButton: {
      backgroundColor: '#6366f1',
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 25,
    },

    submitButtonText: {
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
      backgroundColor: isDark
        ? 'rgba(99,102,241,0.12)'
        : 'rgba(99,102,241,0.05)',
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

    scoreValue: {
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

    correctMetric: {
      backgroundColor: isDark
        ? 'rgba(16,185,129,0.12)'
        : 'rgba(16,185,129,0.06)',
      borderColor: 'rgba(16,185,129,0.15)',
    },

    wrongMetric: {
      backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.06)',
      borderColor: 'rgba(239,68,68,0.15)',
    },

    attemptedMetric: {
      backgroundColor: isDark
        ? 'rgba(59,130,246,0.12)'
        : 'rgba(59,130,246,0.06)',
      borderColor: 'rgba(59,130,246,0.15)',
    },

    metricLabel: {
      fontSize: 9,
      fontWeight: '700',
      color: isDark ? '#94a3b8' : '#64748b',
      marginBottom: 4,
    },

    correctValue: {
      fontSize: 17,
      fontWeight: '700',
      color: '#10b981',
    },

    wrongValue: {
      fontSize: 17,
      fontWeight: '700',
      color: '#ef4444',
    },

    attemptedValue: {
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
    },

    headerSpacer: {
      width: 38,
    },

    mainTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
  });

export default PYQScreen;
