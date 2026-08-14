// useGlobalData.js
import { useState, useEffect } from "react";

// Global store
const globalDataStore = new Map();
const listeners = new Map(); // new: pub/sub listeners

const setGlobalData = (key, value) => {
    globalDataStore.set(key, value);
    if (listeners.has(key)) {
        listeners.get(key).forEach(cb => cb(value));
    }
};

const getGlobalData = key => {
    return globalDataStore.get(key);
};

const subscribeGlobalData = (key, callback) => {
    if (!listeners.has(key)) {
        listeners.set(key, new Set());
    }
    listeners.get(key).add(callback);
    return () => {
        listeners.get(key).delete(callback);
    };
};

// Custom hook
export const useGlobalData = key => {
    const [data, setData] = useState(() => getGlobalData(key));

    const updateData = newValue => {
        setGlobalData(key, newValue);
    };

    useEffect(() => {
        const unsubscribe = subscribeGlobalData(key, setData);
        return unsubscribe;
    }, [key]);

    return [data, updateData];
};
