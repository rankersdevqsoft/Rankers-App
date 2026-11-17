import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { httpRequest } from '../redux/Action';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { useToast } from '../components/GlobalToast';
import { useTheme } from '../context/ThemeContext';
import { ADD_OPTIMISTIC_MESSAGE, CHAT_SEND_MESSAGE } from '../redux/ActionType';
import { joinTicketRoom, leaveTicketRoom, getSocket } from '../socket/socketManager';
import { useNavigation } from '@react-navigation/native';
import {
  AnimatedScreen,
  SlideInView,
  FadeInView,
  ScaleInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
  useReducedMotion,
} from '../animations';

const USER_NAME = 'You';
const SUPPORT_NAME = 'Rankers Assistance';

export const lightTheme = {
  pageBg: '#f8fafc',
  cardBg: '#ffffff',
  inputBg: '#ffffff',
  iconBg: '#f3f4f6',
  text: '#111827',
  textSecondary: '#6b7280',
  border: '#d1d5db',
  primary: '#6366f1',
  hoverBg: '#f3f4f6',
  selectedText: '#6d28d9',
  danger: '#ef4444',
  overlay: 'rgba(0,0,0,.45)',
  success: '#16a34a',
  buttonText: '#ffffff',
};

export const darkTheme = {
  pageBg: '#0f172a',
  cardBg: '#1e293b',
  inputBg: '#0f172a',
  iconBg: '#334155',
  text: '#ffffff',
  textSecondary: '#94a3b8',
  border: '#334155',
  primary: '#6366f1',
  hoverBg: '#334155',
  selectedText: '#a78bfa',
  danger: '#ef4444',
  overlay: 'rgba(0,0,0,.80)',
  success: '#16a34a',
  buttonText: '#ffffff',
};

const SupportChatScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const toast = useToast();
  const currentUserId = useSelector(s => s.apiReducer.user?._id);
  // --- Theme initialization ---
  const { theme } = useTheme();
  const isDark = theme?.mode === 'dark';
  const colors = isDark ? darkTheme : lightTheme;
  const styles = createStyles(isDark);

  const [activeTab, setActiveTab] = useState('chat');
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(null);
  const chatScrollRef = useRef(null);

  // ==========================
  // TICKETS
  // ==========================
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [ticketFilter, setTicketFilter] = useState('All');
  const filterOptions = ['All', 'OPEN', 'RESOLVED'];

  const fetchTickets = () => {
    setTicketsLoading(true);
    dispatch(
      httpRequest({
        key: API_END_POINTS.getUserTickets.KEY,
        onSuccess: res => {
          setTickets(Array.isArray(res?.data) ? res.data : []);
          setTicketsLoading(false);
        },
        onError: () => {
          toast.error('Failed to load tickets.');
          setTicketsLoading(false);
        },
      }),
    );
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // 🔔 Real-time Ticket Status Update Listener
  useEffect(() => {
    let socket = null;
    let timer = null;

    const onTicketStatusUpdated = data => {
      if (!data) return;
      const targetId = String(data.ticketId || data.id || '');
      if (!targetId) return;

      setTickets(prev =>
        prev.map(t => {
          const tId = String(t._id || t.id || t.ticketId || '');
          if (tId === targetId) {
            return {
              ...t,
              status: data.status,
              updatedAt: data.updatedAt || new Date().toISOString(),
              resolvedAt: data.resolvedAt || (data.status === 'RESOLVED' ? new Date().toISOString() : null),
            };
          }
          return t;
        })
      );

      const isResolvedTicket = (data.status || '').toUpperCase() === 'RESOLVED';
      toast.info(
        isResolvedTicket
          ? `Ticket Resolved: #${data.ticketNumber || 'Ticket'} has been marked as resolved.`
          : `Ticket #${data.ticketNumber || 'Ticket'} status is now ${data.status}.`
      );
    };

    const attach = () => {
      socket = getSocket();
      if (!socket) {
        timer = setTimeout(attach, 1000);
        return;
      }
      socket.off('ticket:statusUpdated', onTicketStatusUpdated);
      socket.on('ticket:statusUpdated', onTicketStatusUpdated);
    };

    attach();

    return () => {
      clearTimeout(timer);
      socket?.off('ticket:statusUpdated', onTicketStatusUpdated);
    };
  }, []);

  const [activeTicketId, setActiveTicketId] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);
  const isResolved = activeTicket?.status === 'RESOLVED';
  useEffect(() => {
  if (!activeTicketId || tickets.length === 0) return;

  const latestTicket = tickets.find(
    t => (t._id || t.id || t.ticketId) === activeTicketId
  );

  if (latestTicket) {
    setActiveTicket(latestTicket);
  }
}, [tickets, activeTicketId]);

  const filteredTickets =
    ticketFilter === 'All'
      ? tickets
      : tickets.filter(t => t.status === ticketFilter);

  const [inputMessage, setInputMessage] = useState('');
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [initialQuery, setInitialQuery] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);

  const faqs = [
    {
      id: 1,
      question: 'How do I reset my account password?',
      answer:
        "Go to the login screen, click on 'Forgot Password', enter your registered email ID, and follow the instructions sent to your inbox.",
    },
    {
      id: 2,
      question: 'Where can I find my purchased test series?',
      answer:
        "Navigating to 'Test Series' from your left sidebar menu will show all active and available series linked to your account.",
    },
    {
      id: 3,
      question: 'How do I report an error in a question?',
      answer:
        "Click on the 'Report Issue' icon inside the test interface, select the issue category, write a quick summary, and hit submit.",
    },
  ];

  // ==========================
  // CHAT HISTORY
  // ==========================
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const fetchTicketMessages = ticketId => {
    setMessagesLoading(true);
    dispatch(
      httpRequest({
        key: API_END_POINTS.getTicketMessages.KEY,
        params: { ticketId },
        onSuccess: res => {
          setMessages(Array.isArray(res?.data) ? res.data : []);
          setMessagesLoading(false);
        },
        onError: () => {
          toast.error('Failed to load chat history.');
          setMessagesLoading(false);
        },
      }),
    );
  };

  useEffect(() => {
    if (!activeTicketId) return;
    fetchTicketMessages(activeTicketId);
    joinTicketRoom(activeTicketId);
    return () => {
      leaveTicketRoom(activeTicketId);
    };
  }, [activeTicketId]);

  const mergeMessageIntoList = (prevList, incoming) => {
    if (!incoming) return prevList;
    const incomingId = String(incoming._id || incoming.id || '');

    // 1. Agar real _id match ho chuka hai, to update karo
    if (incomingId && prevList.some(m => String(m._id || m.id || '') === incomingId)) {
      return prevList.map(m =>
        String(m._id || m.id || '') === incomingId
          ? { ...m, ...incoming, status: 'sent' }
          : m
      );
    }

    // 2. Agar sender ka local pending message exist karta hai to usko real message se replace karo
    const pendingIndex = prevList.findIndex(m => {
      const isPending =
        m.status === 'pending' ||
        String(m._id || '').startsWith('temp_') ||
        String(m._id || '').startsWith('init_');
      if (!isPending) return false;
      if (m.text !== incoming.text) return false;

      const pendingSender = typeof m.sender === 'object' ? m.sender?._id : m.sender;
      const incomingSender = typeof incoming.sender === 'object' ? incoming.sender?._id : incoming.sender;
      if (pendingSender && incomingSender) {
        return String(pendingSender) === String(incomingSender);
      }
      if (m.senderType && incoming.senderType) {
        return m.senderType === incoming.senderType;
      }
      return true;
    });

    if (pendingIndex !== -1) {
      const next = [...prevList];
      next[pendingIndex] = { ...incoming, status: 'sent' };
      return next;
    }

    // 3. Naya message (admin ka) append karo
    return [...prevList, { ...incoming, status: 'sent' }];
  };

  // 💬 Real-time Ticket Chat Message Listener (direct from socket)
  useEffect(() => {
    let socket = null;
    let timer = null;

    const onNewMessage = message => {
      if (!message) return;
      const msgTicketId = String(
        (typeof message.ticketId === 'object' ? message.ticketId?._id : message.ticketId) ||
        message.ticket ||
        ''
      );
      if (!msgTicketId) return;

      // Update ticket list with latest message and timestamp
      setTickets(prev =>
        prev.map(t => {
          const tId = String(t._id || t.id || t.ticketId || '');
          if (tId === msgTicketId) {
            return {
              ...t,
              lastMessage: message,
              updatedAt: message.createdAt || new Date().toISOString(),
            };
          }
          return t;
        })
      );

      if (msgTicketId === String(activeTicketId)) {
        setMessages(prev => mergeMessageIntoList(prev, message));
      }
    };

    const attach = () => {
      socket = getSocket();
      if (!socket) {
        timer = setTimeout(attach, 1000);
        return;
      }
      socket.off('chat:newMessage', onNewMessage);
      socket.on('chat:newMessage', onNewMessage);
    };

    attach();

    return () => {
      clearTimeout(timer);
      socket?.off('chat:newMessage', onNewMessage);
    };
  }, [activeTicketId]);

  const lastReceivedMessage = useSelector(s => s.apiReducer.lastChatMessage);
  useEffect(() => {
    if (!lastReceivedMessage) return;
    const msgTicketId = String(
      (typeof lastReceivedMessage.ticketId === 'object'
        ? lastReceivedMessage.ticketId._id
        : lastReceivedMessage.ticketId) || ''
    );

    if (msgTicketId && msgTicketId === String(activeTicketId)) {
      setMessages(prev => mergeMessageIntoList(prev, lastReceivedMessage));
    }
  }, [lastReceivedMessage, activeTicketId]);

  // ==========================
  // SEND MESSAGE
  // ==========================
  const handleSendMessage = () => {
    if (!inputMessage.trim() || !activeTicket || isResolved) return;

    const tempId = `temp_${Date.now()}`;
    const text = inputMessage.trim();

    dispatch({
      type: ADD_OPTIMISTIC_MESSAGE,
      payload: { ticketId: activeTicketId, tempId, text, senderType: 'user' },
    });
    dispatch({
      type: CHAT_SEND_MESSAGE,
      payload: { ticketId: activeTicketId, text, tempId },
    });

    setMessages(prev => [
      ...prev,
      {
        _id: tempId,
        ticketId: activeTicketId,
        text,
        sender: currentUserId,
        senderType: 'user',
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    ]);

    setInputMessage('');
  };

  // ==========================
  // CREATE TICKET
  // ==========================
  const handleCreateNewTicket = () => {
    if (!newSubject.trim() || !initialQuery.trim()) return;

    setCreatingTicket(true);
    dispatch(
      httpRequest({
        key: API_END_POINTS.createTicket.KEY,
        data: {
          subject: newSubject.trim(),
          initialMessage: initialQuery.trim(),
        },
  onSuccess: (res) => {
  const newTicket = res?.data;

  if (!newTicket) return;

  const ticketId =
    newTicket?._id ||
    newTicket?.id ||
    newTicket?.ticketId?._id ||
    newTicket?.ticketId;

  // Chat turant open karne ke liye local object use karo
  const ticketForState = {
    ...newTicket,
    _id: ticketId,
    id: ticketId,
    subject: newTicket.subject || newSubject.trim(),
    status: newTicket.status || "OPEN",
  };

  setActiveTicket(ticketForState);
  setActiveTicketId(ticketId);

  setMessages([
    {
      _id: `init_${Date.now()}`,
      ticketId,
      text: initialQuery.trim(),
      sender: currentUserId,
      senderType: "user",
      createdAt: new Date().toISOString(),
      status: "pending",
    },
  ]);

  setMobileChatOpen(true);
  setNewSubject("");
  setInitialQuery("");
  setShowNewTicketModal(false);
  setCreatingTicket(false);
  toast.success("Ticket created successfully");

  // List ko DB se turant resync kar do — ye wahi cheez hai jo refresh pe hoti hai
  fetchTickets();
},
        onError: () => {
          toast.error('Failed to create ticket.');
          setCreatingTicket(false);
        },
      }),
    );
  };

  const openTicketChat = ticket => {
  setActiveTicket(ticket);
  setActiveTicketId(ticket._id || ticket.id || ticket.ticketId);
  setMobileChatOpen(true);
};

  const closeTicketChat = () => {
    setMobileChatOpen(false);
    setActiveTicket(null);
  };

  if (ticketsLoading && tickets.length === 0) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: colors.pageBg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ActivityIndicator color={colors.primary} />
        <Text style={{ marginTop: 8, color: colors.textSecondary }}>
          Loading...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.pageBg }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ============ TOP BAR ============ */}
        {!mobileChatOpen && (
          <View
            style={{
              height: 58,
              paddingHorizontal: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              backgroundColor: colors.pageBg,
            }}
          >
            <AnimatedPressable
              scaleTo={0.92}
              onPress={() => navigation.goBack()}
              style={[
                styles.backButton,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.border,
                },
              ]}
            >
              <MaterialIcons name="arrow-back" size={21} color={colors.text} />
            </AnimatedPressable>

            <Text
              style={{
                fontSize: 17,
                fontWeight: '800',
                color: colors.text,
              }}
            >
              Help & Support
            </Text>

            <View style={styles.headerSpacer} />
          </View>
        )}

        {/* ============ TAB BAR ============ */}
        {!mobileChatOpen && (
          <View
            style={{
              flexDirection: 'row',
              paddingHorizontal: 16,
              paddingTop: 10,
              paddingBottom: 6,
              gap: 10,
            }}
          >
            <AnimatedPressable
              scaleTo={0.96}
              onPress={() => setActiveTab('chat')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: activeTab === 'chat' ? colors.primary : colors.cardBg,
                borderWidth: 1,
                borderColor: activeTab === 'chat' ? colors.primary : colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <MaterialIcons
                name="support-agent"
                size={18}
                color={activeTab === 'chat' ? colors.buttonText : colors.textSecondary}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: activeTab === 'chat' ? colors.buttonText : colors.textSecondary,
                }}
              >
                Live Support
              </Text>
            </AnimatedPressable>

            <AnimatedPressable
              scaleTo={0.96}
              onPress={() => setActiveTab('faqs')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: activeTab === 'faqs' ? colors.primary : colors.cardBg,
                borderWidth: 1,
                borderColor: activeTab === 'faqs' ? colors.primary : colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <MaterialIcons
                name="help-outline"
                size={18}
                color={activeTab === 'faqs' ? colors.buttonText : colors.textSecondary}
              />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: activeTab === 'faqs' ? colors.buttonText : colors.textSecondary,
                }}
              >
                FAQs
              </Text>
            </AnimatedPressable>
          </View>
        )}

        {/* ============ MAIN CONTENT AREA ============ */}
        <View style={{ flex: 1 }}>
          {/* ----- LIVE SUPPORT TAB ----- */}
          {activeTab === 'chat' && (
            <View style={{ flex: 1 }}>
              {/* TICKETS LIST VIEW */}
              {!mobileChatOpen && (
                <View
                  style={{
                    flex: 1,
                    margin: 12,
                    backgroundColor: colors.cardBg,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    overflow: 'hidden',
                  }}
                >
                  {/* Agent Info Row */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 14,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: colors.success,
                        }}
                      />
                      <View>
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: 'bold',
                            color: colors.text,
                          }}
                        >
                          {SUPPORT_NAME}
                        </Text>
                        <Text
                          style={{ fontSize: 11, color: colors.textSecondary }}
                        >
                          Replies in ~15 mins
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={() => setShowNewTicketModal(true)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        backgroundColor: colors.primary,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                      }}
                    >
                      <MaterialIcons
                        name="add"
                        size={14}
                        color={colors.buttonText}
                      />
                      <Text
                        style={{
                          color: colors.buttonText,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        New
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Status Filters */}
                  <View
                    style={{
                      flexDirection: 'row',
                      gap: 16,
                      paddingHorizontal: 14,
                      paddingTop: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                    {filterOptions.map(opt => {
                      const isActive = ticketFilter === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          onPress={() => setTicketFilter(opt)}
                          style={{
                            paddingBottom: 8,
                            borderBottomWidth: 2,
                            borderBottomColor: isActive
                              ? colors.primary
                              : 'transparent',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '600',
                              color: isActive
                                ? colors.text
                                : colors.textSecondary,
                            }}
                          >
                            {opt === 'All'
                              ? 'All'
                              : opt.charAt(0) + opt.slice(1).toLowerCase()}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Tickets List */}
                  <FlatList
                    data={filteredTickets}
                    keyExtractor={(item, index) =>
                      String(item?._id || item?.id || `ticket_${index}`)
                    }
                    contentContainerStyle={{ paddingBottom: 20 }}
                    ListEmptyComponent={
                      <Text
                        style={{
                          textAlign: 'center',
                          marginTop: 40,
                          color: colors.textSecondary,
                          fontSize: 13,
                        }}
                      >
                        No{' '}
                        {ticketFilter !== 'All'
                          ? ticketFilter.toLowerCase()
                          : ''}{' '}
                        tickets found.
                      </Text>
                    }
                    renderItem={({ item }) => {
                      const isResolvedTicket = item.status === 'RESOLVED';
                      return (
                        <TouchableOpacity
                          onPress={() => openTicketChat(item)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                            padding: 14,
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border,
                            borderLeftWidth: 3,
                            borderLeftColor: 'transparent',
                          }}
                        >
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 16,
                              backgroundColor: colors.iconBg,
                              borderWidth: 1,
                              borderColor: colors.border,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Text
                              style={{
                                color: colors.primary,
                                fontWeight: 'bold',
                                fontSize: 14,
                              }}
                            >
                              {item.name
                                ? item.name.charAt(0).toUpperCase()
                                : 'U'}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <View
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontWeight: 'bold',
                                  color: colors.text,
                                  flex: 1,
                                }}
                                numberOfLines={1}
                              >
                                {item.subject}
                              </Text>
                              <View
                                style={{
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <View
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: 3,
                                    backgroundColor: isResolvedTicket
                                      ? colors.textSecondary
                                      : colors.success,
                                  }}
                                />
                                <Text
                                  style={{
                                    fontSize: 10,
                                    fontWeight: '600',
                                    color: isResolvedTicket
                                      ? colors.textSecondary
                                      : colors.success,
                                  }}
                                >
                                  {isResolvedTicket ? 'Resolved' : 'Open'}
                                </Text>
                              </View>
                            </View>
                            <Text
                              style={{
                                fontSize: 12,
                                color: colors.textSecondary,
                                marginTop: 2,
                              }}
                            >
                              {item.name || USER_NAME}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    }}
                  />
                </View>
              )}

              {/* CHAT WINDOW VIEW */}
              {mobileChatOpen && (
                <View style={{ flex: 1, backgroundColor: colors.cardBg, m: 0 }}>
                  {/* Chat Header */}
                  <View
                    style={{
                      height: 58,
                      paddingHorizontal: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                      backgroundColor: colors.pageBg,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        flex: 1,
                      }}
                    >
                      <TouchableOpacity
                        onPress={closeTicketChat}
                        style={[
                          styles.backButton,
                          {
                            backgroundColor: colors.cardBg,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <MaterialIcons
                          name="arrow-back"
                          size={22}
                          color={colors.text}
                        />
                      </TouchableOpacity>
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: colors.iconBg,
                          borderWidth: 1,
                          borderColor: colors.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text
                          style={{
                            color: colors.primary,
                            fontSize: 16,
                            fontWeight: 'bold',
                          }}
                        >
                          {activeTicket?.name
                            ? activeTicket.name.charAt(0).toUpperCase()
                            : 'U'}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: 'bold',
                            color: colors.text,
                          }}
                          numberOfLines={1}
                        >
                          {activeTicket?.subject}
                        </Text>
                        <Text style={{ fontSize: 11, color: colors.textSecondary }}>
  #{String(activeTicketId || "").slice(-6).toUpperCase()}
</Text>
                      </View>
                    </View>
                  </View>

                  {/* Messages Area */}
                  <ScrollView
                    ref={chatScrollRef}
                    style={{ flex: 1, backgroundColor: colors.pageBg }}
                    contentContainerStyle={{ padding: 14 }}
                    onContentSizeChange={() =>
                      chatScrollRef.current?.scrollToEnd({ animated: true })
                    }
                  >
                    {messagesLoading && messages.length === 0 && (
                      <Text
                        style={{
                          textAlign: 'center',
                          color: colors.textSecondary,
                          fontSize: 13,
                        }}
                      >
                        Loading messages...
                      </Text>
                    )}
                    {messages.map((msg, idx) => {
                      const isUser =
                        msg.senderType === 'user' ||
                        msg.sender === currentUserId;
                      const prev = messages[idx - 1];
                      const prevIsUser =
                        prev &&
                        (prev.senderType === 'user' ||
                          prev.sender === currentUserId);
                      const startsGroup = !prev || prevIsUser !== isUser;

                      return (
                        <View
                          key={msg._id}
                          style={{
                            flexDirection: 'row',
                            justifyContent: isUser ? 'flex-end' : 'flex-start',
                            marginBottom: 12,
                          }}
                        >
                          <View
                            style={{
                              maxWidth: '82%',
                              alignItems: isUser ? 'flex-end' : 'flex-start',
                            }}
                          >
                            {startsGroup && (
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '600',
                                  color: isUser
                                    ? colors.primary
                                    : colors.textSecondary,
                                  marginBottom: 4,
                                  paddingHorizontal: 4,
                                }}
                              >
                                {isUser ? USER_NAME : SUPPORT_NAME}
                              </Text>
                            )}
                            <View
                              style={{
                                paddingHorizontal: 14,
                                paddingVertical: 10,
                                backgroundColor: isUser
                                  ? colors.primary
                                  : colors.cardBg,
                                borderWidth: isUser ? 0 : 1,
                                borderColor: colors.border,
                                borderTopLeftRadius: 14,
                                borderTopRightRadius: 14,
                                borderBottomLeftRadius: isUser ? 14 : 3,
                                borderBottomRightRadius: isUser ? 3 : 14,
                                opacity: msg.status === 'pending' ? 0.6 : 1,
                              }}
                            >
                              <Text
                                style={{
                                  color: isUser
                                    ? colors.buttonText
                                    : colors.text,
                                  fontSize: 14,
                                  lineHeight: 20,
                                }}
                              >
                                {msg.text}
                              </Text>
                            </View>
                            <Text
                              style={{
                                fontSize: 10,
                                color: colors.textSecondary,
                                marginTop: 4,
                                paddingHorizontal: 4,
                              }}
                            >
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </ScrollView>

                  {/* Bottom Input Area */}
                  {isResolved ? (
                    <View
                      style={{
                        padding: 14,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        backgroundColor: colors.cardBg,
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{ color: colors.textSecondary, fontSize: 13 }}
                      >
                        Ticket resolved.{' '}
                        <Text
                          onPress={() => setShowNewTicketModal(true)}
                          style={{
                            color: colors.primary,
                            fontWeight: 'bold',
                            textDecorationLine: 'underline',
                          }}
                        >
                          Raise new ticket
                        </Text>
                      </Text>
                    </View>
                  ) : (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        backgroundColor: colors.cardBg,
                        gap: 8,
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => toast.info('Attachments coming soon')}
                        style={{
                          padding: 8,
                          backgroundColor: colors.iconBg,
                          borderRadius: 12,
                        }}
                      >
                        <MaterialIcons
                          name="attach-file"
                          size={16}
                          color={colors.textSecondary}
                        />
                      </TouchableOpacity>
                      <TextInput
                        style={{
                          flex: 1,
                          backgroundColor: colors.inputBg,
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: 12,
                          paddingHorizontal: 16,
                          paddingVertical: 10,
                          fontSize: 14,
                          color: colors.text,
                        }}
                        placeholder="Type your reply here..."
                        placeholderTextColor={colors.textSecondary}
                        value={inputMessage}
                        onChangeText={setInputMessage}
                      />
                      <TouchableOpacity
                        onPress={handleSendMessage}
                        style={{
                          padding: 12,
                          backgroundColor: colors.primary,
                          borderRadius: 12,
                        }}
                      >
                        <MaterialIcons
                          name="send"
                          size={16}
                          color={colors.buttonText}
                        />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {/* ----- FAQS TAB ----- */}
          {activeTab === 'faqs' && (
            <ScrollView style={{ flex: 1, padding: 16 }}>
              {faqs.map(faq => {
                const isOpen = faqOpen === faq.id;
                return (
                  <View
                    key={faq.id}
                    style={{
                      marginBottom: 12,
                      backgroundColor: colors.cardBg,
                      borderWidth: 1,
                      borderColor: isOpen ? colors.primary : colors.border,
                      borderRadius: 16,
                      overflow: 'hidden',
                    }}
                  >
                    <TouchableOpacity
                      onPress={() => setFaqOpen(isOpen ? null : faq.id)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 16,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '600',
                          color: colors.text,
                          flex: 1,
                          paddingRight: 10,
                        }}
                      >
                        {faq.question}
                      </Text>
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: colors.iconBg,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <MaterialIcons
                          name={isOpen ? 'remove' : 'add'}
                          size={16}
                          color={colors.textSecondary}
                        />
                      </View>
                    </TouchableOpacity>
                    {isOpen && (
                      <FadeInView duration={220}>
                        <View
                          style={{
                            padding: 16,
                            paddingTop: 0,
                            borderTopWidth: 1,
                            borderTopColor: colors.border,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              color: colors.textSecondary,
                              lineHeight: 20,
                              marginTop: 12,
                            }}
                          >
                            {faq.answer}
                          </Text>
                        </View>
                      </FadeInView>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* ============ NEW TICKET MODAL ============ */}
        <Modal
          visible={showNewTicketModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowNewTicketModal(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: colors.overlay,
              justifyContent: 'center',
              alignItems: 'center',
              padding: 16,
            }}
          >
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{
                width: '100%',
                maxWidth: 400,
                backgroundColor: colors.cardBg,
                borderRadius: 24,
                padding: 20,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  paddingBottom: 12,
                  marginBottom: 16,
                }}
              >
                <View>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: colors.text,
                    }}
                  >
                    Raise New Ticket
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.textSecondary,
                      marginTop: 2,
                    }}
                  >
                    Describe your issue briefly.
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowNewTicketModal(false)}
                  style={{
                    padding: 8,
                    backgroundColor: colors.iconBg,
                    borderRadius: 12,
                  }}
                >
                  <MaterialIcons
                    name="close"
                    size={16}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: colors.text,
                  marginBottom: 6,
                }}
              >
                Subject / Issue Title
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.inputBg,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 12,
                  padding: 12,
                  color: colors.text,
                  marginBottom: 16,
                }}
                placeholder="e.g. Video buffering issue..."
                placeholderTextColor={colors.textSecondary}
                value={newSubject}
                onChangeText={setNewSubject}
              />

              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: colors.text,
                  marginBottom: 6,
                }}
              >
                Issue Details
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.inputBg,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 12,
                  padding: 12,
                  color: colors.text,
                  height: 100,
                }}
                placeholder="Brief explanation..."
                placeholderTextColor={colors.textSecondary}
                value={initialQuery}
                onChangeText={setInitialQuery}
                multiline
                textAlignVertical="top"
              />

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                <AnimatedPressable
                  scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                  onPress={() => setShowNewTicketModal(false)}
                  style={{
                    flex: 1,
                    padding: 14,
                    backgroundColor: colors.iconBg,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: colors.text,
                      fontWeight: 'bold',
                      fontSize: 14,
                    }}
                  >
                    Cancel
                  </Text>
                </AnimatedPressable>
                <AnimatedPressable
                  scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                  onPress={handleCreateNewTicket}
                  disabled={creatingTicket}
                  style={{
                    flex: 1,
                    padding: 14,
                    backgroundColor: colors.primary,
                    borderRadius: 12,
                    alignItems: 'center',
                    opacity: creatingTicket ? 0.6 : 1,
                  }}
                >
                  <Text
                    style={{
                      color: colors.buttonText,
                      fontWeight: 'bold',
                      fontSize: 14,
                    }}
                  >
                    {creatingTicket ? 'Creating...' : 'Create Ticket'}
                  </Text>
                </AnimatedPressable>
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = isDark =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: isDark ? '#0f172a' : '#f8fafc' },
    loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    loadingText: {
      marginTop: 8,
      color: isDark ? '#94a3b8' : '#64748b',
      fontSize: 13,
    },
    container: { padding: 16, paddingBottom: 32 },

    header: {
      backgroundColor: '#6366f1',
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
    },
    headerTitle: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
    headerSubtitle: { color: '#e0e7ff', fontSize: 11, marginTop: 2 },
    tabSwitcher: {
      flexDirection: 'row',
      backgroundColor: 'rgba(255,255,255,0.15)',
      borderRadius: 12,
      padding: 4,
      marginTop: 12,
    },
    tabBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 8,
      borderRadius: 8,
    },
    tabBtnActive: { backgroundColor: '#ffffff' },
    tabBtnText: {
      color: '#ffffff',
      fontSize: 11,
      fontWeight: '600',
      marginLeft: 6,
    },
    tabBtnTextActive: { color: '#4338ca' },

    card: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 16,
      padding: 14,
      marginBottom: 12,
    },
    rowCenter: { flexDirection: 'row', alignItems: 'center' },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    centerFillSmall: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 40,
    },
    emptyText: {
      fontSize: 11,
      color: isDark ? '#64748b' : '#94a3b8',
      textAlign: 'center',
      paddingVertical: 20,
    },

    avatarCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: isDark ? 'rgba(99,102,241,0.15)' : '#eff6ff',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(99,102,241,0.3)' : '#dbeafe',
      alignItems: 'center',
      justifyContent: 'center',
    },
    onlineDot: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: '#10b981',
      borderWidth: 2,
      borderColor: isDark ? '#1e293b' : '#ffffff',
    },
    agentName: {
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? '#f8fafc' : '#0f172a',
    },
    agentStatus: { fontSize: 10, fontWeight: '500', color: '#10b981' },
    divider: {
      height: 1,
      backgroundColor: isDark ? '#334155' : '#f1f5f9',
      marginVertical: 10,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    infoLabel: { fontSize: 11, color: isDark ? '#94a3b8' : '#64748b' },
    infoValue: {
      fontSize: 11,
      fontWeight: '600',
      color: isDark ? '#f8fafc' : '#1e293b',
    },

    ticketHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingBottom: 8,
      marginBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#334155' : '#f1f5f9',
    },
    sectionLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: isDark ? '#64748b' : '#94a3b8',
      letterSpacing: 0.5,
    },
    newTicketBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: '#2563eb',
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 8,
    },
    newTicketBtnText: {
      color: '#ffffff',
      fontSize: 10,
      fontWeight: '600',
      marginLeft: 4,
    },
    ticketItem: {
      padding: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#f1f5f9',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
    },
    ticketItemSelected: {
      borderColor: '#2563eb',
      backgroundColor: isDark ? 'rgba(37,99,235,0.12)' : '#eff6ff80',
    },
    ticketId: {
      fontSize: 10,
      fontWeight: '600',
      color: isDark ? '#64748b' : '#94a3b8',
    },
    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
    },
    statusBadgeOpen: {
      backgroundColor: isDark ? 'rgba(16,185,129,0.15)' : '#d1fae5',
    },
    statusBadgeResolved: { backgroundColor: isDark ? '#334155' : '#f1f5f9' },
    statusTextOpen: { fontSize: 9, fontWeight: '500', color: '#047857' },
    statusTextResolved: {
      fontSize: 9,
      fontWeight: '500',
      color: isDark ? '#94a3b8' : '#475569',
    },
    ticketSubject: {
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? '#f8fafc' : '#1e293b',
      marginTop: 4,
    },

    chatCard: { padding: 0, overflow: 'hidden', height: 480 },
    chatHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#334155' : '#f1f5f9',
    },
    chatHeaderIcon: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: isDark ? '#334155' : '#f1f5f9',
      alignItems: 'center',
      justifyContent: 'center',
    },
    chatHeaderTitle: {
      fontSize: 12,
      fontWeight: '700',
      color: isDark ? '#f8fafc' : '#0f172a',
    },
    chatHeaderRef: { fontSize: 10, color: isDark ? '#64748b' : '#94a3b8' },
    closedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: isDark ? '#334155' : '#f1f5f9',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    closedBadgeText: {
      fontSize: 10,
      color: isDark ? '#94a3b8' : '#475569',
      fontWeight: '500',
      marginLeft: 4,
    },

    messagesArea: {
      flex: 1,
      backgroundColor: isDark ? '#0f172a90' : '#f8fafc90',
    },
    messageRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      marginBottom: 10,
      gap: 6,
    },
    supportAvatar: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: '#2563eb',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 6,
    },
    userAvatar: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: isDark ? '#475569' : '#1e293b',
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 6,
    },
    bubble: { padding: 10, borderRadius: 16 },
    bubbleUser: { backgroundColor: '#2563eb', borderBottomRightRadius: 2 },
    bubbleSupport: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderBottomLeftRadius: 2,
    },
    bubbleTextUser: { color: '#ffffff', fontSize: 12, lineHeight: 17 },
    bubbleTextSupport: {
      color: isDark ? '#f8fafc' : '#1e293b',
      fontSize: 12,
      lineHeight: 17,
    },
    failedText: { color: '#ef4444', fontSize: 9, marginTop: 2 },
    msgTime: {
      fontSize: 9,
      color: isDark ? '#64748b' : '#94a3b8',
      marginTop: 2,
      paddingHorizontal: 4,
    },

    resolvedBar: {
      padding: 12,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#334155' : '#f1f5f9',
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
      alignItems: 'center',
    },
    resolvedText: {
      fontSize: 11,
      color: isDark ? '#94a3b8' : '#64748b',
      textAlign: 'center',
    },
    resolvedLink: {
      color: '#2563eb',
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    inputBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 10,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#334155' : '#f1f5f9',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
    },
    attachBtn: { padding: 8 },
    textInput: {
      flex: 1,
      backgroundColor: isDark ? '#0f172a' : '#f1f5f9b0',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 8,
      fontSize: 12,
      color: isDark ? '#f8fafc' : '#1e293b',
      marginHorizontal: 4,
    },
    sendBtn: {
      backgroundColor: '#2563eb',
      padding: 10,
      borderRadius: 12,
    },

    faqHeader: {
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#334155' : '#f1f5f9',
      paddingBottom: 10,
      marginBottom: 10,
    },
    faqTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: isDark ? '#f8fafc' : '#0f172a',
    },
    faqSubtitle: {
      fontSize: 11,
      color: isDark ? '#94a3b8' : '#64748b',
      marginTop: 2,
    },
    faqItem: {
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 12,
      overflow: 'hidden',
      marginBottom: 8,
    },
    faqQuestionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
    },
    faqQuestion: {
      fontSize: 12,
      fontWeight: '600',
      color: isDark ? '#f8fafc' : '#1e293b',
      flex: 1,
      marginRight: 8,
    },
    faqAnswerBox: {
      paddingHorizontal: 12,
      paddingBottom: 12,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#334155' : '#f1f5f9',
      paddingTop: 10,
    },
    faqAnswer: {
      fontSize: 12,
      color: isDark ? '#94a3b8' : '#475569',
      lineHeight: 18,
    },

    modalOverlay: {
      flex: 1,
      backgroundColor: isDark ? 'rgba(0,0,0,0.7)' : 'rgba(15,23,42,0.4)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    },
    modalCard: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      borderRadius: 16,
      padding: 18,
      width: '100%',
      maxWidth: 420,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#334155' : '#f1f5f9',
      paddingBottom: 10,
      marginBottom: 12,
    },
    modalTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: isDark ? '#f8fafc' : '#0f172a',
    },
    fieldLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: isDark ? '#e2e8f0' : '#334155',
      marginBottom: 4,
    },
    modalInput: {
      backgroundColor: isDark ? '#0f172a' : '#f8fafc',
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#e2e8f0',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 12,
      color: isDark ? '#f8fafc' : '#1e293b',
      marginBottom: 12,
    },
    modalTextarea: { height: 80 },
    modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
    modalBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 12,
      alignItems: 'center',
    },
    modalBtnCancel: {
      backgroundColor: isDark ? '#334155' : '#f1f5f9',
      marginRight: 5,
    },
    modalBtnCreate: { backgroundColor: '#2563eb', marginLeft: 5 },
    modalBtnCancelText: {
      color: isDark ? '#e2e8f0' : '#334155',
      fontSize: 12,
      fontWeight: '600',
    },
    modalBtnCreateText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
    backButton: {
      width: 38,
      height: 38,
      borderRadius: 11,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headerSpacer: {
      width: 38,
    },
    backButton: {
      width: 38,
      height: 38,
      borderRadius: 11,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

export default SupportChatScreen;
