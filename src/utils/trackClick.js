import { getSocket } from "../socket/socketManager";

const lastClickTimes = new Map();
const THROTTLE_MS = 500;

export const trackClick = (elementName) => {
  const socket = getSocket();
  if (!socket?.connected) return;

  const now = Date.now();
  if (now - (lastClickTimes.get(elementName) || 0) < THROTTLE_MS) return;
  lastClickTimes.set(elementName, now);

  socket.emit("activity:click", { elementName });
};