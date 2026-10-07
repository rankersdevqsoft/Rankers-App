// hooks/useAppStateTracker.js
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useDispatch } from "react-redux";
import { getSocket } from "../socket/socketManager";
import { SOCKET_CONNECT } from "../redux/ActionType";

import AsyncStorage from "@react-native-async-storage/async-storage";

export const useAppStateTracker = () => {
  const dispatch = useDispatch();
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", async (nextState) => {
      if (appState.current === "active" && nextState.match(/inactive|background/)) {
        // app background mein gaya — socket disconnect karo taaki server ka
        // disconnect handler turant fire ho aur session finalize/flush ho
        getSocket()?.disconnect();
      }

      if (appState.current.match(/inactive|background/) && nextState === "active") {
        // app wapas foreground mein aaya — reconnect trigger karo only if authenticated
        const token = await AsyncStorage.getItem("accessToken");
        if (token) {
          dispatch({ type: SOCKET_CONNECT });
        }
      }

      appState.current = nextState;
    });

    return () => subscription.remove();
  }, [dispatch]);
};