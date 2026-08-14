import React, { useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// =====================================================
// DUMMY QUESTIONS
// =====================================================

const ALL_DUMMY_QUESTIONS = [
  {
    id: '1',
    year: '2024',
    topic: 'Anatomy',
    question: 'Which bone is the longest bone in the human body?',
    options: ['Femur', 'Tibia', 'Humerus', 'Radius'],
    correctAnswer: 'Femur',
    explanation:
      'The femur is the longest and strongest bone in the human body.',
  },

  {
    id: '2',
    year: '2024',
    topic: 'Physiology',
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
  },

  {
    id: '3',
    year: '2024',
    topic: 'Biochemistry',
    question: 'Which molecule is known as the energy currency of the cell?',
    options: ['DNA', 'RNA', 'ATP', 'Glucose'],
    correctAnswer: 'ATP',
    explanation:
      'ATP, or adenosine triphosphate, is the primary energy currency of cells.',
  },

  {
    id: '4',
    year: '2024',
    topic: 'Pathology',
    question: 'Which cell is primarily responsible for antibody production?',
    options: ['T lymphocyte', 'B lymphocyte', 'Neutrophil', 'Macrophage'],
    correctAnswer: 'B lymphocyte',
    explanation:
      'B lymphocytes differentiate into plasma cells which produce antibodies.',
  },

  {
    id: '5',
    year: '2024',
    topic: 'Pharmacology',
    question: 'Which drug class is commonly used to reduce fever?',
    options: ['Antipyretics', 'Antibiotics', 'Anticoagulants', 'Antacids'],
    correctAnswer: 'Antipyretics',
    explanation:
      'Antipyretic medicines are used to reduce elevated body temperature or fever.',
  },

  {
    id: '6',
    year: '2024',
    topic: 'Anatomy',
    question: 'How many chambers are present in the human heart?',
    options: ['2', '3', '4', '5'],
    correctAnswer: '4',
    explanation:
      'The human heart has four chambers: two atria and two ventricles.',
  },

  {
    id: '7',
    year: '2024',
    topic: 'Physiology',
    question: 'Which organ primarily filters blood and produces urine?',
    options: ['Liver', 'Heart', 'Kidney', 'Lung'],
    correctAnswer: 'Kidney',
    explanation:
      'The kidneys filter blood and remove waste products through urine formation.',
  },

  {
    id: '8',
    year: '2024',
    topic: 'Biochemistry',
    question: 'Which vitamin is also known as ascorbic acid?',
    options: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'],
    correctAnswer: 'Vitamin C',
    explanation: 'Vitamin C is chemically known as ascorbic acid.',
  },

  {
    id: '9',
    year: '2024',
    topic: 'Pathology',
    question: 'Which blood cells are mainly involved in immunity?',
    options: ['RBCs', 'WBCs', 'Platelets', 'Reticulocytes'],
    correctAnswer: 'WBCs',
    explanation:
      'White blood cells play a major role in protecting the body against infections.',
  },

  {
    id: '10',
    year: '2024',
    topic: 'Pharmacology',
    question: 'Which route of administration is directly into a vein?',
    options: ['Oral', 'Intramuscular', 'Intravenous', 'Subcutaneous'],
    correctAnswer: 'Intravenous',
    explanation:
      'Intravenous administration delivers medication directly into a vein.',
  },
];

// =====================================================
// SCREEN
// =====================================================

const PYQTestScreen = ({ route, navigation }) => {
  const { type = 'year', value = '2024' } = route?.params || {};

  // ===================================================
  // FILTER DUMMY QUESTIONS
  // ===================================================

  const questions = useMemo(() => {
    // Abhi demo ke liye same 10 questions
    // har year/topic par show kar rahe hain.

    return ALL_DUMMY_QUESTIONS;
  }, [type, value]);

  // ===================================================
  // STATES
  // ===================================================

  const [currentIndex, setCurrentIndex] = useState(0);

  const [answers, setAnswers] = useState({});

  const [showResult, setShowResult] = useState(false);

  const scrollRef = useRef(null);

  const currentQuestion = questions[currentIndex];

  const userSelection = answers[currentIndex];

  // ===================================================
  // SELECT OPTION
  // ===================================================

  const handleSelection = option => {
    if (userSelection) {
      return;
    }

    setAnswers(prev => ({
      ...prev,
      [currentIndex]: option,
    }));
  };

  // ===================================================
  // GO TO QUESTION
  // ===================================================

  const goToQuestion = index => {
    setCurrentIndex(index);

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  // ===================================================
  // NEXT
  // ===================================================

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);

      scrollRef.current?.scrollTo({
        y: 0,
        animated: true,
      });
    }
  };

  // ===================================================
  // PREVIOUS
  // ===================================================

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);

      scrollRef.current?.scrollTo({
        y: 0,
        animated: true,
      });
    }
  };

  // ===================================================
  // SCORE
  // ===================================================

  const calculateScore = () => {
    let right = 0;
    let wrong = 0;

    questions.forEach((question, index) => {
      if (answers[index]) {
        if (answers[index] === question.correctAnswer) {
          right++;
        } else {
          wrong++;
        }
      }
    });

    return {
      right,
      wrong,
      attempted: Object.keys(answers).length,
      total: questions.length,
      score: right * 2,
      maxScore: questions.length * 2,
    };
  };

  // ===================================================
  // SUBMIT
  // ===================================================

  const handleSubmit = () => {
    setShowResult(true);
  };

  // ===================================================
  // RESULT SCREEN
  // ===================================================

  if (showResult) {
    const score = calculateScore();

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.resultScroll}>
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Analysis Matrix 🏆</Text>

            <Text style={styles.resultSubtitle}>
              NEET Evaluation Dashboard — {value}
            </Text>

            <View style={styles.scoreBox}>
              <Text style={styles.scoreLabel}>NET OBTAINED SCORE</Text>

              <Text style={styles.score}>
                {score.score}

                <Text style={styles.maxScore}> / {score.maxScore}</Text>
              </Text>
            </View>

            <View style={styles.metricsRow}>
              <View style={[styles.metricCard, styles.correctCard]}>
                <Text style={styles.metricLabel}>CORRECT</Text>

                <Text style={styles.correctText}>+{score.right}</Text>
              </View>

              <View style={[styles.metricCard, styles.wrongCard]}>
                <Text style={styles.metricLabel}>INCORRECT</Text>

                <Text style={styles.wrongText}>-{score.wrong}</Text>
              </View>

              <View style={[styles.metricCard, styles.attemptedCard]}>
                <Text style={styles.metricLabel}>ATTEMPTED</Text>

                <Text style={styles.attemptedText}>
                  {score.attempted} / {score.total}
                </Text>
              </View>
            </View>

            <View style={styles.resultActions}>
              <TouchableOpacity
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
                style={styles.secondaryButton}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.secondaryButtonText}>Back to Index</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ===================================================
  // MAIN QUIZ UI
  // ===================================================

  const progress =
    questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* =================================================
          HEADER
      ================================================= */}

      <View style={styles.navbar}>
        <View style={styles.brandSection}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>
              {type === 'topic' ? '📚' : value.slice(-2)}
            </Text>
          </View>

          <Text numberOfLines={1} style={styles.brandText}>
            {type === 'topic' ? value : `NEET ${value}`}
          </Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progress}%`,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.counterBadge}>
          <Text style={styles.counterText}>
            {currentIndex + 1}/{questions.length}
          </Text>
        </View>
      </View>

      {/* =================================================
          MAIN CONTENT
      ================================================= */}

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* =================================================
            QUESTION PALETTE
        ================================================= */}

        <View style={styles.paletteCard}>
          <View style={styles.paletteHeader}>
            <Text style={styles.paletteTitle}>🎯 Question Palette</Text>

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

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.paletteScroll}
          >
            {questions.map((question, index) => {
              let dotStyle = [styles.paletteDot];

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

              return (
                <TouchableOpacity
                  key={question.id}
                  style={dotStyle}
                  onPress={() => goToQuestion(index)}
                >
                  <Text style={styles.paletteNumber}>{index + 1}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* =================================================
            QUESTION CARD
        ================================================= */}

        <View style={styles.questionCard}>
          <View style={styles.questionHeader}>
            <Text style={styles.questionNumber}>#{currentIndex + 1}</Text>

            <Text style={styles.questionText}>{currentQuestion?.question}</Text>
          </View>

          {/* =================================================
              OPTIONS
          ================================================= */}

          <View style={styles.optionsContainer}>
            {currentQuestion?.options.map((option, index) => {
              const isCorrect = option === currentQuestion.correctAnswer;

              const isUserChoice = userSelection === option;

              let optionStyle = [styles.optionButton];

              if (userSelection) {
                if (isCorrect) {
                  optionStyle.push(styles.optionCorrect);
                } else if (isUserChoice) {
                  optionStyle.push(styles.optionWrong);
                } else {
                  optionStyle.push(styles.optionDisabled);
                }
              }

              return (
                <TouchableOpacity
                  key={index}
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
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* =================================================
            EXPLANATION
        ================================================= */}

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

      {/* =================================================
          FOOTER
      ================================================= */}

      <View style={styles.footer}>
        <TouchableOpacity
          disabled={currentIndex === 0}
          style={[
            styles.footerButton,

            currentIndex === 0 && styles.disabledButton,
          ]}
          onPress={handlePrevious}
        >
          <Text style={styles.footerButtonText}>← Prev</Text>
        </TouchableOpacity>

        {currentIndex === questions.length - 1 ? (
          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
            <Text style={styles.submitText}>Submit Evaluation</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.footerButton} onPress={handleNext}>
            <Text style={styles.footerButtonText}>Next →</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },

  // ===================================================
  // NAVBAR
  // ===================================================

  navbar: {
    minHeight: 64,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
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
    color: '#0f172a',
  },

  progressContainer: {
    flex: 1,
    marginHorizontal: 12,
  },

  progressTrack: {
    height: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#6366f1',
  },

  counterBadge: {
    backgroundColor: 'rgba(99,102,241,0.1)',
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

  // ===================================================
  // CONTENT
  // ===================================================

  content: {
    padding: 14,
    paddingBottom: 110,
  },

  // ===================================================
  // PALETTE
  // ===================================================

  paletteCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    color: '#64748b',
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
    color: '#64748b',
  },

  paletteScroll: {
    gap: 10,
  },

  paletteDot: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    color: '#64748b',
  },

  // ===================================================
  // QUESTION
  // ===================================================

  questionCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    color: '#0f172a',
  },

  // ===================================================
  // OPTIONS
  // ===================================================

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
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },

  optionBullet: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  optionBulletText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },

  optionText: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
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

  // ===================================================
  // EXPLANATION
  // ===================================================

  explanationCard: {
    backgroundColor: 'rgba(168,85,247,0.06)',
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
    color: '#64748b',
  },

  // ===================================================
  // FOOTER
  // ===================================================

  footer: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 12,
    minHeight: 56,
    borderRadius: 30,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    color: '#64748b',
  },

  disabledButton: {
    opacity: 0.25,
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

  // ===================================================
  // RESULT
  // ===================================================

  resultScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },

  resultCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 24,
  },

  resultTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
  },

  resultSubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 24,
  },

  scoreBox: {
    backgroundColor: 'rgba(99,102,241,0.05)',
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
    color: '#0f172a',
    marginTop: 5,
  },

  maxScore: {
    fontSize: 18,
    color: '#64748b',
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
    color: '#64748b',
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
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },

  secondaryButtonText: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default PYQTestScreen;
