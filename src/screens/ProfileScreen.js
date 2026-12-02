import React, { useEffect, useMemo, useState } from 'react';

import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,

} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/GlobalToast';

// --- ADDED IMAGE PICKER ---
import { launchImageLibrary } from 'react-native-image-picker';

// --- ADDED REDUX & API IMPORTS ---
import { useDispatch, useSelector } from 'react-redux';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import {
  AnimatedScreen,
  SlideInView,
  AnimatedPressable,
  ANIMATION_CONFIG,
} from '../animations';

// =====================================================
// PROFILE SCREEN
// =====================================================

const ProfileScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const toast = useToast();
  const dispatch = useDispatch();

  // ===================================================
  // REDUX STATE EXTRACTION
  // ===================================================
  const userGetMeResponse = useSelector(
    (state) => state.apiReducer.userGetMe?.response,
  );
  const authUser = useSelector((state) => state.apiReducer.user);
  const userData = useMemo(
    () => userGetMeResponse?.data || authUser || {},
    [userGetMeResponse, authUser],
  );

  // ===================================================
  // PROFILE
  // ===================================================

  const [profile, setProfile] = useState({});
  const [storedEmail, setStoredEmail] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false); // --- ADDED UPDATING STATE FOR LOADER ---
  const [formData, setFormData] = useState(profile);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const modalAnim = React.useRef(new Animated.Value(0)).current;

  // --- ADDED STATE FOR IMAGE UPLOAD ---
  const [selectedImageFile, setSelectedImageFile] = useState(null);

  // ===================================================
  // FETCH PROFILE ON MOUNT & LOAD STORED EMAIL
  // ===================================================
  
  const getProfile = () => {
    dispatch(
      httpRequest({
        key: API_END_POINTS.userGetMe.KEY,
      }),
    );
  };

  useEffect(() => {
    getProfile();

    const fetchStoredEmail = async () => {
      try {
        const directEmail = await AsyncStorage.getItem('userEmail');
        if (directEmail) {
          setStoredEmail(directEmail);
          return;
        }
        const rawUserData = await AsyncStorage.getItem('userData');
        if (rawUserData) {
          const parsed = JSON.parse(rawUserData);
          const foundEmail =
            parsed?.email ||
            parsed?.user?.email ||
            parsed?.data?.email;
          if (foundEmail) {
            setStoredEmail(foundEmail);
          }
        }
      } catch (err) {
        console.log('Error reading stored email:', err);
      }
    };
    fetchStoredEmail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===================================================
  // SYNC REDUX DATA TO LOCAL STATE
  // ===================================================

  useEffect(() => {
    if (Object.keys(userData).length > 0 || storedEmail) {
      // Stream Extraction (matching web logic)
      let formattedStream = 'Not Provided';
      if (Array.isArray(userData?.stream) && userData.stream[0]) {
        formattedStream = String(userData.stream[0]).replace(/[\[\]"'\\]/g, '');
      } else if (typeof userData?.stream === 'string') {
        formattedStream = userData.stream;
      }

      // Convert DB Date (YYYY-MM-DD) to UI Format (DD/MM/YYYY)
      let formattedDob = '';
      if (userData?.dob) {
        const ymd = String(userData.dob).split('T')[0];
        if (ymd.includes('-')) {
          const [y, m, d] = ymd.split('-');
          formattedDob = `${d}/${m}/${y}`;
        }
      }

      const userEmail =
        userData?.email ||
        userData?.user?.email ||
        userData?.data?.email ||
        storedEmail ||
        '';

      if (userEmail && !storedEmail) {
        AsyncStorage.setItem('userEmail', userEmail).catch(() => {});
      }

      const fetchedProfile = {
        name: userData?.name || 'User',
        email: userEmail,
        dob: formattedDob,
        stream: formattedStream,
        image: userData?.profileImage || 'https://i.pravatar.cc/300?img=12',
      };

      setProfile(fetchedProfile);
      
      // Update form data only if the user is not actively editing
      if (!isEditing) {
        setFormData(fetchedProfile);
      }
    }
  }, [userData, storedEmail, isEditing]);

  // ===================================================
  // CHANGE FIELD
  // ===================================================

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  // ===================================================
  // IMAGE PICKER LOGIC
  // ===================================================

  const handleImagePick = async () => {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
    };

    launchImageLibrary(options, (response) => {
      if (response.didCancel) {
        console.log('User cancelled image picker');
      } else if (response.errorCode) {
        toast.error('Image Picker Error: ' + response.errorMessage);
      } else if (response.assets && response.assets.length > 0) {
        const asset = response.assets[0];
        
        // Update local preview immediately
        handleChange('image', asset.uri);
        
        // Save file info for the API payload
        setSelectedImageFile({
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || 'profile_image.jpg',
        });
      }
    });
  };

  // ===================================================
  // EDIT
  // ===================================================

  const handleEdit = () => {
    setFormData(profile);
    setIsEditing(true);
  };

  // ===================================================
  // SAVE (UPDATED WITH IMAGE UPLOAD API CALL & LOADER)
  // ===================================================

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast.warning('Please enter your name.');
      return;
    }

    if (!formData.dob.trim()) {
      toast.warning('Please enter your date of birth.');
      return;
    }

    if (!formData.stream.trim()) {
      toast.warning('Please enter your stream.');
      return;
    }

    setIsUpdating(true); // --- START LOADER ---

    // Convert UI Date (DD/MM/YYYY) back to DB Format (YYYY-MM-DD)
    let apiDob = formData.dob;
    if (formData.dob.includes('/')) {
      const [d, m, y] = formData.dob.split('/');
      apiDob = `${y}-${m}-${d}`;
    }

    // Create FormData for multipart/form-data upload (required for sending files)
    const payload = new FormData();
    payload.append('name', formData.name);
    payload.append('dob', apiDob);
    
    // Depending on your backend, you might need to stringify arrays or append multiple times
    payload.append('stream', JSON.stringify([formData.stream])); 

    // Append image if a new one was selected
    if (selectedImageFile) {
      payload.append('profileImage', selectedImageFile);
    }

    dispatch(
      httpRequest({
        key: API_END_POINTS.updateUserProfile?.KEY || 'updateUserProfile',
        data: payload,
        // Optional: If your Redux action needs headers explicitly set for FormData:
        // headers: { 'Content-Type': 'multipart/form-data' },
        onSuccess: () => {
          setProfile({ ...formData });
          setIsEditing(false);
          setShowDatePicker(false);
          setSelectedImageFile(null); // Reset image file state after successful upload
          setIsUpdating(false); // --- STOP LOADER ---
          toast.success('Profile updated successfully!');
          getProfile(); // Fetch fresh data from server
        },
        onError: () => {
          setIsUpdating(false); // --- STOP LOADER ---
          toast.error('Unable to update profile.');
        },
      })
    );
  };

  // ===================================================
  // CANCEL EDIT
  // ===================================================

  const handleCancel = () => {
    setFormData(profile);
    setSelectedImageFile(null); // Clear selected image
    setIsEditing(false);
    setShowDatePicker(false);
    toast.warning('Profile changes cancelled.');
  };

  // ===================================================
  // CHECK UNSAVED CHANGES
  // ===================================================

  const hasUnsavedChanges =
    JSON.stringify(formData) !== JSON.stringify(profile);

  // ===================================================
  // CANCEL CONFIRMATION
  // ===================================================

  const confirmCancelEdit = () => {
    if (!hasUnsavedChanges) {
      handleCancel();
      return;
    }
    setShowDiscardModal(true);
  };

  // ===================================================
  // HEADER BACK
  // ===================================================

  const handleBackPress = () => {
    if (!isEditing) {
      navigation.goBack();
      return;
    }

    if (!hasUnsavedChanges) {
      setShowDatePicker(false);
      navigation.goBack();
      return;
    }

    setShowDiscardModal(true);
  };

  // ===================================================
  // ANDROID HARDWARE BACK
  // ===================================================

  useEffect(() => {
    const backAction = () => {
      if (showDiscardModal) {
        setShowDiscardModal(false);
        return true;
      }
      if (showDatePicker) {
        setShowDatePicker(false);
        return true;
      }
      if (isEditing) {
        handleBackPress();
        return true;
      }
      navigation.goBack();
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => {
      backHandler.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, showDatePicker, showDiscardModal, formData, profile, navigation]);

  useEffect(() => {
    if (showDiscardModal) {
      Animated.spring(modalAnim, {
        toValue: 1,
        friction: 8,
        tension: 70,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(modalAnim, {
        toValue: 0,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [showDiscardModal, modalAnim]);

  // ===================================================
  // DATE OBJECT
  // ===================================================

  const getDateValue = () => {
    if (!formData.dob) {
      return new Date(2000, 0, 1);
    }
    const parts = formData.dob.split('/');
    if (parts.length !== 3) {
      return new Date(2000, 0, 1);
    }
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    const date = new Date(year, month, day);

    if (Number.isNaN(date.getTime())) {
      return new Date(2000, 0, 1);
    }
    return date;
  };

  // ===================================================
  // DATE CHANGE
  // ===================================================

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);

    if (event?.type === 'dismissed' || !selectedDate) {
      return;
    }
    const day = String(selectedDate.getDate()).padStart(2, '0');
    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const year = selectedDate.getFullYear();

    handleChange('dob', `${day}/${month}/${year}`);
  };

  // ===================================================
  // UI (UNTOUCHED)
  // ===================================================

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
        {/* =============================================
            FIXED HEADER
        ============================================= */}
        <View
          style={[
            styles.header,
            {
              borderBottomColor: theme.border,
              backgroundColor: theme.background,
            },
          ]}
        >
          <View style={styles.headerLeft}>
            <AnimatedPressable
              scaleTo={0.92}
              onPress={handleBackPress}
              style={[
                styles.backButton,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <MaterialIcons name="arrow-back" size={20} color={theme.text} />
            </AnimatedPressable>

            <Text
              style={[
                styles.headerTitle,
                {
                  color: theme.text,
                },
              ]}
            >
              My Profile
            </Text>
          </View>

          {!isEditing ? (
            <AnimatedPressable
              scaleTo={0.92}
              onPress={handleEdit}
              style={[
                styles.editButton,
                {
                  backgroundColor: theme.primaryLight,
                },
              ]}
            >
              <MaterialIcons name="edit" size={14} color={theme.primary} />
              <Text
                style={[
                  styles.editButtonText,
                  {
                    color: theme.primary,
                  },
                ]}
              >
                Edit
              </Text>
            </AnimatedPressable>
          ) : (
            <AnimatedPressable
              scaleTo={0.92}
              onPress={confirmCancelEdit}
              style={[
                styles.cancelHeaderButton,
                {
                  backgroundColor: isDark
                    ? 'rgba(239,68,68,0.1)'
                    : '#fef2f2',
                  borderColor: isDark
                    ? 'rgba(239,68,68,0.3)'
                    : '#fecaca',
                },
              ]}
            >
              <MaterialIcons name="close" size={14} color={theme.danger} />
              <Text
                style={[
                  styles.cancelHeaderText,
                  {
                    color: theme.danger,
                  },
                ]}
              >
                Cancel
              </Text>
            </AnimatedPressable>
          )}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {/* =============================================
              STANDARD CENTERED PROFILE HERO
          ============================================= */}
          <View
            style={[
              styles.profileHeroCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.heroImageWrapper}>
              <Image
                source={{ uri: formData.image }}
                style={[
                  styles.heroProfileImage,
                  {
                    borderColor: isEditing ? theme.primary : theme.primaryLight,
                  },
                ]}
              />

              {isEditing && (
                <AnimatedPressable
                  scaleTo={0.9}
                  onPress={handleImagePick}
                  style={[
                    styles.heroCameraButton,
                    {
                      backgroundColor: theme.primary,
                      borderColor: theme.card,
                    },
                  ]}
                >
                  <MaterialIcons name="camera-alt" size={15} color="#fff" />
                </AnimatedPressable>
              )}
            </View>

            <Text
              numberOfLines={1}
              style={[styles.heroProfileName, { color: theme.text }]}
            >
              {formData.name || 'Your Name'}
            </Text>

            {!!formData.email && (
              <View style={styles.heroEmailRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.heroProfileEmail,
                    { color: theme.textSecondary },
                  ]}
                >
                  {formData.email}
                </Text>
                <MaterialIcons name="verified" size={14} color={theme.primary} />
              </View>
            )}

            <View
              style={[
                styles.heroStreamBadge,
                {
                  backgroundColor: isDark
                    ? 'rgba(14, 165, 233, 0.14)'
                    : 'rgba(14, 165, 233, 0.08)',
                  borderColor: isDark
                    ? 'rgba(14, 165, 233, 0.30)'
                    : 'rgba(14, 165, 233, 0.22)',
                },
              ]}
            >
              <MaterialIcons name="school" size={13} color={theme.primary} />
              <Text
                numberOfLines={1}
                style={[styles.streamBadgeText, { color: theme.primary }]}
              >
                {formData.stream || 'Stream Not Set'}
              </Text>
            </View>
          </View>

          {/* =============================================
              VIEW MODE: CLEAN GROUPED DETAILS LIST
              EDIT MODE: EDITABLE FORM CARD
          ============================================= */}
          <Text
            style={[
              styles.sectionLabel,
              { color: theme.textSecondary },
            ]}
          >
            {isEditing ? 'EDIT PERSONAL DETAILS' : 'PERSONAL DETAILS'}
          </Text>

          {!isEditing ? (
            <View
              style={[
                styles.groupedCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.detailRow}>
                <View
                  style={[
                    styles.detailIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(56, 189, 248, 0.12)'
                        : theme.primaryLight,
                    },
                  ]}
                >
                  <MaterialIcons name="person" size={18} color={theme.primary} />
                </View>
                <View style={styles.detailTextCol}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Full Name
                  </Text>
                  <Text style={[styles.detailValue, { color: theme.text }]}>
                    {formData.name || 'Not Provided'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.detailDivider,
                  { backgroundColor: theme.border },
                ]}
              />

              <View style={styles.detailRow}>
                <View
                  style={[
                    styles.detailIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.12)'
                        : '#d1fae5',
                    },
                  ]}
                >
                  <MaterialIcons name="email" size={18} color="#10b981" />
                </View>
                <View style={styles.detailTextCol}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Email Address
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.detailValue, { color: theme.text }]}
                  >
                    {formData.email || 'Not Provided'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.verifiedPill,
                    {
                      backgroundColor: isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ecfdf5',
                    },
                  ]}
                >
                  <MaterialIcons name="verified" size={13} color="#10b981" />
                  <Text style={styles.verifiedPillText}>Verified</Text>
                </View>
              </View>

              <View
                style={[
                  styles.detailDivider,
                  { backgroundColor: theme.border },
                ]}
              />

              <View style={styles.detailRow}>
                <View
                  style={[
                    styles.detailIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(245, 158, 11, 0.12)'
                        : '#fef3c7',
                    },
                  ]}
                >
                  <MaterialIcons name="cake" size={18} color="#f59e0b" />
                </View>
                <View style={styles.detailTextCol}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Date of Birth
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      {
                        color: formData.dob ? theme.text : theme.textMuted,
                      },
                    ]}
                  >
                    {formData.dob || 'Not Provided'}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.detailDivider,
                  { backgroundColor: theme.border },
                ]}
              />

              <View style={styles.detailRow}>
                <View
                  style={[
                    styles.detailIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(139, 92, 246, 0.14)'
                        : '#ede9fe',
                    },
                  ]}
                >
                  <MaterialIcons name="school" size={18} color="#8b5cf6" />
                </View>
                <View style={styles.detailTextCol}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Stream
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      {
                        color: formData.stream ? theme.text : theme.textMuted,
                      },
                    ]}
                  >
                    {formData.stream || 'Not Provided'}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.section,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              {/* FULL NAME */}
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, { color: theme.textSecondary }]}
                >
                  Full Name
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: theme.input,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <MaterialIcons
                    name="person"
                    size={19}
                    color={theme.textSecondary}
                  />
                  <TextInput
                    value={formData.name}
                    editable={!isUpdating}
                    onChangeText={(value) => handleChange('name', value)}
                    placeholder="Enter your name"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.text }]}
                  />
                </View>
              </View>

              {/* EMAIL ADDRESS (READ ONLY) */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text
                    style={[styles.label, { color: theme.textSecondary }]}
                  >
                    Email Address
                  </Text>
                  <View style={styles.verifiedBadge}>
                    <MaterialIcons
                      name="lock"
                      size={12}
                      color={theme.textMuted}
                    />
                    <Text
                      style={[styles.lockedText, { color: theme.textMuted }]}
                    >
                      Registered (Read Only)
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.inputWrapper,
                    styles.readOnlyWrapper,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.04)'
                        : '#f8fafc',
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <MaterialIcons
                    name="email"
                    size={19}
                    color={theme.textSecondary}
                  />
                  <TextInput
                    value={formData.email || ''}
                    editable={false}
                    placeholder="No registered email found"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.textSecondary }]}
                  />
                  <MaterialIcons
                    name="lock-outline"
                    size={17}
                    color={theme.textMuted}
                  />
                </View>
              </View>

              {/* DATE OF BIRTH */}
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, { color: theme.textSecondary }]}
                >
                  Date of Birth
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  disabled={isUpdating}
                  onPress={() => setShowDatePicker(true)}
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: theme.input,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <MaterialIcons
                    name="cake"
                    size={19}
                    color={theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.dateText,
                      {
                        color: formData.dob ? theme.text : theme.textMuted,
                      },
                    ]}
                  >
                    {formData.dob || 'DD/MM/YYYY'}
                  </Text>
                  <MaterialIcons
                    name="calendar-today"
                    size={18}
                    color={theme.primary}
                  />
                </TouchableOpacity>

                {showDatePicker && (
                  <DateTimePicker
                    value={getDateValue()}
                    mode="date"
                    display="calendar"
                    design="material"
                    initialInputMode="default"
                    onChange={handleDateChange}
                    maximumDate={new Date()}
                    positiveButton={{
                      label: 'OK',
                      textColor: theme.primary,
                    }}
                    negativeButton={{
                      label: 'CANCEL',
                      textColor: theme.primary,
                    }}
                  />
                )}
              </View>

              {/* STREAM */}
              <View style={styles.lastInputGroup}>
                <Text
                  style={[styles.label, { color: theme.textSecondary }]}
                >
                  Stream
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    {
                      backgroundColor: theme.input,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <MaterialIcons
                    name="school"
                    size={19}
                    color={theme.textSecondary}
                  />
                  <TextInput
                    value={formData.stream}
                    editable={!isUpdating}
                    onChangeText={(value) => handleChange('stream', value)}
                    placeholder="Enter your stream"
                    placeholderTextColor={theme.textMuted}
                    style={[styles.input, { color: theme.text }]}
                  />
                </View>
              </View>
            </View>
          )}

          {/* EDIT ACTIONS */}
          {isEditing && (
            <View style={styles.buttonRow}>
              <AnimatedPressable
                scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                onPress={confirmCancelEdit}
                disabled={isUpdating}
                style={[
                  styles.cancelButton,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.cancelButtonText,
                    { color: theme.textSecondary },
                  ]}
                >
                  Cancel
                </Text>
              </AnimatedPressable>

              <AnimatedPressable
                scaleTo={ANIMATION_CONFIG.scale.buttonPressed}
                onPress={handleSave}
                disabled={isUpdating}
                style={[
                  styles.saveButton,
                  { backgroundColor: theme.primary },
                ]}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </AnimatedPressable>
            </View>
          )}
      </ScrollView>

      <Modal
        visible={showDiscardModal}
        transparent={true}
        animationType="none"
        statusBarTranslucent={true}
        onRequestClose={() => setShowDiscardModal(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            {
              backgroundColor: isDark
                ? 'rgba(2, 6, 23, 0.82)'
                : 'rgba(15, 23, 42, 0.48)',
            },
          ]}
        >
          <Animated.View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                opacity: modalAnim,
                transform: [
                  {
                    scale: modalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.88, 1],
                    }),
                  },
                  {
                    translateY: modalAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {/* =============================================
          ICON
      ============================================= */}

            <View
              style={[
                styles.modalIcon,
                {
                  backgroundColor: isDark ? 'rgba(245,158,11,0.14)' : '#fffbeb',
                },
              ]}
            >
              <MaterialIcons name="edit-off" size={27} color="#f59e0b" />
            </View>

            {/* =============================================
          TITLE
      ============================================= */}

            <Text
              style={[
                styles.modalTitle,
                {
                  color: theme.text,
                },
              ]}
            >
              Discard Changes?
            </Text>

            {/* =============================================
          DESCRIPTION
      ============================================= */}

            <Text
              style={[
                styles.modalDescription,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              You have unsaved changes.
              {'\n'}
              Are you sure you want to leave?
            </Text>

            {/* =============================================
          INFO
      ============================================= */}

            <View
              style={[
                styles.modalInfo,
                {
                  backgroundColor: isDark ? 'rgba(14,165,233,0.10)' : '#f0f9ff',
                  borderColor: isDark ? '#075985' : '#bae6fd',
                },
              ]}
            >
              <MaterialIcons
                name="info-outline"
                size={17}
                color={theme.primary}
              />

              <Text
                style={[
                  styles.modalInfoText,
                  {
                    color: theme.textSecondary,
                  },
                ]}
              >
                Your profile changes haven't been saved yet.
              </Text>
            </View>

            {/* =============================================
          BUTTONS
      ============================================= */}

            <View style={styles.modalButtons}>
              {/* KEEP EDITING */}

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowDiscardModal(false)}
                style={[
                  styles.keepEditingButton,
                  {
                    backgroundColor: theme.primaryLight,
                    borderColor: theme.primary,
                  },
                ]}
              >
                <MaterialIcons name="edit" size={17} color={theme.primary} />

                <Text
                  style={[
                    styles.keepEditingText,
                    {
                      color: theme.primary,
                    },
                  ]}
                >
                  Keep Editing
                </Text>
              </TouchableOpacity>

              {/* DISCARD */}

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setShowDiscardModal(false);
                  handleCancel();
                }}
                style={[
                  styles.discardButton,
                  {
                    backgroundColor: theme.danger,
                  },
                ]}
              >
                <MaterialIcons
                  name="delete-outline"
                  size={18}
                  color="#ffffff"
                />

                <Text style={styles.discardText}>Discard</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
      </AnimatedScreen>
    </SafeAreaView>
  );
};

