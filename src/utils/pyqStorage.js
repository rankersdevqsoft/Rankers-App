import AsyncStorage from '@react-native-async-storage/async-storage';

const PYQ_STORAGE_KEY_PREFIX = 'pyq_solved_';

export const getStorageKey = (mode, item) => `${PYQ_STORAGE_KEY_PREFIX}${mode}_${String(item).trim()}`;

/**
 * Get solved question IDs from local AsyncStorage (offline fallback/cache)
 */
export const getSolvedIds = async (mode, item) => {
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(mode, item));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
};

/**
 * Get count of solved questions from local cache
 */
export const getSolvedCount = async (mode, item, totalCount = 0) => {
  const ids = await getSolvedIds(mode, item);
  return Math.min(ids.length, totalCount);
};

/**
 * Mark question as solved in local cache
 */
export const markSolved = async (mode, item, questionId) => {
  try {
    const key = getStorageKey(mode, item);
    const ids = await getSolvedIds(mode, item);
    const qIdStr = String(questionId);
    if (!ids.includes(qIdStr)) {
      ids.push(qIdStr);
      await AsyncStorage.setItem(key, JSON.stringify(ids));
    }
  } catch (e) {
    console.error('Failed to mark question as solved:', e);
  }
};

/**
 * Clear progress from local cache
 */
export const resetLocalProgress = async (mode, item) => {
  try {
    await AsyncStorage.removeItem(getStorageKey(mode, item));
    await AsyncStorage.removeItem(`pyq_answers_${mode}_${item}`);
    await AsyncStorage.removeItem(`pyq_index_${mode}_${item}`);
  } catch (e) {
    console.error('Failed to reset local progress:', e);
  }
};
