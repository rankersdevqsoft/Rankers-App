import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
} from 'react-native';

import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AnimatedScreen,
  SlideInView,
  ScaleInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
  useReducedMotion,
} from '../animations';

const ComingSoonScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const reduceMotion = useReducedMotion();

  // Floating rocket animation
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) return;

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -8,
          duration: 1800,
          easing: ANIMATION_CONFIG.easing.easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: ANIMATION_CONFIG.easing.easeOut,
          useNativeDriver: true,
        }),
      ])
    );

    floatLoop.start();

    return () => {
      floatLoop.stop();
    };
  }, [floatAnim, reduceMotion]);

  const features = [
    {
      icon: 'menu-book',
      title: 'Qbank',
      description: 'Practice thousands of high-quality questions.',
    },
    {
      icon: 'quiz',
      title: 'Test Series',
      description: 'Take mock tests and improve your preparation.',
    },
    {
      icon: 'play-circle-outline',
      title: 'Courses',
      description: 'Access structured courses and learning content.',
    },
  ];

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        {
          backgroundColor: theme.background,
        },
      ]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.background}
      />

      <AnimatedScreen>
        {/* HEADER */}
        <View style={styles.header}>
          <AnimatedPressable
            scaleTo={0.92}
            onPress={() => navigation.goBack()}
            style={[
              styles.backButton,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <MaterialIcons name="arrow-back" size={21} color={theme.text} />
          </AnimatedPressable>

          <Text
            style={[
              styles.headerTitle,
              {
                color: theme.text,
              },
            ]}
          >
            Coming Soon
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        {/* MAIN CONTENT */}
        <View style={styles.container}>
          {/* ROCKET ICON */}
          <ScaleInView duration={380}>
            <Animated.View
              style={[
                styles.iconOuter,
                {
                  backgroundColor: theme.primaryLight,
                  transform: [
                    {
                      translateY: floatAnim,
                    },
                  ],
                },
              ]}
            >
              <View
                style={[
                  styles.iconInner,
                  {
                    backgroundColor: theme.primary,
                  },
                ]}
              >
                <MaterialIcons name="rocket-launch" size={48} color="#ffffff" />
              </View>

              {/* Small Decorative Icons */}
              <View
                style={[
                  styles.dot,
                  styles.dotOne,
                  {
                    backgroundColor: theme.primary,
                  },
                ]}
              />

              <View
                style={[
                  styles.dot,
                  styles.dotTwo,
                  {
                    backgroundColor: theme.primary,
                  },
                ]}
              />

              <MaterialIcons
                name="auto-awesome"
                size={20}
                color={theme.primary}
                style={styles.sparkle}
              />
            </Animated.View>
          </ScaleInView>

          {/* TITLE */}
          <SlideInView from="bottom" distance={12} delay={80}>
            <Text
              style={[
                styles.title,
                {
                  color: theme.text,
                },
              ]}
            >
              Something Great
            </Text>

            <Text
              style={[
                styles.titleHighlight,
                {
                  color: theme.primary,
                },
              ]}
            >
              Is Coming Soon!
            </Text>

            {/* DESCRIPTION */}
            <Text
              style={[
                styles.description,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              We are working hard behind the scenes to bring you exciting new
              features and an even better experience.
            </Text>
          </SlideInView>

          {/* SECTION TITLE */}
          <SlideInView from="bottom" distance={10} delay={140} style={styles.sectionHeaderWrapper}>
            <View style={styles.sectionHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color: theme.text,
                  },
                ]}
              >
                What’s Coming
              </Text>

              <View
                style={[
                  styles.sectionLine,
                  {
                    backgroundColor: theme.border,
                  },
                ]}
              />
            </View>
          </SlideInView>

          {/* FEATURE CARDS */}
          <View style={styles.featuresContainer}>
            {features.map((feature, index) => (
              <SlideInView
                key={index}
                from="bottom"
                distance={12}
                delay={200 + index * 60}
              >
                <AnimatedPressable
                  scaleTo={0.98}
                  style={[
                    styles.featureCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  {/* ICON */}
                  <View
                    style={[
                      styles.featureIcon,
                      {
                        backgroundColor: theme.primaryLight,
                      },
                    ]}
                  >
                    <MaterialIcons
                      name={feature.icon}
                      size={22}
                      color={theme.primary}
                    />
                  </View>

                  {/* CONTENT */}
                  <View style={styles.featureContent}>
                    <Text
                      style={[
                        styles.featureTitle,
                        {
                          color: theme.text,
                        },
                      ]}
                    >
                      {feature.title}
                    </Text>

                    <Text
                      style={[
                        styles.featureDescription,
                        {
                          color: theme.textSecondary,
                        },
                      ]}
                    >
                      {feature.description}
                    </Text>
                  </View>

                  {/* ARROW */}
                  <MaterialIcons
                    name="chevron-right"
                    size={20}
                    color={theme.textSecondary}
                  />
                </AnimatedPressable>
              </SlideInView>
            ))}
          </View>

          {/* FOOTER */}
          <View style={styles.footer}>
            <MaterialIcons
              name="schedule"
              size={17}
              color={theme.textSecondary}
            />

            <Text
              style={[
                styles.footerText,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Stay tuned for something awesome!
            </Text>
          </View>
        </View>
      </AnimatedScreen>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  header: {
    height: 58,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  backButton: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },

  headerSpacer: {
    width: 38,
  },

  container: {
    flex: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    paddingTop: 22,
  },

  iconOuter: {
    width: 145,
    height: 145,
    borderRadius: 73,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 25,
  },

  iconInner: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dot: {
    position: 'absolute',
    borderRadius: 50,
  },

  dotOne: {
    width: 8,
    height: 8,
    top: 18,
    right: 18,
  },

  dotTwo: {
    width: 6,
    height: 6,
    bottom: 25,
    left: 20,
  },

  sparkle: {
    position: 'absolute',
    top: 29,
    left: 20,
  },

  title: {
    fontSize: 27,
    fontWeight: '900',
    textAlign: 'center',
  },

  titleHighlight: {
    fontSize: 27,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
  },

  description: {
    maxWidth: 340,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 13,
    marginBottom: 27,
  },

  sectionHeaderWrapper: {
    width: '100%',
  },

  sectionHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 11,
  },

  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginRight: 12,
  },

  sectionLine: {
    flex: 1,
    height: 1,
  },

  featuresContainer: {
    width: '100%',
    gap: 9,
  },

  featureCard: {
    width: '100%',
    minHeight: 72,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },

  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  featureContent: {
    flex: 1,
    paddingRight: 8,
  },

  featureTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 3,
  },

  featureDescription: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '500',
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },

  footerText: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 6,
  },
});

export default ComingSoonScreen;
