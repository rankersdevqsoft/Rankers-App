import React from 'react';

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../context/ThemeContext';

import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const DashboardScreen = ({ navigation }) => {
  // =====================================================
  // THEME
  // =====================================================

  const { theme } = useTheme();

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
        },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}

        <View style={styles.header}>
          <View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Text
                style={[
                  styles.greeting,
                  {
                    color: theme.textSecondary,
                    marginBottom: 0,
                  },
                ]}
              >
                Welcome Back
              </Text>

              <MaterialIcons
                name="waving-hand"
                size={18}
                color={theme.primary}
                style={{
                  marginLeft: 6,
                }}
              />
            </View>

            <Text
              style={[
                styles.title,
                {
                  color: theme.text,
                },
              ]}
            >
              Rankers
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Account')}
            style={[
              styles.profileCircle,
              {
                backgroundColor: theme.primary,
              },
            ]}
          >
            <Text style={styles.profileText}>A</Text>
          </TouchableOpacity>
        </View>

        {/* Welcome Card */}

        <View
          style={[
            styles.welcomeCard,
            {
              backgroundColor: theme.primary,
            },
          ]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Text
              style={[
                styles.welcomeTitle,
                {
                  marginBottom: 0,
                },
              ]}
            >
              Prepare. Practice. Rank.
            </Text>

            <MaterialIcons
              name="rocket-launch"
              size={20}
              color="#ffffff"
              style={{
                marginLeft: 8,
              }}
            />
          </View>

          <Text style={styles.welcomeSubtitle}>
            Continue your preparation and improve your performance every day.
          </Text>
        </View>

        {/* Quick Stats */}

        <Text
          style={[
            styles.sectionTitle,
            {
              color: theme.text,
            },
          ]}
        >
          Your Progress
        </Text>

        <View style={styles.statsRow}>
          {/* Tests */}

          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.card,

                borderColor: theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.statNumber,
                {
                  color: theme.primary,
                },
              ]}
            >
              0
            </Text>

            <Text
              style={[
                styles.statLabel,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Tests
            </Text>
          </View>

          {/* Questions */}

          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.card,

                borderColor: theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.statNumber,
                {
                  color: theme.primary,
                },
              ]}
            >
              0
            </Text>

            <Text
              style={[
                styles.statLabel,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Questions
            </Text>
          </View>

          {/* Accuracy */}

          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.card,

                borderColor: theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.statNumber,
                {
                  color: theme.primary,
                },
              ]}
            >
              0%
            </Text>

            <Text
              style={[
                styles.statLabel,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Accuracy
            </Text>
          </View>
        </View>

        {/* Quick Actions */}

        <Text
          style={[
            styles.sectionTitle,
            {
              color: theme.text,
            },
          ]}
        >
          Quick Actions
        </Text>

        {/* =============================================
            PRACTICE PYQ
        ============================================= */}

        <TouchableOpacity
          style={[
            styles.actionCard,
            {
              backgroundColor: theme.card,

              borderColor: theme.border,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('PYQ')}
        >
          <View
            style={[
              styles.actionIcon,
              {
                backgroundColor: theme.primaryLight,
              },
            ]}
          >
            <MaterialIcons name="menu-book" size={25} color={theme.primary} />
          </View>

          <View style={styles.actionContent}>
            <Text
              style={[
                styles.actionTitle,
                {
                  color: theme.text,
                },
              ]}
            >
              Practice PYQs
            </Text>

            <Text
              style={[
                styles.actionSubtitle,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Practice previous year questions
            </Text>
          </View>

          <Text
            style={[
              styles.arrow,
              {
                color: theme.primary,
              },
            ]}
          >
            <MaterialIcons
              name="arrow-forward"
              size={22}
              color={theme.primary}
            />
          </Text>
        </TouchableOpacity>

        {/* =============================================
            TAKE TEST
        ============================================= */}

        <TouchableOpacity
          style={[
            styles.actionCard,
            {
              backgroundColor: theme.card,

              borderColor: theme.border,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('ComingSoonScreen')}
        >
          <View
            style={[
              styles.actionIcon,
              {
                backgroundColor: theme.primaryLight,
              },
            ]}
          >
            <MaterialIcons name="quiz" size={25} color={theme.primary} />
          </View>

          <View style={styles.actionContent}>
            <Text
              style={[
                styles.actionTitle,
                {
                  color: theme.text,
                },
              ]}
            >
              Take a Test
            </Text>

            <Text
              style={[
                styles.actionSubtitle,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Test your preparation
            </Text>
          </View>

          <Text
            style={[
              styles.arrow,
              {
                color: theme.primary,
              },
            ]}
          >
            <MaterialIcons
              name="arrow-forward"
              size={22}
              color={theme.primary}
            />
          </Text>
        </TouchableOpacity>

        {/* =============================================
            VIEW PERFORMANCE
        ============================================= */}

        <TouchableOpacity
          style={[
            styles.actionCard,
            {
              backgroundColor: theme.card,

              borderColor: theme.border,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('ViewScoreScreen')}
        >
          <View
            style={[
              styles.actionIcon,
              {
                backgroundColor: theme.primaryLight,
              },
            ]}
          >
            <MaterialIcons name="bar-chart" size={25} color={theme.primary} />
          </View>

          <View style={styles.actionContent}>
            <Text
              style={[
                styles.actionTitle,
                {
                  color: theme.text,
                },
              ]}
            >
              View Performance
            </Text>

            <Text
              style={[
                styles.actionSubtitle,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Check your preparation progress
            </Text>
          </View>

          <MaterialIcons name="arrow-forward" size={22} color={theme.primary} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    padding: 20,
    paddingBottom: 30,
  },

  // ===================================================
  // HEADER
  // ===================================================

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  greeting: {
    fontSize: 14,
    marginBottom: 4,
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
  },

  profileCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,

    justifyContent: 'center',
    alignItems: 'center',
  },

  profileText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },

  // ===================================================
  // WELCOME CARD
  // ===================================================

  welcomeCard: {
    borderRadius: 20,
    padding: 22,
    marginBottom: 28,
  },

  welcomeTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },

  welcomeSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    lineHeight: 21,
  },

  // ===================================================
  // SECTION
  // ===================================================

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 14,
  },

  // ===================================================
  // STATS
  // ===================================================

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 28,
  },

  statCard: {
    flex: 1,

    borderRadius: 16,

    paddingVertical: 18,

    alignItems: 'center',

    borderWidth: 1,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.06,

    shadowRadius: 5,

    elevation: 2,
  },

  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 5,
  },

  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ===================================================
  // ACTION CARD
  // ===================================================

  actionCard: {
    borderRadius: 16,

    padding: 16,

    marginBottom: 12,

    flexDirection: 'row',

    alignItems: 'center',

    borderWidth: 1,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.05,

    shadowRadius: 5,

    elevation: 2,
  },

  actionIcon: {
    width: 48,
    height: 48,

    borderRadius: 14,

    justifyContent: 'center',
    alignItems: 'center',
  },

  actionEmoji: {
    fontSize: 22,
  },

  actionContent: {
    flex: 1,
    marginLeft: 14,
  },

  actionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },

  actionSubtitle: {
    fontSize: 12,
  },

  arrow: {
    fontSize: 22,
    fontWeight: '600',
  },
});

export default DashboardScreen;
