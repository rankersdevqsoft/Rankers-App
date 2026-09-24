// hooks/usePresenceApp.js  (REACT NATIVE — web wali file yahan kaam NAHI karegi)
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { getSocket } from "../socket/socketManager"; // apna RN socket manager ka path lagao

// Mobile me "idle" detect karna mushkil hai (koi global mousemove nahi hota),
// isliye sirf 2 states rakhte hain: "active" (foreground) aur "background".
// Chahoge toh "idle" ke liye poore app ke root View pe onTouchStart lagake
// bhi add kar sakte ho, par shuru me itna kaafi hai.

export const usePresenceApp = () => {
  const lastSent = useRef("");

  useEffect(() => {
    const getStateFromAppState = (appState) => {
      // "active" = foreground, khula hai; "background"/"inactive" = minimize/doosra app
      return appState === "active" ? "active" : "background";
    };

    const send = (state, force = false) => {
      const socket = getSocket();
      if (!socket) return;
      if (!force && state === lastSent.current) return;
      lastSent.current = state;

      if (socket.connected) {
        socket.emit("activity:presence", { state });
      } else {
        socket.once("connect", () => socket.emit("activity:presence", { state }));
      }
    };

    // AppState badalte hi turant bhejo
    const onAppStateChange = (nextAppState) => {
      send(getStateFromAppState(nextAppState));
    };

    // socket (re)connect hote hi current real state dobara bhejo —
    // warna server ka default naye connection pe galat reh jata hai
    // (jaise web wale bug me hua tha)
    const onSocketConnect = () => {
      send(getStateFromAppState(AppState.currentState), true);
    };

    const subscription = AppState.addEventListener("change", onAppStateChange);

    const socket = getSocket();
    socket?.on("connect", onSocketConnect);

    // mount hote hi pehla status
    send(getStateFromAppState(AppState.currentState), true);

    return () => {
      subscription.remove();
      getSocket()?.off("connect", onSocketConnect);
    };
  }, []);
};