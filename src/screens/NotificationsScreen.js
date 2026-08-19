import React, { useState } from 'react';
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

const NotificationsScreen = ({ navigation }) => {
  const { theme } = useTheme();

  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'test',
      title: 'New Test Available',
      message: 'A new NEET Biology test is now available.',
      time: '10 min ago',
      unread: true,
    },
    {
      id: 2,
      type: 'result',
      title: 'Your Result is Ready',
      message: 'Your latest test result is ready to view.',
      time: '2 hours ago',
      unread: true,
    },
    {
      id: 3,
      type: 'pyq',
      title: 'New PYQs Added',
      message: 'New NEET 2025 previous year questions have been added.',
      time: 'Yesterday',
      unread: false,
    },
    {
      id: 4,
      type: 'announcement',
      title: 'Important Announcement',
      message: 'Check out the latest updates from Rankers.',
      time: 'Yesterday',
      unread: false,
    },
  ]);

  // =====================================================
  // MARK ALL AS READ
  // =====================================================

  const handleMarkAllRead = () => {
    setNotifications(prev =>
      prev.map(item => ({
        ...item,
        unread: false,
      })),
    );
  };

  // =====================================================
  // NOTIFICATION CLICK
  // =====================================================

  const handleNotificationPress = id => {
    setNotifications(prev =>
      prev.map(item =>
        item.id === id
          ? {
              ...item,
              unread: false,
            }
          : item,
      ),
    );

    // Yahan baad me notification ke according
    // navigation add kar sakte hain.
  };

  // =====================================================
  // ICON
  // =====================================================

  const getNotificationIcon = type => {
    switch (type) {
      case 'test':
        return 'quiz';

      case 'result':
        return 'emoji-events';

      case 'pyq':
        return 'menu-book';

      case 'announcement':
        return 'campaign';

      default:
        return 'notifications';
    }
  };

  const unreadCount = notifications.filter(
    item => item.unread,
  ).length;

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
        },
      ]}
    >
      {/* =====================================================
          HEADER
      ===================================================== */}

      <View
        style={[
          styles.header,
          {
            borderBottomColor: theme.border,
          },
        ]}
      >
        {/* Back Button */}

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          style={[
            styles.backButton,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
          ]}
        >
          <MaterialIcons
            name="arrow-back"
            size={22}
            color={theme.text}
          />
        </TouchableOpacity>

        {/* Header Title */}

        <View style={styles.headerTitleContainer}>
          <Text
            style={[
              styles.headerTitle,
              {
                color: theme.text,
              },
            ]}
          >
            Notifications
          </Text>

          {unreadCount > 0 && (
            <Text
              style={[
                styles.unreadText,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              {unreadCount} unread
            </Text>
          )}
        </View>

        {/* Mark All Read */}

        {unreadCount > 0 ? (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleMarkAllRead}
            style={styles.markReadButton}
          >
            <MaterialIcons
              name="done-all"
              size={22}
              color={theme.primary}
            />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerPlaceholder} />
        )}
      </View>

      {/* =====================================================
          NOTIFICATIONS
      ===================================================== */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {notifications.length === 0 ? (
          // =====================================================
          // EMPTY STATE
          // =====================================================

          <View style={styles.emptyContainer}>
            <View
              style={[
                styles.emptyIcon,
                {
                  backgroundColor: theme.primaryLight,
                },
              ]}
            >
              <MaterialIcons
                name="notifications-none"
                size={42}
                color={theme.primary}
              />
            </View>

            <Text
              style={[
                styles.emptyTitle,
                {
                  color: theme.text,
                },
              ]}
            >
              You're all caught up!
            </Text>

            <Text
              style={[
                styles.emptySubtitle,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              You don't have any notifications right now.
            </Text>
          </View>
        ) : (
          <>
            {/* TODAY */}

            {notifications.some(
              item => item.time.includes('min') || item.time.includes('hour'),
            ) && (
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color: theme.textSecondary,
                  },
                ]}
              >
                TODAY
              </Text>
            )}

            {notifications
              .filter(
                item =>
                  item.time.includes('min') ||
                  item.time.includes('hour'),
              )
              .map(item => (
                <NotificationCard
                  key={item.id}
                  item={item}
                  theme={theme}
                  icon={getNotificationIcon(item.type)}
                  onPress={() =>
                    handleNotificationPress(item.id)
                  }
                />
              ))}

            {/* EARLIER */}

            {notifications.some(item =>
              item.time.includes('Yesterday'),
            ) && (
              <Text
                style={[
                  styles.sectionTitle,
                  styles.earlierTitle,
                  {
                    color: theme.textSecondary,
                  },
                ]}
              >
                EARLIER
              </Text>
            )}

            {notifications
              .filter(item =>
                item.time.includes('Yesterday'),
              )
              .map(item => (
                <NotificationCard
                  key={item.id}
                  item={item}
                  theme={theme}
                  icon={getNotificationIcon(item.type)}
                  onPress={() =>
                    handleNotificationPress(item.id)
                  }
                />
              ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// =====================================================
// NOTIFICATION CARD
// =====================================================

const NotificationCard = ({
  item,
  theme,
  icon,
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[
        styles.notificationCard,
        {
          backgroundColor: item.unread
            ? theme.primaryLight
            : theme.card,

          borderColor: theme.border,
        },
      ]}
    >
      {/* Icon */}

      <View
        style={[
          styles.notificationIcon,
          {
            backgroundColor: item.unread
              ? theme.primary
              : theme.primaryLight,
          },
        ]}
      >
        <MaterialIcons
          name={icon}
          size={23}
          color={
            item.unread
              ? '#ffffff'
              : theme.primary
          }
        />
      </View>

      {/* Content */}

      <View style={styles.notificationContent}>
        <View style={styles.titleRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.notificationTitle,
              {
                color: theme.text,
                fontWeight: item.unread
                  ? '800'
                  : '700',
              },
            ]}
          >
            {item.title}
          </Text>

          {item.unread && (
            <View
              style={[
                styles.unreadDot,
                {
                  backgroundColor: theme.primary,
                },
              ]}
            />
          )}
        </View>

        <Text
          numberOfLines={2}
          style={[
            styles.notificationMessage,
            {
              color: theme.textSecondary,
            },
          ]}
        >
          {item.message}
        </Text>

        <Text
          style={[
            styles.notificationTime,
            {
              color: theme.textSecondary,
            },
          ]}
        >
          {item.time}
        </Text>
      </View>

      {/* Arrow */}

      <MaterialIcons
        name="chevron-right"
        size={22}
        color={theme.textSecondary}
      />
    </TouchableOpacity>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ===================================================
  // HEADER
  // ===================================================

  header: {
    minHeight: 70,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 14,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
  },

  unreadText: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },

  markReadButton: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerPlaceholder: {
    width: 42,
  },

  // ===================================================
  // CONTENT
  // ===================================================

  content: {
    padding: 20,
    paddingBottom: 30,
  },

  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 12,
  },

  earlierTitle: {
    marginTop: 18,
  },

  // ===================================================
  // NOTIFICATION CARD
  // ===================================================

  notificationCard: {
    minHeight: 92,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.04,
    shadowRadius: 4,

    elevation: 1,
  },

  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  notificationContent: {
    flex: 1,
    marginLeft: 13,
    marginRight: 8,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  notificationTitle: {
    flex: 1,
    fontSize: 14,
    marginBottom: 4,
  },

  notificationMessage: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 5,
  },

  notificationTime: {
    fontSize: 10,
    fontWeight: '500',
  },

  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 6,
  },

  // ===================================================
  // EMPTY STATE
  // ===================================================

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingTop: 120,
  },

  emptyIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },

  emptySubtitle: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
});

export default NotificationsScreen;