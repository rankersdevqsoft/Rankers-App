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
    const itemStr = String(item).trim();
    await AsyncStorage.removeItem(getStorageKey(mode, itemStr));
    await AsyncStorage.removeItem(`pyq_answers_${mode}_${itemStr}`);
    await AsyncStorage.removeItem(`pyq_index_${mode}_${itemStr}`);
  } catch (e) {
    console.error('Failed to reset local progress:', e);
  }
};

/**
 * Save draft answers and current index to local storage (offline guarantee)
 */
export const saveLocalDraft = async (mode, item, answers, currentIndex) => {
  try {
    const itemStr = String(item).trim();
    if (answers && typeof answers === 'object') {
      await AsyncStorage.setItem(
        `pyq_answers_${mode}_${itemStr}`,
        JSON.stringify(answers),
      );
    }
    if (typeof currentIndex === 'number') {
      await AsyncStorage.setItem(
        `pyq_index_${mode}_${itemStr}`,
        String(currentIndex),
      );
    }
  } catch (e) {
    console.error('Failed to save local draft:', e);
  }
};

/**
 * Get draft answers and current index from local storage
 */
export const getLocalDraft = async (mode, item) => {
  try {
    const itemStr = String(item).trim();
    const rawAnswers = await AsyncStorage.getItem(`pyq_answers_${mode}_${itemStr}`);
    const rawIndex = await AsyncStorage.getItem(`pyq_index_${mode}_${itemStr}`);
    const answers = rawAnswers ? JSON.parse(rawAnswers) : null;
    const currentIndex = rawIndex != null ? Number(rawIndex) : null;
    return { answers, currentIndex };
  } catch (e) {
    return { answers: null, currentIndex: null };
  }
};