// =====================================================
// STYLES (UNTOUCHED)
// =====================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 30,
  },

  // =================================================
  // HEADER
  // =================================================

  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },

  editButton: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 4,
  },

  editButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },

  cancelHeaderButton: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },

  cancelHeaderText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // =================================================
  // PROFILE
  // =================================================

  profileHeroCard: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 22,
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
  },

  heroImageWrapper: {
    position: 'relative',
    marginBottom: 12,
  },

  heroProfileImage: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2.5,
  },

  heroCameraButton: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
  },

  heroProfileName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.2,
    textAlign: 'center',
  },

  heroEmailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 4,
  },

  heroProfileEmail: {
    fontSize: 13,
    fontWeight: '500',
  },

  heroStreamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 10,
  },

  streamBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },

  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
    paddingLeft: 4,
  },

  groupedCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 58,
  },

  detailIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  detailTextCol: {
    flex: 1,
    marginRight: 8,
  },

  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
  },

  detailValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },

  detailDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },

  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },

  verifiedPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10b981',
  },

  lastInputGroup: {
    marginBottom: 0,
  },

  // =================================================
  // SECTION
  // =================================================

  section: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: -0.1,
  },

  // =================================================
  // INPUTS
  // =================================================

  inputGroup: {
    marginBottom: 11,
  },

  label: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 5,
  },

  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },

  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  lockedText: {
    fontSize: 11,
    fontWeight: '600',
  },

  readOnlyWrapper: {
    opacity: 0.9,
  },

  inputWrapper: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
  },

  input: {
    flex: 1,
    height: 42,
    fontSize: 13.5,
    paddingVertical: 0,
    marginLeft: 8,
  },

  dateText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13.5,
    fontWeight: '500',
  },

  // =================================================
  // BUTTONS
  // =================================================

  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },

  cancelButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    fontSize: 13.5,
    fontWeight: '700',
  },

  saveButton: {
    flex: 1.5,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },

  saveButtonText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#fff',
  },

  // =====================================================
  // DISCARD MODAL
  // =====================================================

  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },

  modalCard: {
    width: '100%',
    maxWidth: 350,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 19,
    alignItems: 'center',
    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 10,
    },

    shadowOpacity: 0.22,
    shadowRadius: 25,
    elevation: 20,
  },

  modalIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 7,
  },

  modalDescription: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 15,
  },

  modalInfo: {
    width: '100%',
    minHeight: 42,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    marginBottom: 18,
  },

  modalInfoText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    marginLeft: 7,
  },

  modalButtons: {
    width: '100%',
    flexDirection: 'row',
    gap: 9,
  },

  keepEditingButton: {
    flex: 1,
    height: 45,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  keepEditingText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },

  discardButton: {
    flex: 1,
    height: 45,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  discardText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
});

export default ProfileScreen;