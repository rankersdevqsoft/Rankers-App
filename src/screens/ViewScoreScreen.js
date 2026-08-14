import React, {useState} from 'react';

import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {SafeAreaView} from 'react-native-safe-area-context';
import {useTheme} from '../context/ThemeContext';
import {useNavigation} from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';


// =====================================================
// DUMMY TEST HISTORY
// =====================================================

const DUMMY_TEST_LIST = [
  {
    _id: 'test-2024',
    year: '2024',
    topic: null,
    createdAt: '2026-08-10T10:30:00',
    score: 16,
    totalQuestions: 20,
    percentage: 80,
    correctCount: 16,
    wrongCount: 2,
    unattemptedCount: 2,
    timeTakenSeconds: 1260,
  },

  {
    _id: 'test-2023',
    year: '2023',
    topic: null,
    createdAt: '2026-08-08T12:15:00',
    score: 14,
    totalQuestions: 20,
    percentage: 70,
    correctCount: 14,
    wrongCount: 4,
    unattemptedCount: 2,
    timeTakenSeconds: 1480,
  },

  {
    _id: 'test-anatomy',
    year: null,
    topic: 'Anatomy',
    createdAt: '2026-08-06T09:20:00',
    score: 17,
    totalQuestions: 20,
    percentage: 85,
    correctCount: 17,
    wrongCount: 2,
    unattemptedCount: 1,
    timeTakenSeconds: 1120,
  },

  {
    _id: 'test-physiology',
    year: null,
    topic: 'Physiology',
    createdAt: '2026-08-04T14:45:00',
    score: 12,
    totalQuestions: 20,
    percentage: 60,
    correctCount: 12,
    wrongCount: 5,
    unattemptedCount: 3,
    timeTakenSeconds: 1540,
  },

  {
    _id: 'test-biochemistry',
    year: null,
    topic: 'Biochemistry',
    createdAt: '2026-08-02T11:10:00',
    score: 18,
    totalQuestions: 20,
    percentage: 90,
    correctCount: 18,
    wrongCount: 1,
    unattemptedCount: 1,
    timeTakenSeconds: 980,
  },
];


// =====================================================
// DUMMY QUESTION ANSWERS
// =====================================================

const DUMMY_ANSWERS = [
  {
    questionId: {
      _id: 'q1',
      question:
        'Which bone is the longest bone in the human body?',
    },
    selectedOption: 'Femur',
    correctAnswer: 'Femur',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q2',
      question:
        'What is the normal resting heart rate in an adult?',
    },
    selectedOption: '60–100 beats/min',
    correctAnswer: '60–100 beats/min',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q3',
      question:
        'Which molecule is known as the energy currency of the cell?',
    },
    selectedOption: 'Glucose',
    correctAnswer: 'ATP',
    isCorrect: false,
  },

  {
    questionId: {
      _id: 'q4',
      question:
        'Which cell is primarily responsible for antibody production?',
    },
    selectedOption: 'B lymphocyte',
    correctAnswer: 'B lymphocyte',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q5',
      question:
        'Which drug class is commonly used to reduce fever?',
    },
    selectedOption: 'Antibiotics',
    correctAnswer: 'Antipyretics',
    isCorrect: false,
  },

  {
    questionId: {
      _id: 'q6',
      question:
        'How many chambers are present in the human heart?',
    },
    selectedOption: null,
    correctAnswer: '4',
    isCorrect: false,
  },

  {
    questionId: {
      _id: 'q7',
      question:
        'Which organ primarily filters blood and produces urine?',
    },
    selectedOption: 'Kidney',
    correctAnswer: 'Kidney',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q8',
      question:
        'Which vitamin is also known as ascorbic acid?',
    },
    selectedOption: 'Vitamin C',
    correctAnswer: 'Vitamin C',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q9',
      question:
        'Which blood cells are mainly involved in immunity?',
    },
    selectedOption: 'RBCs',
    correctAnswer: 'WBCs',
    isCorrect: false,
  },

  {
    questionId: {
      _id: 'q10',
      question:
        'Which route of administration is directly into a vein?',
    },
    selectedOption: 'Intravenous',
    correctAnswer: 'Intravenous',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q11',
      question:
        'Which organ is primarily responsible for detoxification?',
    },
    selectedOption: 'Liver',
    correctAnswer: 'Liver',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q12',
      question:
        'Which vitamin is important for calcium absorption?',
    },
    selectedOption: 'Vitamin D',
    correctAnswer: 'Vitamin D',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q13',
      question:
        'Which blood component helps in clotting?',
    },
    selectedOption: 'Platelets',
    correctAnswer: 'Platelets',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q14',
      question:
        'Which part of the brain controls balance?',
    },
    selectedOption: 'Cerebellum',
    correctAnswer: 'Cerebellum',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q15',
      question:
        'Which organelle is called the powerhouse of the cell?',
    },
    selectedOption: 'Mitochondria',
    correctAnswer: 'Mitochondria',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q16',
      question:
        'Which type of blood cell carries oxygen?',
    },
    selectedOption: 'RBCs',
    correctAnswer: 'RBCs',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q17',
      question:
        'Which hormone regulates blood glucose levels?',
    },
    selectedOption: 'Insulin',
    correctAnswer: 'Insulin',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q18',
      question:
        'What is the functional unit of the kidney?',
    },
    selectedOption: 'Nephron',
    correctAnswer: 'Nephron',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q19',
      question:
        'Which chamber pumps oxygenated blood into the systemic circulation?',
    },
    selectedOption: 'Left ventricle',
    correctAnswer: 'Left ventricle',
    isCorrect: true,
  },

  {
    questionId: {
      _id: 'q20',
      question:
        'Which structure connects muscle to bone?',
    },
    selectedOption: null,
    correctAnswer: 'Tendon',
    isCorrect: false,
  },
];


