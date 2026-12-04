import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { SkeletonLoader } from '../animations/SkeletonLoader';

const AutoImage = ({ uri, style }) => {
  const [aspectRatio, setAspectRatio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const cleanUri = typeof uri === 'string' ? uri.trim() : '';

  useEffect(() => {
    let isMounted = true;

    if (!cleanUri) {
      setLoading(false);
      setError(false);
      setAspectRatio(null);
      return;
    }

    setLoading(true);
    setError(false);
    setAspectRatio(null);

    Image.getSize(
      cleanUri,
      (width, height) => {
        if (!isMounted) return;
        if (width > 0 && height > 0) {
          setAspectRatio(width / height);
        }
      },
      (err) => {
        if (!isMounted) return;
        console.warn('AutoImage: Image.getSize failed for', cleanUri, err);
        setError(true);
        setLoading(false);
      },
    );

    return () => {
      isMounted = false;
    };
  }, [cleanUri]);

  // Return null if uri is empty
  if (!cleanUri) {
    return null;
  }

  // Fallback text on error
  if (error) {
    return (
      <View style={[styles.container, styles.errorContainer, style]}>
        <Text style={styles.errorText}>Image load nahi ho payi</Text>
      </View>
    );
  }

  return (
    <>
      <View style={[styles.container, style]}>
        <TouchableOpacity
          activeOpacity={0.9}
          disabled={loading || error}
          onPress={() => setModalVisible(true)}
          style={styles.touchable}
        >
          <Image
            source={{ uri: cleanUri }}
            style={[
              styles.image,
              aspectRatio ? { aspectRatio } : styles.loadingImage,
            ]}
            resizeMode="contain"
            onLoadEnd={() => setLoading(false)}
            onError={() => {
              setError(true);
              setLoading(false);
            }}
          />

          {loading && (
            <View style={styles.loadingOverlay}>
              <SkeletonLoader width="100%" height="100%" borderRadius={12} />
            </View>
          )}

          {!loading && !error && (
            <View style={styles.zoomBadge}>
              <MaterialIcons name="zoom-in" size={16} color="#475569" />
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Fullscreen modal for zoom */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent={true}
      >
        <SafeAreaView style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => setModalVisible(false)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.8}
            accessibilityLabel="Close image modal"
          >
            <MaterialIcons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>

          <ScrollView
            style={styles.modalScrollView}
            contentContainerStyle={styles.modalScrollContent}
            maximumZoomScale={4}
            minimumZoomScale={1}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            centerContent={true}
          >
            <View style={styles.modalImageCard}>
              <Image
                source={{ uri: cleanUri }}
                style={[
                  styles.modalImage,
                  aspectRatio ? { aspectRatio } : styles.modalFallbackHeight,
                ]}
                resizeMode="contain"
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 10,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  touchable: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
  },
  loadingImage: {
    height: 180,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  errorContainer: {
    paddingVertical: 18,
    paddingHorizontal: 14,
    minHeight: 64,
  },
  errorText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 14,
    width: 26,
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    zIndex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 50,
    right: 20,
    zIndex: 99,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  modalScrollView: {
    flex: 1,
    width: '100%',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalImageCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 600,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  modalImage: {
    width: '100%',
  },
  modalFallbackHeight: {
    height: 300,
  },
});

export default AutoImage;
