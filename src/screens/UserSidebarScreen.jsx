import React, { useState, useRef, useEffect } from 'react';

import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { httpRequest, logOut } from '../redux/Action';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/GlobalToast';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { trackClick } from '../utils/trackClick';
import { getStoredOrCurrentFCMToken, deleteFCMToken } from '../services/firebase';
import { navigationRef } from '../navigation/navigationRef';
import {
  AnimatedScreen,
  SlideInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
  useReducedMotion,
} from '../animations';


const studyItems = [
  {
    name: 'Dashboard',
    icon: 'dashboard',
    route: 'Dashboard',
  },
  {
    name: 'Qbank',
    icon: 'menu-book',
    route: 'ComingSoonScreen',
  },
  {
    name: 'Test Series',
    icon: 'fact-check',
    route: 'ComingSoonScreen',
  },
  {
    name: 'PYQ',
    icon: 'description',
    route: 'PYQ',
  },
  {
    name: 'Courses',
    icon: 'play-circle-outline',
    route: 'ComingSoonScreen',
  },
  {
    name: 'View Score',
    icon: 'leaderboard',
    route: 'ViewScoreScreen',
  },
  {
    name: 'Saved Questions',
    icon: 'bookmark',
    route: 'SavedQuestionsScreen',
  },
];

const UserSidebarScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();

  const { theme, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const reduceMotion = useReducedMotion();

  const userGetMeResponse = useSelector(
    (state) => state.apiReducer.userGetMe?.response,
  );
  const authUser = useSelector((state) => state.apiReducer.user);
  const userData = userGetMeResponse?.data || authUser || {};
  const [storedEmail, setStoredEmail] = useState('');

  const [logoutModal, setLogoutModal] = useState(false);
  const [modalRendered, setModalRendered] = useState(false);
  const [showAccountChoiceModal, setShowAccountChoiceModal] = useState(false);
  const [accountActionModal, setAccountActionModal] = useState(null); // null | 'deactivate' | 'delete'
  const [isAccountActionLoading, setIsAccountActionLoading] = useState(false);
  const modalAnim = useRef(new Animated.Value(0)).current;
  const toggleAnim = useRef(new Animated.Value(isDark ? 20 : 0)).current;
  const logoutInProgress = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem('userEmail')
      .then((val) => {
        if (val) setStoredEmail(val);
      })
      .catch(() => {});

    if (!userGetMeResponse?.data) {
      dispatch(httpRequest({ key: API_END_POINTS.userGetMe.KEY, silent: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      toggleAnim.setValue(isDark ? 20 : 0);
      return;
    }
    Animated.spring(toggleAnim, {
      toValue: isDark ? 20 : 0,
      tension: 100,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [isDark, toggleAnim, reduceMotion]);

  useEffect(() => {
    if (logoutModal) {
      setModalRendered(true);
      if (reduceMotion) {
        modalAnim.setValue(1);
      } else {
        modalAnim.setValue(0);
        Animated.timing(modalAnim, {
          toValue: 1,
          duration: ANIMATION_CONFIG.duration.quick,
          easing: ANIMATION_CONFIG.easing.easeOut,
          useNativeDriver: true,
        }).start();
      }
    } else {
      if (reduceMotion) {
        modalAnim.setValue(0);
        setModalRendered(false);
      } else {
        Animated.timing(modalAnim, {
          toValue: 0,
          duration: ANIMATION_CONFIG.duration.instant,
          easing: ANIMATION_CONFIG.easing.accelerate,
          useNativeDriver: true,
        }).start(() => {
          setModalRendered(false);
        });
      }
    }
  }, [logoutModal, modalAnim, reduceMotion]);

  const currentRoute = route?.name;
  const displayName = userData?.name?.trim() || 'Student';
  const displayEmail = userData?.email || storedEmail || 'NEET Aspirant';
  const displayStream = Array.isArray(userData?.stream)
    ? userData.stream.join(', ')
    : userData?.stream || '';
  const avatarLetter = displayName.charAt(0).toUpperCase();


  const performLocalCleanup = async () => {
    try {
      dispatch({ type: 'SOCKET_DISCONNECT' });
    } catch (e) {}

    // 1. Invalidate FCM token on device so next login generates fresh token
    try {
      await deleteFCMToken();
    } catch (e) {
      console.log('Error invalidating FCM token on device:', e);
    }

    // 2. Clear local storage: auth token, stored FCM token, user data
    const keysToRemove = [
      'accessToken',
      'refreshToken',
      'userData',
      'fcmToken',
      'userEmail',
    ];
    for (const key of keysToRemove) {
      try {
        await AsyncStorage.removeItem(key);
      } catch (e) {
        console.log(`Error removing ${key} on logout:`, e);
      }
    }

    // 3. Reset redux state (and trigger socket disconnect)
    dispatch(logOut());

    // 4. Reset navigation to Login screen so user cannot go back
    if (navigationRef.isReady()) {
      navigationRef.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } else {
      const parentNav = navigation.getParent();
      if (parentNav) {
        parentNav.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      }
    }
  };

  const handleConfirmAccountAction = async () => {
    if (isAccountActionLoading || !accountActionModal) return;
    const isDeleteAction = accountActionModal === 'delete';
    setIsAccountActionLoading(true);

    let fcmToken = null;
    try {
      fcmToken = await getStoredOrCurrentFCMToken();
    } catch (e) {}

    dispatch(
      httpRequest({
        key: isDeleteAction
          ? API_END_POINTS.deleteMyAccount.KEY
          : API_END_POINTS.deactivateMyAccount.KEY,
        data: fcmToken ? { fcmToken } : {},
        onSuccess: async () => {
          setIsAccountActionLoading(false);
          setAccountActionModal(null);
          toast.success(
            isDeleteAction
              ? 'Account deleted. Contact admin if you wish to reactivate it.'
              : 'Account deactivated. Log in within 30 days to reactivate.',
          );
          await performLocalCleanup();
        },
        onError: (err) => {
          setIsAccountActionLoading(false);
          const msg =
            err?.message ||
            err?.data?.message ||
            `Unable to ${isDeleteAction ? 'delete' : 'deactivate'} account.`;
          toast.error(msg);
        },
      }),
    );
  };

  const handleConfirmLogout = async () => {
    if (logoutInProgress.current) return;
    logoutInProgress.current = true;

    setLogoutModal(false);

    let isCleanedUp = false;
    const cleanupOnce = async () => {
      if (isCleanedUp) return;
      isCleanedUp = true;
      await performLocalCleanup();
      logoutInProgress.current = false;
    };

    // Safety timeout: if device is offline or request hangs, force cleanup after 4s
    const safetyTimeout = setTimeout(() => {
      console.log('Logout safety timeout reached; proceeding with local cleanup');
      cleanupOnce();
    }, 4000);

    try {
      // Fetch device's current FCM token (from storage or getToken)
      const fcmToken = await getStoredOrCurrentFCMToken();
      console.log('📱 FCM TOKEN FOR LOGOUT:', fcmToken);

      dispatch(
        httpRequest({
          key: API_END_POINTS.userLogout.KEY,
          data: fcmToken ? { fcmToken } : {},
          onSuccess: async () => {
            clearTimeout(safetyTimeout);
            await cleanupOnce();
          },
          onError: async (error) => {
            console.log('❌ LOGOUT API ERROR:', error);
            clearTimeout(safetyTimeout);
            await cleanupOnce();
          },
        }),
      );
    } catch (error) {
      console.log('❌ LOGOUT ERROR:', error);
      clearTimeout(safetyTimeout);
      await cleanupOnce();
    }
  };

  const handleNavigation = (screenName, itemName) => {
    trackClick(itemName);
    navigation.navigate(screenName);
  };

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
        {/* CLEAN ACCOUNT HEADER */}
        <SlideInView from="top" distance={10} duration={300}>
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View style={styles.brandContainer}>
                <View
                  style={[
                    styles.brandIcon,
                    { backgroundColor: theme.primary },
                  ]}
                >
                  <Text style={styles.brandIconText}>R</Text>
                </View>
                <View>
                  <Text style={[styles.logoText, { color: theme.text }]}>
                    Account
                  </Text>
                  <Text style={[styles.logoSubText, { color: theme.textSecondary }]}>
                    Rankers NEET Preparation
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </SlideInView>

        <ScrollView
          style={styles.navigation}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.navigationContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 124 },
          ]}
        >
          {/* TOP USER PROFILE CARD */}
          <SlideInView
            from="bottom"
            distance={12}
            delay={50}
            duration={ANIMATION_CONFIG.duration.normal}
          >
            <AnimatedPressable
              scaleTo={0.98}
              onPress={() => handleNavigation('ProfileScreen', 'Profile')}
              style={[
                styles.profileHeroCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              {userData?.profileImage ? (
                <Image
                  source={{ uri: userData.profileImage }}
                  style={styles.profileHeroAvatarImg}
                />
              ) : (
                <View
                  style={[
                    styles.profileHeroAvatar,
                    { backgroundColor: theme.primary },
                  ]}
                >
                  <Text style={styles.profileHeroAvatarText}>
                    {avatarLetter}
                  </Text>
                </View>
              )}

              <View style={styles.profileHeroInfo}>
                <Text
                  numberOfLines={1}
                  style={[styles.profileHeroName, { color: theme.text }]}
                >
                  {displayName}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.profileHeroEmail,
                    { color: theme.textSecondary },
                  ]}
                >
                  {displayEmail}
                </Text>
                {Boolean(displayStream) && (
                  <View
                    style={[
                      styles.profileStreamPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(56, 189, 248, 0.14)'
                          : theme.primaryLight,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.profileStreamText,
                        { color: theme.primary },
                      ]}
                    >
                      {displayStream}
                    </Text>
                  </View>
                )}
              </View>

              <View
                style={[
                  styles.profileEditChip,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.profileEditText, { color: theme.primary }]}>
                  Profile
                </Text>
                <MaterialIcons
                  name="chevron-right"
                  size={16}
                  color={theme.primary}
                />
              </View>
            </AnimatedPressable>
          </SlideInView>

          {/* SECTION 1: STUDY & PRACTICE */}
          <SlideInView from="bottom" distance={12} delay={100}>
            <Text
              style={[
                styles.settingsSectionLabel,
                { color: theme.textSecondary, marginTop: 18 },
              ]}
            >
              STUDY & PRACTICE
            </Text>

            <View
              style={[
                styles.settingsGroupCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              {studyItems.map((item, index) => {
                const active = currentRoute === item.route;
                const isLast = index === studyItems.length - 1;
                return (
                  <SlideInView
                    key={item.name}
                    from="left"
                    distance={10}
                    delay={120 + index * 35}
                    duration={ANIMATION_CONFIG.duration.quick}
                  >
                    <AnimatedPressable
                      scaleTo={0.99}
                      style={[
                        styles.compactRow,
                        active && {
                          backgroundColor: isDark
                            ? 'rgba(56, 189, 248, 0.10)'
                            : 'rgba(14, 165, 233, 0.06)',
                        },
                      ]}
                      onPress={() => handleNavigation(item.route, item.name)}
                    >
                      <View
                        style={[
                          styles.settingsRowIconBox,
                          {
                            backgroundColor: active
                              ? theme.primary
                              : isDark
                              ? 'rgba(148, 163, 184, 0.12)'
                              : theme.surface,
                          },
                        ]}
                      >
                        <MaterialIcons
                          name={item.icon}
                          size={19}
                          color={active ? '#ffffff' : theme.textSecondary}
                        />
                      </View>

                      <Text
                        style={[
                          styles.settingsRowTitle,
                          styles.flexTitle,
                          {
                            color: active ? theme.primary : theme.text,
                          },
                        ]}
                      >
                        {item.name}
                      </Text>

                      <MaterialIcons
                        name="chevron-right"
                        size={20}
                        color={active ? theme.primary : theme.textSecondary}
                      />
                    </AnimatedPressable>

                    {!isLast && (
                      <View
                        style={[
                          styles.settingsGroupDivider,
                          { backgroundColor: theme.border },
                        ]}
                      />
                    )}
                  </SlideInView>
                );
              })}
            </View>
          </SlideInView>

          {/* SECTION 2: PREFERENCES & SUPPORT */}
          <SlideInView from="bottom" distance={12} delay={280}>
            <Text
              style={[
                styles.settingsSectionLabel,
                { color: theme.textSecondary, marginTop: 18 },
              ]}
            >
              PREFERENCES & SUPPORT
            </Text>

            <View
              style={[
                styles.settingsGroupCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <AnimatedPressable
                scaleTo={0.99}
                style={styles.settingsRow}
                onPress={() =>
                  handleNavigation('SupportChatScreen', 'Help & Support')
                }
              >
                <View
                  style={[
                    styles.settingsRowIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#d1fae5',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="support-agent"
                    size={19}
                    color="#10b981"
                  />
                </View>

                <View style={styles.settingsRowTextCol}>
                  <Text style={[styles.settingsRowTitle, { color: theme.text }]}>
                    Help & Support
                  </Text>
                  <Text
                    style={[
                      styles.settingsRowSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Chat with support or raise a ticket
                  </Text>
                </View>

                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={theme.textSecondary}
                />
              </AnimatedPressable>

              <View
                style={[
                  styles.settingsGroupDivider,
                  { backgroundColor: theme.border },
                ]}
              />

              <View style={styles.settingsRow}>
                <View
                  style={[
                    styles.settingsRowIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(56, 189, 248, 0.14)'
                        : theme.primaryLight,
                    },
                  ]}
                >
                  <MaterialIcons
                    name={isDark ? 'dark-mode' : 'light-mode'}
                    size={19}
                    color={theme.primary}
                  />
                </View>

                <View style={styles.settingsRowTextCol}>
                  <Text style={[styles.settingsRowTitle, { color: theme.text }]}>
                    {isDark ? 'Dark Mode' : 'Light Mode'}
                  </Text>
                  <Text
                    style={[
                      styles.settingsRowSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {isDark ? 'Dark appearance active' : 'Light appearance active'}
                  </Text>
                </View>

                <AnimatedPressable
                  scaleTo={0.94}
                  onPress={toggleTheme}
                  style={[
                    styles.toggle,
                    {
                      backgroundColor: isDark ? theme.primary : '#cbd5e1',
                    },
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.toggleCircle,
                      {
                        transform: [{ translateX: toggleAnim }],
                      },
                    ]}
                  >
                    <Text style={styles.toggleCircleIcon}>
                      {isDark ? '🌙' : '☀️'}
                    </Text>
                  </Animated.View>
                </AnimatedPressable>
              </View>
            </View>
          </SlideInView>

          {/* SECTION 3: ACCOUNT */}
          <SlideInView from="bottom" distance={12} delay={340}>
            <Text
              style={[
                styles.settingsSectionLabel,
                { color: theme.textSecondary, marginTop: 18 },
              ]}
            >
              ACCOUNT
            </Text>

            <View
              style={[
                styles.settingsGroupCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <AnimatedPressable
                scaleTo={0.99}
                style={styles.settingsRow}
                onPress={() => {
                  trackClick('Manage Account');
                  setShowAccountChoiceModal(true);
                }}
              >
                <View
                  style={[
                    styles.settingsRowIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(245, 158, 11, 0.14)'
                        : '#fef3c7',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="manage-accounts"
                    size={19}
                    color="#d97706"
                  />
                </View>

                <View style={styles.settingsRowTextCol}>
                  <Text style={[styles.settingsRowTitle, { color: theme.text }]}>
                    Manage Account
                  </Text>
                  <Text
                    style={[
                      styles.settingsRowSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Deactivate or delete your account
                  </Text>
                </View>

                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={theme.textSecondary}
                />
              </AnimatedPressable>

              <View
                style={[
                  styles.settingsGroupDivider,
                  { backgroundColor: theme.border },
                ]}
              />

              <AnimatedPressable
                scaleTo={0.99}
                style={styles.settingsRow}
                onPress={() => {
                  trackClick('Sign Out');
                  setLogoutModal(true);
                }}
              >
                <View
                  style={[
                    styles.settingsRowIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.14)'
                        : '#fee2e2',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="logout"
                    size={19}
                    color={theme.danger}
                  />
                </View>

                <View style={styles.settingsRowTextCol}>
                  <Text style={[styles.settingsRowTitle, { color: theme.danger }]}>
                    Sign Out
                  </Text>
                  <Text
                    style={[
                      styles.settingsRowSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Log out of this device
                  </Text>
                </View>

                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={theme.textSecondary}
                />
              </AnimatedPressable>
            </View>
          </SlideInView>
        </ScrollView>

        <Modal
          visible={modalRendered}
          transparent
          animationType="none"
          onRequestClose={() => setLogoutModal(false)}
        >
          <Animated.View
            style={[
              styles.modalOverlay,
              {
                backgroundColor: theme.overlay,
                opacity: modalAnim,
              },
            ]}
          >
            <Animated.View
              style={[
                styles.modalBox,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  transform: [
                    {
                      scale: reduceMotion
                        ? 1
                        : modalAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.95, 1],
                          }),
                    },
                  ],
                  opacity: modalAnim,
                },
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  {
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <View style={styles.modalTitleRow}>
                  <View style={styles.warningIcon}>
                    <MaterialIcons
                      name="warning"
                      size={20}
                      color="#f59e0b"
                    />
                  </View>

                  <Text
                    style={[
                      styles.modalTitle,
                      {
                        color: theme.text,
                      },
                    ]}
                  >
                    Confirm Sign Out
                  </Text>
                </View>

                <AnimatedPressable
                  scaleTo={0.9}
                  style={[
                    styles.modalClose,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setLogoutModal(false)}
                >
                  <MaterialIcons
                    name="close"
                    size={18}
                    color={theme.textSecondary}
                  />
                </AnimatedPressable>
              </View>

              <View style={styles.modalBody}>
                <Text
                  style={[
                    styles.modalText,
                    {
                      color: theme.textSecondary,
                    },
                  ]}
                >
                  Are you sure you want to sign out of your Rankers account?
                </Text>

                <View
                  style={[
                    styles.modalActions,
                    {
                      borderTopColor: theme.border,
                    },
                  ]}
                >
                  <AnimatedPressable
                    scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                    style={[
                      styles.cancelButton,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => setLogoutModal(false)}
                  >
                    <Text
                      style={[
                        styles.cancelText,
                        {
                          color: theme.text,
                        },
                      ]}
                    >
                      Cancel
                    </Text>
                  </AnimatedPressable>

                  <AnimatedPressable
                    scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                    style={styles.confirmButton}
                    onPress={handleConfirmLogout}
                  >
                    <Text style={styles.confirmText}>
                      Yes, Sign Out
                    </Text>
                  </AnimatedPressable>
                </View>
              </View>
            </Animated.View>
          </Animated.View>
        </Modal>
        {/* STEP 1: MANAGE ACCOUNT BOTTOM SHEET */}
        <Modal
          visible={showAccountChoiceModal}
          transparent
          animationType="slide"
          statusBarTranslucent
          onRequestClose={() => setShowAccountChoiceModal(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setShowAccountChoiceModal(false)}
            style={[styles.sheetOverlay, { backgroundColor: theme.overlay }]}
          >
            <View
              onStartShouldSetResponder={() => true}
              style={[
                styles.sheetContainer,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  paddingBottom: Math.max(insets.bottom, 18) + 8,
                },
              ]}
            >
              <View
                style={[styles.sheetHandle, { backgroundColor: theme.border }]}
              />

              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                Manage Account
              </Text>
              <Text
                style={[styles.sheetSubtitle, { color: theme.textSecondary }]}
              >
                Choose whether you want to temporarily deactivate your account or mark it deleted.
              </Text>

              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.choiceOptionCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.10)'
                      : '#fffbeb',
                    borderColor: isDark
                      ? 'rgba(245, 158, 11, 0.30)'
                      : '#fde68a',
                  },
                ]}
                onPress={() => {
                  setShowAccountChoiceModal(false);
                  setAccountActionModal('deactivate');
                }}
              >
                <View
                  style={[
                    styles.choiceIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(245, 158, 11, 0.18)'
                        : '#fef3c7',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="pause-circle-outline"
                    size={21}
                    color="#d97706"
                  />
                </View>
                <View style={styles.choiceTextCol}>
                  <Text style={[styles.choiceTitle, { color: theme.text }]}>
                    Deactivate Account
                  </Text>
                  <Text
                    style={[
                      styles.choiceSubtext,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Pause for 30 days. Log back in within 30 days to reactivate.
                  </Text>
                </View>
                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color="#d97706"
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.choiceOptionCard,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.10)'
                      : '#fef2f2',
                    borderColor: isDark
                      ? 'rgba(239, 68, 68, 0.30)'
                      : '#fecaca',
                    marginTop: 10,
                  },
                ]}
                onPress={() => {
                  setShowAccountChoiceModal(false);
                  setAccountActionModal('delete');
                }}
              >
                <View
                  style={[
                    styles.choiceIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.18)'
                        : '#fee2e2',
                    },
                  ]}
                >
                  <MaterialIcons
                    name="delete-forever"
                    size={21}
                    color={theme.danger}
                  />
                </View>
                <View style={styles.choiceTextCol}>
                  <Text style={[styles.choiceTitle, { color: theme.danger }]}>
                    Delete Account
                  </Text>
                  <Text
                    style={[
                      styles.choiceSubtext,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Marks account deleted. Contact admin to reactivate later.
                  </Text>
                </View>
                <MaterialIcons
                  name="chevron-right"
                  size={20}
                  color={theme.danger}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowAccountChoiceModal(false)}
                style={[
                  styles.sheetCancelBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.sheetCancelText, { color: theme.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* STEP 2: DEACTIVATE / DELETE CONFIRMATION MODAL */}
        <Modal
          visible={Boolean(accountActionModal)}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => {
            if (!isAccountActionLoading) setAccountActionModal(null);
          }}
        >
          <View
            style={[
              styles.modalOverlay,
              { backgroundColor: theme.overlay },
            ]}
          >
            <View
              style={[
                styles.modalBox,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: theme.border },
                ]}
              >
                <View style={styles.modalTitleRow}>
                  <View
                    style={[
                      styles.warningIcon,
                      {
                        backgroundColor:
                          accountActionModal === 'delete'
                            ? 'rgba(239,68,68,0.15)'
                            : 'rgba(245,158,11,0.15)',
                      },
                    ]}
                  >
                    <MaterialIcons
                      name={
                        accountActionModal === 'delete'
                          ? 'delete-forever'
                          : 'pause-circle-filled'
                      }
                      size={20}
                      color={
                        accountActionModal === 'delete'
                          ? theme.danger
                          : '#f59e0b'
                      }
                    />
                  </View>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>
                    {accountActionModal === 'delete'
                      ? 'Confirm Delete Account'
                      : 'Confirm Deactivate Account'}
                  </Text>
                </View>

                <AnimatedPressable
                  scaleTo={0.9}
                  style={[
                    styles.modalClose,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => {
                    if (!isAccountActionLoading) setAccountActionModal(null);
                  }}
                >
                  <MaterialIcons
                    name="close"
                    size={18}
                    color={theme.textSecondary}
                  />
                </AnimatedPressable>
              </View>

              <View style={styles.modalBody}>
                <Text
                  style={[styles.modalText, { color: theme.textSecondary }]}
                >
                  {accountActionModal === 'delete'
                    ? 'Your account will be marked as deleted and you will be signed out immediately. If you try to log in again, you will need to contact the admin to reactivate it.'
                    : 'Your account will be temporarily deactivated. Log back in within 30 days to reactivate it anytime. If there is no login for 30 days, your account will be marked as deleted.'}
                </Text>

                <View
                  style={[
                    styles.modalActions,
                    { borderTopColor: theme.border },
                  ]}
                >
                  <AnimatedPressable
                    scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                    style={[
                      styles.cancelButton,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => {
                      if (!isAccountActionLoading) setAccountActionModal(null);
                    }}
                  >
                    <Text style={[styles.cancelText, { color: theme.text }]}>
                      Cancel
                    </Text>
                  </AnimatedPressable>

                  <AnimatedPressable
                    scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                    style={[
                      styles.confirmButton,
                      {
                        backgroundColor:
                          accountActionModal === 'delete'
                            ? '#ef4444'
                            : '#d97706',
                        opacity: isAccountActionLoading ? 0.65 : 1,
                      },
                    ]}
                    onPress={handleConfirmAccountAction}
                  >
                    {isAccountActionLoading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.confirmText}>
                        {accountActionModal === 'delete'
                          ? 'Yes, Delete'
                          : 'Yes, Deactivate'}
                      </Text>
                    )}
                  </AnimatedPressable>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      </AnimatedScreen>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({

  container: {
    flex: 1,
    paddingHorizontal: 16,
  },

  header: {
    paddingTop: 6,
    marginBottom: 4,
  },

  headerTop: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  brandIconText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '900',
  },

  logoText: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },

  logoSubText: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  closeText: {
    fontSize: 17,
    fontWeight: '700',
  },

  divider: {
    height: 1,
    opacity: 0.7,
    marginVertical: 10,
  },

  // =================================================
  // PROFILE CARD
  // =================================================

  profileCard: {
    minHeight: 78,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '900',
  },

  profileInfo: {
    flex: 1,
    marginLeft: 12,
  },

  profileName: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },

  profileSubText: {
    fontSize: 11,
    fontWeight: '500',
  },

  profileArrowBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileArrow: {
    fontSize: 23,
    lineHeight: 25,
    fontWeight: '500',
  },

  // =================================================
  // SECTION
  // =================================================

  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 12,
    marginBottom: 7,
    paddingLeft: 3,
  },

  // =================================================
  // NAVIGATION
  // =================================================

  navigation: {
    flex: 1,
  },

  navigationContent: {
    paddingTop: 2,
    paddingBottom: 120,
  },

  menuItem: {
    width: '100%',
    minHeight: 51,
    borderRadius: 13,
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },

  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  menuIcon: {
    fontSize: 17,
  },

  menuLabel: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '600',
  },

  activeMenuLabel: {
    fontWeight: '800',
  },

  activeArrow: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '300',
    marginRight: 5,
  },

  // =================================================
  // SETTINGS GROUPED FOOTER (PREFERENCES & ACCOUNT)
  // =================================================

  footer: {
    paddingTop: 14,
    paddingBottom: 8,
  },

  settingsSectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
    paddingLeft: 4,
  },

  settingsGroupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },

  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 12,
    minHeight: 58,
  },

  settingsRowIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  settingsRowTextCol: {
    flex: 1,
    marginRight: 8,
  },

  settingsRowTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },

  settingsRowSubtitle: {
    fontSize: 11,
    marginTop: 1.5,
    fontWeight: '500',
  },

  settingsGroupDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 61,
  },

  // =================================================
  // TOGGLE
  // =================================================

  toggle: {
    width: 50,
    height: 29,
    borderRadius: 16,
    padding: 3,
    justifyContent: 'center',
  },

  toggleCircle: {
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',

    elevation: 3,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 1,
    },

    shadowOpacity: 0.15,

    shadowRadius: 2,
  },

  toggleCircleIcon: {
    fontSize: 11,
  },

  // =================================================
  // MODAL
  // =================================================

  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },

  modalBox: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 8,
    },

    shadowOpacity: 0.2,

    shadowRadius: 20,

    elevation: 12,
  },

  modalHeader: {
    minHeight: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },

  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  warningIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(245,158,11,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  warningIconText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#f59e0b',
  },

  modalTitle: {
    fontSize: 15,
    fontWeight: '900',
  },

  modalClose: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalCloseText: {
    fontSize: 14,
    fontWeight: '700',
  },

  modalBody: {
    padding: 18,
  },

  modalText: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '500',
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    gap: 10,
  },

  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 17,
    borderRadius: 9,
    borderWidth: 1,
  },

  cancelText: {
    fontSize: 12,
    fontWeight: '700',
  },

  confirmButton: {
    paddingVertical: 10,
    paddingHorizontal: 17,
    borderRadius: 9,
    backgroundColor: '#ef4444',
  },

  confirmText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },

  choiceOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
  },

  choiceIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  choiceTextCol: {
    flex: 1,
    marginRight: 6,
  },

  choiceTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },

  choiceSubtext: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },

  // =================================================
  // TOP PROFILE HERO CARD & COMPACT STUDY ROWS
  // =================================================

  profileHeroCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },

  profileHeroAvatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileHeroAvatarImg: {
    width: 50,
    height: 50,
    borderRadius: 16,
  },

  profileHeroAvatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },

  profileHeroInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },

  profileHeroName: {
    fontSize: 15.5,
    fontWeight: '800',
  },

  profileHeroEmail: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },

  profileStreamPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    marginTop: 5,
  },

  profileStreamText: {
    fontSize: 10.5,
    fontWeight: '700',
  },

  profileEditChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
    gap: 2,
  },

  profileEditText: {
    fontSize: 11.5,
    fontWeight: '700',
  },

  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 10,
    minHeight: 52,
  },

  flexTitle: {
    flex: 1,
  },

  // =================================================
  // MANAGE ACCOUNT BOTTOM SHEET
  // =================================================

  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },

  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
  },

  sheetHandle: {
    width: 42,
    height: 4.5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 14,
  },

  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },

  sheetSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 16,
  },

  sheetCancelBtn: {
    marginTop: 14,
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sheetCancelText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});

export default UserSidebarScreen;