// =====================================================
// DETAIL DATA
// =====================================================

const createDetailData = test => {
  return {
    ...test,
    answers: DUMMY_ANSWERS,
  };
};


// =====================================================
// SCREEN
// =====================================================

const ViewScoreScreen = () => {

  const navigation = useNavigation();
  const {theme} = useTheme();

  const styles = createStyles(theme);

  const [
    selectedTest,
    setSelectedTest,
  ] = useState(null);

  const [
    testList,
  ] = useState(DUMMY_TEST_LIST);

  const [
    detailData,
    setDetailData,
  ] = useState(null);


  // ===================================================
  // SELECT TEST
  // ===================================================

  const handleSelectTest = test => {

    setSelectedTest(test);

    const detail =
      createDetailData(test);

    setDetailData(detail);
  };


  // ===================================================
  // BACK
  // ===================================================

  const handleBackToList = () => {

    setSelectedTest(null);

    setDetailData(null);
  };


  // ===================================================
  // DATE
  // ===================================================

  const formatDate = isoString => {

    if (!isoString) {
      return '—';
    }

    try {

      return new Date(
        isoString,
      ).toLocaleDateString(
        'en-IN',
        {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        },
      );

    } catch {

      return '—';

    }
  };


  // ===================================================
  // SESSION LABEL
  // ===================================================

  const getSessionLabel = test => {

    if (test?.topic) {
      return test.topic;
    }

    if (test?.year) {
      return `NEET PYQ ${test.year}`;
    }

    return 'Practice Session';
  };


  // ===================================================
  // LIST SCREEN
  // ===================================================

  if (!selectedTest) {

    return (
      <SafeAreaView
        style={styles.container}>

        <FlatList
          data={testList}

          keyExtractor={
            item => item._id
          }

          showsVerticalScrollIndicator={
            false
          }

          contentContainerStyle={
            styles.listContainer
          }

          ListHeaderComponent={() => (

            <View style={styles.pageHeader}>

  <TouchableOpacity
    activeOpacity={0.8}
    onPress={() => navigation.goBack()}
    style={styles.pageBackButton}>
    <MaterialIcons
      name="arrow-back"
      size={20}
      color={theme.text}
    />
  </TouchableOpacity>

  <Text style={styles.pageTitle}>
    My Test Attempt History
  </Text>

  <Text style={styles.pageSubtitle}>
    Select any test to view detailed score breakdown and question review.
  </Text>

</View>
          )}

          renderItem={({item}) => (

            <TouchableOpacity
              activeOpacity={0.85}

              onPress={() =>
                handleSelectTest(item)
              }

              style={styles.testCard}>

              <View
                style={styles.testLeft}>

                <View
                  style={styles.testBadge}>

                  <Text
                    style={
                      styles.testBadgeText
                    }>

                    {item.year
                      ? `PYQ ${item.year}`
                      : 'Topic Practice'}

                  </Text>

                </View>


                <Text
                  numberOfLines={2}
                  style={
                    styles.sessionTitle
                  }>

                  {
                    getSessionLabel(item)
                  }

                </Text>


                <Text
                  style={styles.attemptDate}>

                  Attempted on:{' '}

                  <Text
                    style={styles.boldText}>

                    {
                      formatDate(
                        item.createdAt,
                      )
                    }

                  </Text>

                </Text>

              </View>


              <View
                style={styles.testRight}>

                <View
                  style={styles.scoreSection}>

                  <Text
                    style={styles.listScore}>

                    {item.score}

                    <Text
                      style={styles.listTotal}>

                      {' '}
                      / {item.totalQuestions}

                    </Text>

                  </Text>


                  <Text
                    style={
                      styles.percentageText
                    }>

                    Percentage: {
                      item.percentage
                    }%

                  </Text>

                </View>


                <View
                  style={
                    styles.viewScoreButton
                  }>

                  <Text
                    style={
                      styles.viewScoreButtonText
                    }>

                    View Score →

                  </Text>

                </View>

              </View>

            </TouchableOpacity>
          )}

          ListEmptyComponent={() => (

            <View
              style={styles.emptyCard}>

              <Text
                style={styles.emptyIcon}>

                📊

              </Text>


              <Text
                style={styles.emptyTitle}>

                No Test Attempts

              </Text>


              <Text
                style={styles.emptyText}>

                You haven't attempted any test yet.

              </Text>

            </View>

          )}

        />

      </SafeAreaView>
    );
  }


  // ===================================================
  // ACTIVE TEST
  // ===================================================

  const activeTest =
    detailData ||
    selectedTest;


  return (
    <SafeAreaView
      style={styles.container}>

      <ScrollView
        showsVerticalScrollIndicator={false}

        contentContainerStyle={
          styles.detailContainer
        }>

        {/* BACK */}

        <TouchableOpacity
  activeOpacity={0.8}
  onPress={handleBackToList}
  style={styles.backButton}>

  <MaterialIcons
    name="arrow-back"
    size={20}
    color={theme.text}
  />

  <Text style={styles.backButtonText}>
    Back to All Tests
  </Text>

</TouchableOpacity>


        {/* HEADER */}

        <View
          style={styles.headerBanner}>

          <View
            style={styles.detailBadge}>

            <Text
              style={styles.detailBadgeText}>

              {activeTest.year
                ? `PYQ ${activeTest.year}`
                : 'Topic Practice'}

            </Text>

          </View>


          <Text
            style={styles.detailTitle}>

            {
              getSessionLabel(
                activeTest,
              )
            }

          </Text>


          <Text
            style={styles.detailMeta}>

            Date Taken:{' '}

            <Text
              style={styles.boldText}>

              {
                formatDate(
                  activeTest.createdAt,
                )
              }

            </Text>


            {activeTest.timeTakenSeconds !=
              null && (

              <Text>

                {' '}
                · Time Taken:{' '}

                <Text
                  style={styles.boldText}>

                  {
                    Math.round(
                      activeTest.timeTakenSeconds /
                        60,
                    )
                  }{' '}
                  min

                </Text>

              </Text>

            )}

          </Text>

        </View>


        {/* SCORE SUMMARY */}

        <View
          style={styles.summaryRow}>

          <View
            style={styles.summaryCard}>

            <Text
              style={styles.summaryLabel}>

              Total Score

            </Text>


            <Text
              style={styles.totalScore}>

              {activeTest.score}

              <Text
                style={styles.totalQuestions}>

                {' '}
                / {
                  activeTest.totalQuestions
                }

              </Text>

            </Text>


            <View
              style={
                styles.percentageBadge
              }>

              <Text
                style={
                  styles.percentageBadgeText
                }>

                {
                  activeTest.percentage
                }% Score

              </Text>

            </View>

          </View>


          <View
            style={styles.summaryCard}>

            <Text
              style={styles.summaryLabel}>

              Accuracy Stats

            </Text>


            <View
              style={styles.statRow}>

              <Text
                style={styles.correctLabel}>

                Correct:

              </Text>


              <Text
                style={styles.statValue}>

                {
                  activeTest.correctCount
                } Qs

              </Text>

            </View>


            <View
              style={styles.statRow}>

              <Text
                style={styles.incorrectLabel}>

                Incorrect:

              </Text>


              <Text
                style={styles.statValue}>

                {
                  activeTest.wrongCount
                } Qs

              </Text>

            </View>


            <View
              style={styles.statRow}>

              <Text
                style={styles.unattemptedLabel}>

                Unattempted:

              </Text>


              <Text
                style={styles.statValue}>

                {
                  activeTest.unattemptedCount
                } Qs

              </Text>

            </View>

          </View>

        </View>


        {/* PROGRESS */}

        <View
          style={styles.progressCard}>

          <View
            style={styles.progressHeader}>

            <Text
              style={styles.progressTitle}>

              Overall Percentage

            </Text>


            <Text
              style={styles.progressPercentage}>

              {
                activeTest.percentage
              }%

            </Text>

          </View>


          <View
            style={styles.progressTrack}>

            <View
              style={[
                styles.progressFill,
                {
                  width:
                    `${activeTest.percentage}%`,

                  backgroundColor:
                    activeTest.percentage >=
                    50
                      ? '#10B981'
                      : '#EF4444',
                },
              ]}
            />

          </View>

        </View>


        {/* QUESTION REVIEW */}

        <View
          style={styles.reviewCard}>

          <Text
            style={styles.reviewTitle}>

            Question-wise Review

          </Text>


          {detailData?.answers ? (

            <View
              style={styles.answersContainer}>

              {detailData.answers.map(
                (answer, index) => {

                  const questionText =
                    answer
                      .questionId
                      ?.question ||
                    'Question text unavailable';


                  const isUnattempted =
                    answer.selectedOption ==
                    null;


                  let borderColor =
                    '#F59E0B';


                  if (
                    !isUnattempted
                  ) {

                    borderColor =
                      answer.isCorrect
                        ? '#10B981'
                        : '#EF4444';

                  }


                  return (

                    <View
                      key={
                        answer
                          .questionId
                          ?._id ||
                        index
                      }

                      style={[
                        styles.answerCard,
                        {
                          borderLeftColor:
                            borderColor,
                        },
                      ]}>

                      <Text
                        style={
                          styles.questionText
                        }>

                        Q{index + 1}.{' '}

                        {
                          questionText
                        }

                      </Text>


                      <View
                        style={
                          styles.answerLine
                        }>

                        <Text
                          style={
                            styles.answerLabel
                          }>

                          Your Answer:{' '}

                        </Text>


                        <Text
                          style={[
                            styles.answerValue,
                            {
                              color:
                                isUnattempted
                                  ? '#F59E0B'
                                  : answer.isCorrect
                                  ? '#10B981'
                                  : '#EF4444',
                            },
                          ]}>

                          {
                            answer.selectedOption ||
                            'Not Attempted'
                          }

                        </Text>

                      </View>


                      {!answer.isCorrect && (

                        <View
                          style={
                            styles.answerLine
                          }>

                          <Text
                            style={
                              styles.answerLabel
                            }>

                            Correct Answer:{' '}

                          </Text>


                          <Text
                            style={
                              styles.correctAnswerValue
                            }>

                            {
                              answer.correctAnswer
                            }

                          </Text>

                        </View>

                      )}

                    </View>

                  );

                },
              )}

            </View>

          ) : (

            <View
              style={
                styles.loadingDetails
              }>

              <Text
                style={
                  styles.loadingText
                }>

                Loading detailed answers...

              </Text>

            </View>

          )}

        </View>

      </ScrollView>

    </SafeAreaView>
  );
};


