import React, { useState, useEffect, useCallback, useRef } from 'react';

import {
  Animated,
  StyleSheet,
  Text,
  View,
  ScrollView,
} from 'react-native';

import { useDispatch } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { httpRequest } from '../redux/Action';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { getSocket } from '../socket/socketManager';
import {
  AnimatedScreen,
  SlideInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
  useReducedMotion,
} from '../animations';

const DashboardScreen = ({ navigation }) => {
  // =====================================================
  // THEME
  // =====================================================

  const { theme } = useTheme();
  const dispatch = useDispatch();
  const reduceMotion = useReducedMotion();

  const [unreadCount, setUnreadCount] = useState(0);

  // Bell badge animation
  const bellScaleAnim = useRef(new Animated.Value(1)).current;

  const triggerBellBounce = useCallback(() => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.timing(bellScaleAnim, {
        toValue: 1.25,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.spring(bellScaleAnim, {
        toValue: 1,
        tension: 140,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, [bellScaleAnim, reduceMotion]);

  // =====================================================
  // UNREAD NOTIFICATION COUNT
  // =====================================================

  const fetchUnreadCount = useCallback(() => {
    dispatch(
      httpRequest({
        key: API_END_POINTS.getUserNotifications.KEY,
        onSuccess: (res) => {
          const count = res?.unreadCount || 0;
          setUnreadCount(count);
          if (count > 0) {
            triggerBellBounce();
          }
        },
        onError: () => {},
      })
    );
  }, [dispatch, triggerBellBounce]);

  // Refresh count every time the user comes back to Dashboard
  useFocusEffect(
    useCallback(() => {
      fetchUnreadCount();
    }, [fetchUnreadCount])
  );

  // Bump the badge instantly when a new notification arrives over the socket
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNewNotification = () => {
      setUnreadCount((prev) => prev + 1);
      triggerBellBounce();
    };

    socket.on('notification:new', handleNewNotification);
    return () => socket.off('notification:new', handleNewNotification);
  }, [triggerBellBounce]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
        },
      ]}
    >
      <AnimatedScreen>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* Header */}
          <SlideInView from="top" distance={12} duration={300}>
            <View style={styles.header}>
              <View>
                <View style={styles.headerGreetingRow}>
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
                    style={styles.greetingHand}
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

              {/* Right Side Actions */}
              <View style={styles.headerActions}>
                {/* Notification Bell */}
                <AnimatedPressable
                  scaleTo={0.92}
                  onPress={() => navigation.navigate('Notifications')}
                  style={[
                    styles.notificationButton,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Animated.View style={{ transform: [{ scale: bellScaleAnim }] }}>
                    <MaterialIcons
                      name="notifications-none"
                      size={27}
                      color={theme.text}
                    />

                    {/* Notification Badge */}
                    {unreadCount > 0 && (
                      <View
                        style={[
                          styles.notificationBadge,
                          {
                            backgroundColor: theme.primary,
                          },
                        ]}
                      >
                        <Text style={styles.notificationBadgeText}>
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Text>
                      </View>
                    )}
                  </Animated.View>
                </AnimatedPressable>

                {/* Profile Circle */}
                <AnimatedPressable
                  scaleTo={0.92}
                  onPress={() => navigation.navigate('Account')}
                  style={[
                    styles.profileCircle,
                    {
                      backgroundColor: theme.primary,
                    },
                  ]}
                >
                  <Text style={styles.profileText}>A</Text>
                </AnimatedPressable>
              </View>
            </View>
          </SlideInView>

          {/* Welcome Card */}
          <SlideInView from="bottom" distance={14} delay={60}>
            <View
              style={[
                styles.welcomeCard,
                {
                  backgroundColor: theme.primary,
                },
              ]}
            >
              <View style={styles.welcomeTitleRow}>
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
                  style={styles.welcomeRocket}
                />
              </View>

              <Text style={styles.welcomeSubtitle}>
                Continue your preparation and improve your performance every day.
              </Text>
            </View>
          </SlideInView>

          {/* Quick Stats Section */}
          <SlideInView from="bottom" distance={12} delay={120}>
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
          </SlideInView>

          {/* Quick Actions Header */}
          <SlideInView from="bottom" distance={12} delay={180}>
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
          </SlideInView>

          {/* PRACTICE PYQ */}
          <SlideInView from="bottom" distance={14} delay={220}>
            <AnimatedPressable
              scaleTo={ANIMATION_CONFIG.scale.cardPressed}
              style={[
                styles.actionCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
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

              <MaterialIcons
                name="arrow-forward"
                size={22}
                color={theme.primary}
              />
            </AnimatedPressable>
          </SlideInView>

          {/* TAKE TEST */}
          <SlideInView from="bottom" distance={14} delay={280}>
            <AnimatedPressable
              scaleTo={ANIMATION_CONFIG.scale.cardPressed}
              style={[
                styles.actionCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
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

              <MaterialIcons
                name="arrow-forward"
                size={22}
                color={theme.primary}
              />
            </AnimatedPressable>
          </SlideInView>

          {/* VIEW PERFORMANCE */}
          <SlideInView from="bottom" distance={14} delay={340}>
            <AnimatedPressable
              scaleTo={ANIMATION_CONFIG.scale.cardPressed}
              style={[
                styles.actionCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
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
            </AnimatedPressable>
          </SlideInView>

          {/* SAVED QUESTIONS */}
          <SlideInView from="bottom" distance={14} delay={400}>
            <AnimatedPressable
              scaleTo={ANIMATION_CONFIG.scale.cardPressed}
              style={[
                styles.actionCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => navigation.navigate('SavedQuestionsScreen')}
            >
              <View
                style={[
                  styles.actionIcon,
                  {
                    backgroundColor: theme.primaryLight,
                  },
                ]}
              >
                <MaterialIcons name="bookmark" size={25} color={theme.primary} />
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
                  Saved Questions
                </Text>

                <Text
                  style={[
                    styles.actionSubtitle,
                    {
                      color: theme.textSecondary,
                    },
                  ]}
                >
                  Review your bookmarked questions
                </Text>
              </View>

              <MaterialIcons name="arrow-forward" size={22} color={theme.primary} />
            </AnimatedPressable>
          </SlideInView>

          {/* APP FOOTER */}
          <SlideInView from="bottom" distance={10} delay={450}>
            <View style={styles.footerContainer}>
              <Text style={[styles.footerBrand, { color: theme.textSecondary }]}>
                Rankers
              </Text>

              <View style={styles.footerTaglineRow}>
                <Text style={[styles.footerTagline, { color: theme.textSecondary }]}>
                  India ka apna education system
                </Text>
                <Text style={styles.footerFlag}> 🇮🇳</Text>
              </View>

              <Text style={[styles.footerVersion, { color: theme.textSecondary }]}>
                App Version 1.0.0 • © 2026
              </Text>
            </View>
          </SlideInView>
        </ScrollView>
      </AnimatedScreen>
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
    paddingBottom: 100,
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

  headerGreetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  greetingHand: {
    marginLeft: 6,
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

  welcomeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  welcomeRocket: {
    marginLeft: 8,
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
    marginTop: 6,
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
    shadowOffset: { width: 0, height: 2 },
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
    shadowOffset: { width: 0, height: 2 },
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

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  notificationButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    position: 'relative',
  },

  notificationBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },

  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },

  footerContainer: {
    alignItems: 'center',
    marginTop: 20,
    paddingVertical: 16,
  },

  footerBrand: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  footerTaglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },

  footerTagline: {
    fontSize: 12,
    fontWeight: '500',
  },

  footerFlag: {
    fontSize: 12,
  },

  footerVersion: {
    fontSize: 11,
    marginTop: 6,
  },
});

export default DashboardScreen;
