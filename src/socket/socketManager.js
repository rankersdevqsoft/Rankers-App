import { io } from "socket.io-client";
import { SOCKET_URL } from '../api/ApiEndPonts';

let socket = null;
let activeTicketRoom = null; // 👈 naya — track karo kaunsa ticket abhi joined hai

export const connectSocket = (token) => {
  if (socket?.connected) return socket;

  if (socket && !socket.connected) {
    if (token) {
      socket.auth = { token };
    }
    socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    transports: ["websocket", "polling"],
    auth: { token },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  // 👇 naya — reconnect hone pe room automatically rejoin karo
  // (mobile app background/foreground hone pe ye bahut common hai)
  socket.on("connect", () => {
    if (activeTicketRoom) {
      socket.emit("chat:join", { ticketId: activeTicketRoom });
    }
  });

  return socket;
};

// 👇 naye — chat helpers (web wale jaisa)
export const joinTicketRoom = (ticketId) => {
  activeTicketRoom = ticketId;
  socket?.emit("chat:join", { ticketId });
};

export const leaveTicketRoom = (ticketId) => {
  if (activeTicketRoom === ticketId) {
    activeTicketRoom = null;
  }
  socket?.emit("chat:leave", { ticketId });
};

export const sendChatMessage = (ticketId, text) =>
  new Promise((resolve, reject) => {
    socket?.emit("chat:sendMessage", { ticketId, text }, (res) => {
      if (res?.ok) resolve(res.message);
      else reject(res?.error || "send failed");
    });
  });

export const getSocket = () => socket;

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
  activeTicketRoom = null; // 👈 naya
};