import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { NotificationsSkeleton } from '../components/ScreenSkeletons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';

import { httpRequest } from '../redux/Action'; // adjust path to match your actual redux action file
import { API_END_POINTS } from '../api/ApiEndPonts'; // adjust path to your actual ApiEndPonts file
import { getSocket } from '../socket/socketManager'; // adjust path if this file lives elsewhere

dayjs.extend(relativeTime);
dayjs.extend(isToday);
dayjs.extend(isYesterday);

const INITIAL_BATCH = 20;

const NotificationsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const dispatch = useDispatch();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);

  // =====================================================
  // FETCH
  // =====================================================

  const fetchNotifications = useCallback(({ isRefresh = false } = {}) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    dispatch(
      httpRequest({
        key: API_END_POINTS.getUserNotifications.KEY,
        skipReduxStore: true,
        onSuccess: (res) => {
          setNotifications(res?.data || []);
          setVisibleCount(INITIAL_BATCH);
          setLoading(false);
          setRefreshing(false);
        },
        onError: () => {
          setLoading(false);
          setRefreshing(false);
        },
      })
    );
  }, [dispatch]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Listen for real-time notifications pushed over the socket connection
  // you already have set up, so a new one shows up instantly without a refresh.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNewNotification = (notification) => {
      setNotifications((prev) => [notification, ...prev]);
    };

    socket.on('notification:new', handleNewNotification);
    return () => socket.off('notification:new', handleNewNotification);
  }, []);

  // =====================================================
  // MARK ALL AS READ
  // =====================================================

  const handleMarkAllRead = () => {
    const previous = notifications;
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));

    dispatch(
      httpRequest({
        key: API_END_POINTS.markAllNotificationsRead.KEY,
        onError: () => setNotifications(previous), // roll back on failure
      })
    );
  };

  // =====================================================
  // CLEAR ALL
  // =====================================================

  const handleClearAll = () => setConfirmVisible(true);

  const confirmClearAll = () => {
    setConfirmVisible(false);

    const previous = notifications;
    setNotifications([]);

    dispatch(
      httpRequest({
        key: API_END_POINTS.clearAllNotifications.KEY,
        onError: () => setNotifications(previous), // roll back on failure
      })
    );
  };

  // =====================================================
  // NOTIFICATION CLICK
  // =====================================================

  const handleNotificationPress = (item) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );

      dispatch(
        httpRequest({
          key: API_END_POINTS.markNotificationRead.KEY,
          // matches the `:id` placeholder pattern — same as however you
          // already call getTicketMessages ('/chat/tickets/:ticketId/messages')
          // elsewhere; adjust the param key name if your saga expects
          // something other than `params`
          params: { id: item._id },
          onError: () => {}, // read-state is non-critical, fail silently
        })
      );
    }

    const screen =
      item.screen ||
      (item.type?.startsWith('ticket') ? 'SupportChatScreen' : item.type === 'chat' || item.type === 'admin_chat' ? 'ChatScreen' : undefined);

    if (screen) {
      const ticketId = item.ticketId || item.refId || item.data?.ticketId;
      const screenParams =
        screen === 'SupportChatScreen'
          ? { ticketId }
          : item.refId
          ? { id: item.refId }
          : undefined;

      navigation.navigate(screen, screenParams);
    }
  };

  // =====================================================
  // ICON
  // =====================================================

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'test':
        return 'quiz';
      case 'result':
        return 'emoji-events';
      case 'pyq':
        return 'menu-book';
      case 'announcement':
        return 'campaign';
      case 'ticket':
      case 'ticket_created':
      case 'ticket_reply':
      case 'ticket_status':
      case 'ticket_resolved':
        return 'support-agent';
      case 'admin_chat':
        return 'chat';
      case 'payment':
        return 'payments';
      case 'subscription':
        return 'workspace-premium';
      case 'batch':
        return 'groups';
      default:
        return 'notifications';
    }
  };

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  // =====================================================
  // DATE GROUPING + VIRTUALIZED FEED ROWS
  // =====================================================

  const allNotificationRows = useMemo(() => {
    const todayList = [];
    const yesterdayList = [];
    const earlierList = [];

    for (let i = 0; i < notifications.length; i += 1) {
      const item = notifications[i];
      const d = dayjs(item.createdAt);
      if (d.isToday()) {
        todayList.push(item);
      } else if (d.isYesterday()) {
        yesterdayList.push(item);
      } else {
        earlierList.push(item);
      }
    }

    const rows = [];
    if (todayList.length > 0) {
      rows.push({ id: 'header_today', rowType: 'header', title: 'TODAY', isFirst: true });
      todayList.forEach((item, idx) =>
        rows.push({ id: String(item._id || `today_${idx}`), rowType: 'item', item })
      );
    }
    if (yesterdayList.length > 0) {
      rows.push({
        id: 'header_yesterday',
        rowType: 'header',
        title: 'YESTERDAY',
        isFirst: rows.length === 0,
      });
      yesterdayList.forEach((item, idx) =>
        rows.push({ id: String(item._id || `yesterday_${idx}`), rowType: 'item', item })
      );
    }
    if (earlierList.length > 0) {
      rows.push({
        id: 'header_earlier',
        rowType: 'header',
        title: 'EARLIER',
        isFirst: rows.length === 0,
      });
      earlierList.forEach((item, idx) =>
        rows.push({ id: String(item._id || `earlier_${idx}`), rowType: 'item', item })
      );
    }
    return rows;
  }, [notifications]);

  const visibleNotificationRows = useMemo(
    () => allNotificationRows.slice(0, visibleCount),
    [allNotificationRows, visibleCount]
  );

  const handleLoadMoreNotifications = useCallback(() => {
    if (visibleCount < allNotificationRows.length) {
      setVisibleCount((prev) => prev + INITIAL_BATCH);
    }
  }, [visibleCount, allNotificationRows.length]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* =====================================================
          HEADER
      ===================================================== */}

      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          style={[styles.backButton, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <MaterialIcons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={[styles.unreadText, { color: theme.textSecondary }]}>
              {unreadCount} unread
            </Text>
          )}
        </View>

         {unreadCount > 0 ? (
          <TouchableOpacity activeOpacity={0.7} onPress={handleMarkAllRead} style={styles.markReadButton}>
            <MaterialIcons name="done-all" size={22} color={theme.primary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerPlaceholder} />
        )}

        {notifications.length > 0 && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleClearAll}
            style={styles.clearAllButton}
          >
            <MaterialIcons name="delete-outline" size={22} color={theme.textSecondary} /> 
          </TouchableOpacity>
        )}

       
      </View>
      {loading ? (
        <NotificationsSkeleton />
      ) : (
        <FlatList
          data={visibleNotificationRows}
          keyExtractor={(row) => row.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          onEndReached={handleLoadMoreNotifications}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchNotifications({ isRefresh: true })}
              tintColor={theme.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyIcon, { backgroundColor: theme.primaryLight }]}>
                <MaterialIcons name="notifications-none" size={42} color={theme.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                You're all caught up!
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                You don't have any notifications right now.
              </Text>
            </View>
          }
          renderItem={({ item: row }) => {
            if (row.rowType === 'header') {
              return (
                <Text
                  style={[
                    styles.sectionTitle,
                    !row.isFirst && styles.earlierTitle,
                    { color: theme.textSecondary },
                  ]}
                >
                  {row.title}
                </Text>
              );
            }
            return (
              <NotificationCard
                item={row.item}
                theme={theme}
                icon={getNotificationIcon(row.item.type)}
                onPress={() => handleNotificationPress(row.item)}
              />
            );
          }}
        />
      )}

      {/* =====================================================
          CLEAR ALL CONFIRMATION MODAL
      ===================================================== */}

      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Clear all notifications?
            </Text>
            <Text style={[styles.modalMessage, { color: theme.textSecondary }]}>
              This will permanently delete all your notifications.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setConfirmVisible(false)}
                style={[styles.modalButton, { borderColor: theme.border }]}
              >
                <Text style={[styles.modalButtonText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={confirmClearAll}
                style={[styles.modalButton, styles.modalDestructiveButton]}
              >
                <Text style={[styles.modalButtonText, { color: '#ffffff' }]}>Clear All</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// =====================================================
// NOTIFICATION CARD
// =====================================================

const NotificationCard = ({ item, theme, icon, onPress }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[
        styles.notificationCard,
        {
          backgroundColor: !item.isRead ? theme.primaryLight : theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <View
        style={[
          styles.notificationIcon,
          { backgroundColor: !item.isRead ? theme.primary : theme.primaryLight },
        ]}
      >
        <MaterialIcons name={icon} size={23} color={!item.isRead ? '#ffffff' : theme.primary} />
      </View>

      <View style={styles.notificationContent}>
        <View style={styles.titleRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.notificationTitle,
              { color: theme.text, fontWeight: !item.isRead ? '800' : '700' },
            ]}
          >
            {item.title}
          </Text>
          {!item.isRead && (
            <View style={[styles.unreadDot, { backgroundColor: theme.primary }]} />
          )}
        </View>

        <Text numberOfLines={2} style={[styles.notificationMessage, { color: theme.textSecondary }]}>
          {item.message}
        </Text>

        <Text style={[styles.notificationTime, { color: theme.textSecondary }]}>
          {dayjs(item.createdAt).fromNow()}
        </Text>
      </View>

      <MaterialIcons name="chevron-right" size={22} color={theme.textSecondary} />
    </TouchableOpacity>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({
  container: { flex: 1 },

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
  headerTitleContainer: { flex: 1, marginLeft: 14 },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  unreadText: { fontSize: 11, marginTop: 2, fontWeight: '500' },
  markReadButton: { width: 42, height: 42, justifyContent: 'center', alignItems: 'center' },
  clearAllButton: { width: 42, height: 42, justifyContent: 'center', alignItems: 'center' },
  headerPlaceholder: { width: 42 },

  content: { padding: 20, paddingBottom: 30 },

  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 12 },
  earlierTitle: { marginTop: 18 },

  notificationCard: {
    minHeight: 92,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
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
  notificationContent: { flex: 1, marginLeft: 13, marginRight: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  notificationTitle: { flex: 1, fontSize: 14, marginBottom: 4 },
  notificationMessage: { fontSize: 12, lineHeight: 18, marginBottom: 5 },
  notificationTime: { fontSize: 10, fontWeight: '500' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 6 },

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
  emptyTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  emptySubtitle: { fontSize: 13, lineHeight: 20, textAlign: 'center' },

  // ===================================================
  // CLEAR ALL MODAL
  // ===================================================

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  modalCard: {
    width: '100%',
    borderRadius: 18,
    padding: 22,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  modalDestructiveButton: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

export default NotificationsScreen;