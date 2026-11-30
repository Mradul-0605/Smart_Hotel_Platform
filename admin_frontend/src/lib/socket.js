import { io } from 'socket.io-client';

// The backend's socket base is the same host as the REST API, minus the
// trailing /api (e.g. VITE_API_BASE_URL=http://localhost:5000/api ->
// socket connects to http://localhost:5000, path /socket.io — matches
// src/socket/index.js on the backend).
const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const socketBase = apiBase.replace(/\/api\/?$/, '');

let socket = null;

// Lazily create (or reuse) a single socket connection for the whole app.
// Reconnects automatically; safe to call getSocket() many times.
export const getSocket = () => {
  if (socket) return socket;

  socket = io(socketBase, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    auth: { token: localStorage.getItem('adminToken') },
    reconnection: true,
    reconnectionDelay: 2000,
    reconnectionAttempts: Infinity,
    autoConnect: true,
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
