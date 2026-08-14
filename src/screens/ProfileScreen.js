import React, { useState } from 'react';

import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { useTheme } from '../context/ThemeContext';

import { useToast } from '../components/GlobalToast';

const ProfileScreen = () => {
  const { theme, isDark } = useTheme();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: 'vivek kumar',
    dob: '15/08/2002',
    stream: 'MBBS',
    image: 'https://i.pravatar.cc/300?img=12',
  });

  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState(profile);

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEdit = () => {
    setFormData(profile);

    setIsEditing(true);
  };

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

    try {
      setProfile({
        ...formData,
      });

      setIsEditing(false);

      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error('Unable to update profile.');
    }
  };

  const handleCancel = () => {
    setFormData(profile);

    setIsEditing(false);

    toast.warning('Profile changes cancelled.');
  };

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
        <View style={styles.header}>
          <View>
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

          {/* EDIT BUTTON */}

          {!isEditing && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.editButton,
                {
                  backgroundColor: theme.primaryLight,
                },
              ]}
              onPress={handleEdit}
            >
              <MaterialIcons name="edit" size={18} color={theme.primary} />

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
            </TouchableOpacity>
          )}
        </View>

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

            {/* CAMERA BUTTON */}

            {isEditing && (
              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.cameraButton,
                  {
                    backgroundColor: theme.primary,

                    borderColor: theme.card,
                  },
                ]}
              >
                <MaterialIcons name="camera-alt" size={18} color="#fff" />
              </TouchableOpacity>
            )}
          </View>

          {/* PROFILE NAME */}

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

          {/* PROFILE STREAM */}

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

                  borderColor: isEditing ? theme.border : theme.border,
                },

                !isEditing && styles.disabledInput,
              ]}
            >
              <MaterialIcons
                name="person"
                size={20}
                color={theme.textSecondary}
              />

              <TextInput
                value={formData.name}
                editable={isEditing}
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

            <View
              style={[
                styles.inputWrapper,

                {
                  backgroundColor: isEditing ? theme.input : theme.surface,

                  borderColor: theme.border,
                },

                !isEditing && styles.disabledInput,
              ]}
            >
              <MaterialIcons
                name="cake"
                size={20}
                color={theme.textSecondary}
              />

              <TextInput
                value={formData.dob}
                editable={isEditing}
                onChangeText={value => handleChange('dob', value)}
                placeholder="DD/MM/YYYY"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                  },
                ]}
                keyboardType="numbers-and-punctuation"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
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

                !isEditing && styles.disabledInput,
              ]}
            >
              <MaterialIcons
                name="school"
                size={20}
                color={theme.textSecondary}
              />

              <TextInput
                value={formData.stream}
                editable={isEditing}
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

        {isEditing && (
          <View style={styles.buttonRow}>
            {/* CANCEL */}

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.cancelButton,
                {
                  backgroundColor: theme.card,

                  borderColor: theme.border,
                },
              ]}
              onPress={handleCancel}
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
            </TouchableOpacity>

            {/* SAVE */}

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.saveButton,
                {
                  backgroundColor: theme.primary,
                },
              ]}
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>Save Profile</Text>
            </TouchableOpacity>
          </View>
        )}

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
              <MaterialIcons name="check" size={18} color="#ffffff" />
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },

  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
  },

  headerSubtitle: {
    marginTop: 4,
    fontSize: 13,
  },

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
  },

  editIcon: {
    fontSize: 14,
    marginRight: 5,
  },

  editButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },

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

  cameraText: {
    fontSize: 15,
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

  disabledInput: {
    // Colors handled dynamically
  },

  inputIcon: {
    fontSize: 17,
    marginRight: 10,
  },

  input: {
    flex: 1,
    height: 48,

    fontSize: 14,

    paddingVertical: 0,
  },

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

    shadowColor: '#0ea5e9',

    shadowOffset: {
      width: 0,
      height: 3,
    },

    shadowOpacity: 0.2,

    shadowRadius: 5,

    elevation: 3,
  },

  saveButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },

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
});

export default ProfileScreen;