// =====================================================
// THEME-AWARE STYLES
// =====================================================

const createStyles = theme =>
  StyleSheet.create({

    // =================================================
    // COMMON
    // =================================================

    container: {
      flex: 1,
      backgroundColor:
        theme.background,
    },


    // =================================================
    // LIST
    // =================================================

    listContainer: {
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 30,
    },


    pageHeader: {
      marginBottom: 24,
    },


    pageTitle: {
      margin: 0,
      fontSize: 26,
      fontWeight: '700',
      color:
        theme.text,
    },


    pageSubtitle: {
      marginTop: 5,
      fontSize: 14,
      lineHeight: 21,
      color:
        theme.textSecondary,
    },


    // =================================================
    // TEST CARD
    // =================================================

    testCard: {
      backgroundColor:
        theme.card,

      paddingVertical: 20,
      paddingHorizontal: 18,

      borderRadius: 12,

      marginBottom: 16,

      borderLeftWidth: 6,

      borderLeftColor:
        theme.primary,

      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems: 'center',

      shadowColor: '#000',

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity: 0.08,

      shadowRadius: 4,

      elevation: 2,
    },


    testLeft: {
      flex: 1,
      paddingRight: 10,
    },


    testBadge: {
      alignSelf:
        'flex-start',

      backgroundColor:
        theme.primaryLight,

      paddingVertical: 4,
      paddingHorizontal: 8,

      borderRadius: 4,
    },


    testBadgeText: {
      fontSize: 12,
      fontWeight: '600',

      color:
        theme.primary,
    },


    sessionTitle: {
      marginTop: 8,
      marginBottom: 5,

      fontSize: 18,
      lineHeight: 24,

      fontWeight: '600',

      color:
        theme.text,
    },


    attemptDate: {
      fontSize: 13,

      color:
        theme.textSecondary,
    },


    boldText: {
      fontWeight: '700',

      color:
        theme.text,
    },


    testRight: {
      flexDirection: 'row',

      alignItems: 'center',

      gap: 16,
    },


    scoreSection: {
      alignItems:
        'flex-end',
    },


    listScore: {
      fontSize: 20,
      fontWeight: '700',

      color: '#10B981',
    },


    listTotal: {
      fontSize: 14,

      color:
        theme.textSecondary,

      fontWeight: '500',
    },


    percentageText: {
      marginTop: 3,
      fontSize: 12,

      color:
        theme.textSecondary,
    },


    viewScoreButton: {
      backgroundColor:
        theme.primary,

      paddingVertical: 8,
      paddingHorizontal: 14,

      borderRadius: 6,
    },


    viewScoreButtonText: {
      fontSize: 13,
      fontWeight: '600',

      color: '#FFFFFF',
    },


    // =================================================
    // EMPTY
    // =================================================

    emptyCard: {
      backgroundColor:
        theme.card,

      paddingVertical: 45,
      paddingHorizontal: 20,

      borderRadius: 12,

      borderWidth: 1,

      borderStyle: 'dashed',

      borderColor:
        theme.border,

      alignItems: 'center',
    },


    emptyIcon: {
      fontSize: 42,
      marginBottom: 10,
    },


    emptyTitle: {
      fontSize: 18,
      fontWeight: '700',

      color:
        theme.text,

      marginBottom: 6,
    },


    emptyText: {
      fontSize: 14,

      color:
        theme.textSecondary,

      textAlign: 'center',
    },


    // =================================================
    // DETAIL
    // =================================================

    detailContainer: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 40,
    },


    backButton: {
      alignSelf:
        'flex-start',

      backgroundColor:
        theme.border,

      paddingVertical: 8,
      paddingHorizontal: 16,

      borderRadius: 6,

      marginBottom: 16,
    },


    backButtonText: {
      fontSize: 14,
      fontWeight: '600',

      color:
        theme.text,
    },


    // =================================================
    // HEADER
    // =================================================

    headerBanner: {
      backgroundColor:
        theme.card,

      padding: 24,

      borderRadius: 12,

      borderLeftWidth: 6,

      borderLeftColor:
        theme.primary,

      marginBottom: 24,

      shadowColor: '#000',

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity: 0.08,

      shadowRadius: 4,

      elevation: 2,
    },


    detailBadge: {
      alignSelf:
        'flex-start',

      backgroundColor:
        theme.primaryLight,

      paddingVertical: 4,
      paddingHorizontal: 8,

      borderRadius: 4,
    },


    detailBadgeText: {
      fontSize: 12,
      fontWeight: '600',

      color:
        theme.primaryDark ||
        theme.primary,
    },


    detailTitle: {
      marginTop: 8,
      marginBottom: 5,

      fontSize: 24,
      lineHeight: 31,

      fontWeight: '700',

      color:
        theme.text,
    },


    detailMeta: {
      fontSize: 14,
      lineHeight: 21,

      color:
        theme.textSecondary,
    },


    // =================================================
    // SUMMARY
    // =================================================

    summaryRow: {
      flexDirection: 'row',

      gap: 16,

      marginBottom: 24,
    },


    summaryCard: {
      flex: 1,

      minHeight: 150,

      backgroundColor:
        theme.card,

      padding: 20,

      borderRadius: 12,

      shadowColor: '#000',

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity: 0.05,

      shadowRadius: 4,

      elevation: 2,
    },


    summaryLabel: {
      fontSize: 14,

      color:
        theme.textSecondary,

      marginBottom: 8,
    },


    totalScore: {
      fontSize: 32,
      fontWeight: '700',

      color:
        theme.primary,

      marginBottom: 10,
    },


    totalQuestions: {
      fontSize: 16,

      color:
        theme.textSecondary,

      fontWeight: '500',
    },


    percentageBadge: {
      alignSelf:
        'flex-start',

      paddingVertical: 4,
      paddingHorizontal: 12,

      backgroundColor:
        theme.primaryLight,

      borderRadius: 20,
    },


    percentageBadgeText: {
      fontSize: 12,
      fontWeight: '600',

      color:
        theme.primaryDark ||
        theme.primary,
    },


    // =================================================
    // STATS
    // =================================================

    statRow: {
      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems: 'center',

      marginBottom: 12,
    },


    statValue: {
      fontSize: 14,
      fontWeight: '700',

      color:
        theme.text,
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


    // =================================================
    // PROGRESS
    // =================================================

    progressCard: {
      backgroundColor:
        theme.card,

      padding: 20,

      borderRadius: 12,

      marginBottom: 24,

      shadowColor: '#000',

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity: 0.05,

      shadowRadius: 4,

      elevation: 2,
    },


    progressHeader: {
      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems: 'center',

      marginBottom: 8,
    },


    progressTitle: {
      fontSize: 14,
      fontWeight: '600',

      color:
        theme.text,
    },


    progressPercentage: {
      fontSize: 14,
      fontWeight: '600',

      color:
        theme.text,
    },


    progressTrack: {
      width: '100%',

      backgroundColor:
        theme.border,

      height: 12,

      borderRadius: 6,

      overflow: 'hidden',
    },


    progressFill: {
      height: '100%',

      borderRadius: 6,
    },


    // =================================================
    // REVIEW
    // =================================================

    reviewCard: {
      backgroundColor:
        theme.card,

      padding: 20,

      borderRadius: 12,

      shadowColor: '#000',

      shadowOffset: {
        width: 0,
        height: 2,
      },

      shadowOpacity: 0.05,

      shadowRadius: 4,

      elevation: 2,
    },


    reviewTitle: {
      marginBottom: 16,

      fontSize: 18,
      fontWeight: '700',

      color:
        theme.text,
    },


    answersContainer: {
      gap: 12,
    },


    // =================================================
    // ANSWER CARD
    // =================================================

    answerCard: {
      padding: 14,

      borderRadius: 10,

      borderWidth: 1,

      borderColor:
        theme.border,

      borderLeftWidth: 4,

      backgroundColor:
        theme.card,
    },


    questionText: {
      marginBottom: 8,

      fontSize: 14,
      lineHeight: 20,

      fontWeight: '600',

      color:
        theme.text,
    },


    answerLine: {
      flexDirection: 'row',

      flexWrap: 'wrap',

      marginBottom: 4,
    },


    answerLabel: {
      fontSize: 13,

      color:
        theme.textSecondary,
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


    // =================================================
    // LOADING
    // =================================================

    loadingDetails: {
      paddingVertical: 24,

      alignItems: 'center',
    },


    loadingText: {
      fontSize: 14,

      color:
        theme.textSecondary,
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