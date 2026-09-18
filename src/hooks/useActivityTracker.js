// hooks/useActivityTracker.js
import { useRef } from "react";
import { getSocket } from "../socket/socketManager";

const DEDUPE_WINDOW_MS = 300;

// current active route ka naam nikalta hai (nested navigators ke liye bhi kaam karta hai)
const getActiveRouteName = (state) => {
  if (!state || state.index == null) return null;
  const route = state.routes[state.index];
  if (route.state) return getActiveRouteName(route.state); // nested stack/tab
  return route.name;
};

export const useActivityTracker = () => {
  const lastRef = useRef({ path: null, time: 0 });

  const onNavigationStateChange = (state) => {
    const routeName = getActiveRouteName(state);
    if (!routeName) return;

    const socket = getSocket();
    if (!socket?.connected) return;

    const now = Date.now();
    const last = lastRef.current;
    if (last.path === routeName && now - last.time < DEDUPE_WINDOW_MS) return;

    lastRef.current = { path: routeName, time: now };
    socket.emit("activity:pageView", { path: routeName });
  };

  return { onNavigationStateChange };
};