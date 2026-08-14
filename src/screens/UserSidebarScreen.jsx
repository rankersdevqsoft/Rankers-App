import React, { useState } from 'react';

import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { logOut } from '../redux/Action';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const menuItems = [
  {
    name: 'Profile',
    icon: 'person',
    route: 'ProfileScreen',
  },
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
    icon: 'quiz',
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
    icon: 'bar-chart',
    route: 'ViewScoreScreen',
  },
];

const UserSidebarScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();

  const { theme, isDark, toggleTheme } = useTheme();

  const [logoutModal, setLogoutModal] = useState(false);

  const currentRoute = route?.name;

  const user = {
    name: 'User',
  };

  // ===================================================
  // LOGOUT
  // ===================================================

  const handleConfirmLogout = async () => {
    try {
      setLogoutModal(false);

      await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);

      dispatch(logOut());

      navigation.reset({
        index: 0,

        routes: [
          {
            name: 'Signup',
          },
        ],
      });
    } catch (error) {
      console.log('❌ LOGOUT ERROR:', error);
    }
  };

  // ===================================================
  // NAVIGATION
  // ===================================================

  const handleNavigation = screenName => {
    navigation.navigate(screenName);
  };

  // ===================================================
  // UI
  // ===================================================

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
        },
      ]}
    >
      {/* =================================================
          HEADER
      ================================================= */}

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.brandContainer}>
            <View
              style={[
                styles.brandIcon,
                {
                  backgroundColor: theme.primary,
                },
              ]}
            >
              <Text style={styles.brandIconText}>R</Text>
            </View>

            <View>
              <Text
                style={[
                  styles.logoText,
                  {
                    color: theme.text,
                  },
                ]}
              >
                Rankers
              </Text>

              <Text
                style={[
                  styles.logoSubText,
                  {
                    color: theme.textSecondary,
                  },
                ]}
              >
                NEET Preparation
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.closeButton,
              {
                backgroundColor: isDark ? '#334155' : '#f1f5f9',
              },
            ]}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="close" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* DIVIDER */}

        <View
          style={[
            styles.divider,
            {
              backgroundColor: theme.border,
            },
          ]}
        />
      </View>

      {/* =================================================
          SECTION TITLE
      ================================================= */}

      <Text
        style={[
          styles.sectionTitle,
          {
            color: theme.textSecondary,
          },
        ]}
      >
        MENU
      </Text>

      {/* =================================================
          NAVIGATION
      ================================================= */}

      <ScrollView
        style={styles.navigation}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.navigationContent}
      >
        {menuItems.map((item, index) => {
          const active = currentRoute === item.route;

          return (
            <TouchableOpacity
              key={index}
              activeOpacity={0.8}
              style={[
                styles.menuItem,

                {
                  backgroundColor: active ? theme.primary : 'transparent',
                },

                active && {
                  shadowColor: theme.primary,

                  shadowOffset: {
                    width: 0,
                    height: 4,
                  },

                  shadowOpacity: 0.18,

                  shadowRadius: 8,

                  elevation: 3,
                },
              ]}
              onPress={() => handleNavigation(item.route)}
            >
              {/* ICON */}

              <View
                style={[
                  styles.menuIconContainer,

                  {
                    backgroundColor: active
                      ? 'rgba(255,255,255,0.16)'
                      : theme.surface,
                  },

                  {
                    borderColor: active ? 'transparent' : theme.border,
                  },
                ]}
              >
                <MaterialIcons
                  name={item.icon}
                  size={21}
                  color={active ? '#ffffff' : theme.textSecondary}
                />
              </View>

              {/* LABEL */}

              <Text
                style={[
                  styles.menuLabel,

                  {
                    color: active ? '#ffffff' : theme.text,
                  },

                  active && styles.activeMenuLabel,
                ]}
              >
                {item.name}
              </Text>

              {/* ACTIVE ARROW */}

              {active && <Text style={styles.activeArrow}>›</Text>}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* =================================================
          FOOTER
      ================================================= */}

      <View style={styles.footer}>
        {/* =================================================
            DARK / LIGHT MODE
        ================================================= */}

        <View
          style={[
            styles.themeRow,
            {
              backgroundColor: theme.card,

              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.themeLeft}>
            <View
              style={[
                styles.themeIconContainer,
                {
                  backgroundColor: theme.primaryLight,
                },
              ]}
            >
              <MaterialIcons
                name={isDark ? 'dark-mode' : 'light-mode'}
                size={20}
                color={theme.primary}
              />
            </View>

            <View>
              <MaterialIcons
                name={isDark ? 'dark-mode' : 'light-mode'}
                size={13}
                color={theme.primary}
              />

              <Text
                style={[
                  styles.themeSubtitle,
                  {
                    color: theme.textSecondary,
                  },
                ]}
              >
                {isDark
                  ? 'Dark appearance enabled'
                  : 'Light appearance enabled'}
              </Text>
            </View>
          </View>

          {/* TOGGLE */}

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={toggleTheme}
            style={[
              styles.toggle,

              {
                backgroundColor: isDark ? theme.primary : '#cbd5e1',
              },
            ]}
          >
            <View
              style={[
                styles.toggleCircle,

                {
                  transform: [
                    {
                      translateX: isDark ? 20 : 0,
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.toggleCircleIcon}>
                {isDark ? '🌙' : '☀️'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* =================================================
            SIGN OUT
        ================================================= */}

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            styles.signoutButton,

            {
              backgroundColor: isDark ? 'rgba(239,68,68,0.08)' : '#fff5f5',

              borderColor: isDark ? 'rgba(239,68,68,0.25)' : '#fecaca',
            },
          ]}
          onPress={() => setLogoutModal(true)}
        >
          <View style={styles.signoutIconBox}>
            <MaterialIcons name="logout" size={21} color={theme.danger} />
          </View>

          <Text
            style={[
              styles.signoutText,
              {
                color: theme.danger,
              },
            ]}
          >
            Sign Out
          </Text>
        </TouchableOpacity>
      </View>

      {/* =================================================
          LOGOUT MODAL
      ================================================= */}

      <Modal
        visible={logoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutModal(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            {
              backgroundColor: theme.overlay,
            },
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
            {/* MODAL HEADER */}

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
                  <MaterialIcons name="warning" size={20} color="#f59e0b" />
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

              <TouchableOpacity
                activeOpacity={0.8}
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
              </TouchableOpacity>
            </View>

            {/* MODAL BODY */}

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
                <TouchableOpacity
                  activeOpacity={0.8}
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
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.confirmButton}
                  onPress={handleConfirmLogout}
                >
                  <Text style={styles.confirmText}>Yes, Sign Out</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({
  // =================================================
  // ROOT
  // =================================================

  container: {
    flex: 1,
    paddingHorizontal: 16,
  },

  // =================================================
  // HEADER
  // =================================================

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
    paddingBottom: 10,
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
  // FOOTER
  // =================================================

  footer: {
    paddingTop: 8,
    paddingBottom: 5,
  },

  // =================================================
  // THEME
  // =================================================

  themeRow: {
    minHeight: 70,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },

  themeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  themeIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  themeIcon: {
    fontSize: 18,
  },

  themeTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 3,
  },

  themeSubtitle: {
    fontSize: 10,
    fontWeight: '500',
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
  // SIGN OUT
  // =================================================

  signoutButton: {
    width: '100%',
    minHeight: 49,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  signoutIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 7,
  },

  signoutIcon: {
    fontSize: 20,
    fontWeight: '700',
  },

  signoutText: {
    fontSize: 13,
    fontWeight: '800',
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
});

export default UserSidebarScreen;
