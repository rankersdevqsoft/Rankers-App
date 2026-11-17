import React, { useEffect, useState } from 'react';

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
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/GlobalToast';

// --- ADDED IMAGE PICKER ---
import { launchImageLibrary } from 'react-native-image-picker';

// --- ADDED REDUX & API IMPORTS ---
import { useDispatch, useSelector } from 'react-redux';
import { API_END_POINTS } from '../api/ApiEndPonts';
import { httpRequest } from '../redux/Action';
import NEETLoader from '../components/NEETLoader';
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
  const userData = userGetMeResponse?.data || {};

  // ===================================================
  // PROFILE
  // ===================================================

  const [profile, setProfile] = useState({});

  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false); // --- ADDED UPDATING STATE FOR LOADER ---
  const [formData, setFormData] = useState(profile);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const modalAnim = React.useRef(new Animated.Value(0)).current;

  // --- ADDED STATE FOR IMAGE UPLOAD ---
  const [selectedImageFile, setSelectedImageFile] = useState(null);

  // ===================================================
  // FETCH PROFILE ON MOUNT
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===================================================
  // SYNC REDUX DATA TO LOCAL STATE
  // ===================================================

  useEffect(() => {
    if (Object.keys(userData).length > 0) {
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

      const fetchedProfile = {
        name: userData?.name || 'User',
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
  }, [userData, isEditing]);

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
  }, [isEditing, showDatePicker, formData, profile, navigation]);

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
          {/* =============================================
              HEADER
          ============================================= */}

          <View style={styles.header}>
            <AnimatedPressable
              scaleTo={0.92}
              onPress={handleBackPress}
              style={[
                styles.backButton,
                {
                  backgroundColor: theme.primaryLight,
                },
              ]}
            >
              <MaterialIcons name="arrow-back" size={19} color={theme.primary} />
            </AnimatedPressable>

            <View style={styles.headerContent}>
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

              <Text
                style={[
                  styles.headerSubtitle,
                  {
                    color: theme.textSecondary,
                  },
                ]}
              >
                Manage your personal information
              </Text>
            </View>

            {!isEditing && (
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
                <MaterialIcons name="edit" size={15} color={theme.primary} />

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
            )}
          </View>

        {/* =============================================
            PROFILE CARD
        ============================================= */}

        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.imageWrapper}>
            <Image
              source={{
                uri: formData.image,
              }}
              style={[
                styles.profileImage,
                {
                  borderColor: theme.primaryLight,
                },
              ]}
            />

            {/* --- ADDED onPress HERE --- */}
            {isEditing && (
              <AnimatedPressable
                scaleTo={0.9}
                onPress={handleImagePick}
                style={[
                  styles.cameraButton,
                  {
                    backgroundColor: theme.primary,
                    borderColor: theme.card,
                  },
                ]}
              >
                <MaterialIcons name="camera-alt" size={18} color="#fff" />
              </AnimatedPressable>
            )}
          </View>

          <Text
            style={[
              styles.profileName,
              {
                color: theme.text,
              },
            ]}
          >
            {formData.name || 'Your Name'}
          </Text>

          <Text
            style={[
              styles.profileStream,
              {
                color: theme.primary,
              },
            ]}
          >
            {formData.stream || 'Your Stream'}
          </Text>
        </View>

        {/* =============================================
            PERSONAL INFORMATION
        ============================================= */}

        <View
          style={[
            styles.section,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.sectionTitle,
              {
                color: theme.text,
              },
            ]}
          >
            Personal Information
          </Text>

          {/* ===========================================
              NAME
          =========================================== */}

          <View style={styles.inputGroup}>
            <Text
              style={[
                styles.label,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Full Name
            </Text>

            <View
              style={[
                styles.inputWrapper,
                {
                  backgroundColor: isEditing ? theme.input : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <MaterialIcons
                name="person"
                size={20}
                color={theme.textSecondary}
              />

              <TextInput
                value={formData.name}
                editable={isEditing && !isUpdating}
                onChangeText={value => handleChange('name', value)}
                placeholder="Enter your name"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                  },
                ]}
              />
            </View>
          </View>

          {/* ===========================================
              DATE OF BIRTH
          =========================================== */}

          <View style={styles.inputGroup}>
            <Text
              style={[
                styles.label,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Date of Birth
            </Text>

            <TouchableOpacity
              activeOpacity={isEditing ? 0.7 : 1}
              disabled={!isEditing || isUpdating}
              onPress={() => setShowDatePicker(true)}
              style={[
                styles.inputWrapper,
                {
                  backgroundColor: isEditing ? theme.input : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <MaterialIcons
                name="cake"
                size={20}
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

              {isEditing && (
                <MaterialIcons
                  name="calendar-today"
                  size={19}
                  color={theme.primary}
                />
              )}
            </TouchableOpacity>

            {/* =========================================
                DATE PICKER
            ========================================= */}

            {showDatePicker && isEditing && (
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

          {/* ===========================================
              STREAM
          =========================================== */}

          <View
            style={[
              styles.inputGroup,
              {
                marginBottom: 0,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: theme.textSecondary,
                },
              ]}
            >
              Stream
            </Text>

            <View
              style={[
                styles.inputWrapper,
                {
                  backgroundColor: isEditing ? theme.input : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <MaterialIcons
                name="school"
                size={20}
                color={theme.textSecondary}
              />

              <TextInput
                value={formData.stream}
                editable={isEditing && !isUpdating}
                onChangeText={value => handleChange('stream', value)}
                placeholder="Enter your stream"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* =============================================
            EDIT BUTTONS
        ============================================= */}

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
                  {
                    color: theme.textSecondary,
                  },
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
                {
                  backgroundColor: theme.primary,
                },
              ]}
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>Save Profile</Text>
              )}
            </AnimatedPressable>
          </View>
        )}

        {/* =============================================
            INFO
        ============================================= */}

        {!isEditing && (
          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: theme.successLight,
                borderColor: isDark ? '#065f46' : '#a7f3d0',
              },
            ]}
          >
            <View
              style={[
                styles.infoIcon,
                {
                  backgroundColor: theme.success,
                },
              ]}
            >
              <MaterialIcons name="check" size={18} color="#fff" />
            </View>

            <View style={styles.infoContent}>
              <Text
                style={[
                  styles.infoTitle,
                  {
                    color: theme.success,
                  },
                ]}
              >
                Profile Information
              </Text>

              <Text
                style={[
                  styles.infoText,
                  {
                    color: theme.success,
                  },
                ]}
              >
                Your profile information is up to date. Tap Edit to make
                changes.
              </Text>
            </View>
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
    padding: 20,
    paddingBottom: 40,
  },

  // =================================================
  // HEADER
  // =================================================

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    minHeight: 42,
  },

  backButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },

  headerContent: {
    flex: 1,
    justifyContent: 'center',
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 24,
  },

  headerSubtitle: {
    marginTop: 1,
    fontSize: 10.5,
    lineHeight: 14,
  },

  editButton: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 9,
    marginLeft: 8,
  },

  editButtonText: {
    marginLeft: 4,
    fontSize: 11,
    fontWeight: '700',
  },

  // =================================================
  // PROFILE
  // =================================================

  profileCard: {
    borderRadius: 20,
    paddingVertical: 25,
    alignItems: 'center',
    marginBottom: 22,
    borderWidth: 1,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 3,
    },

    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 2,
  },

  imageWrapper: {
    position: 'relative',
    marginBottom: 12,
  },

  profileImage: {
    width: 105,
    height: 105,
    borderRadius: 53,
    borderWidth: 4,
  },

  cameraButton: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },

  profileName: {
    fontSize: 20,
    fontWeight: '800',
  },

  profileStream: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
  },

  // =================================================
  // SECTION
  // =================================================

  section: {
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.04,

    shadowRadius: 5,

    elevation: 2,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 18,
  },

  // =================================================
  // INPUTS
  // =================================================

  inputGroup: {
    marginBottom: 17,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },

  inputWrapper: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
  },

  input: {
    flex: 1,
    height: 48,
    fontSize: 14,
    paddingVertical: 0,
    marginLeft: 10,
  },

  dateText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '500',
  },

  // =================================================
  // BUTTONS
  // =================================================

  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },

  cancelButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },

  saveButton: {
    flex: 1.5,
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },

  saveButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
  },

  // =================================================
  // INFO
  // =================================================

  infoCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },

  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  infoContent: {
    flex: 1,
  },

  infoTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 3,
  },

  infoText: {
    fontSize: 12,
    lineHeight: 18,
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