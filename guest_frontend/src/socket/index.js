import io from 'socket.io-client';
import { API_BASE_URL } from '../constants/app';
import { STORAGE_KEYS } from '../constants/storageKeys';
import AsyncStorage from '@react-native-async-storage/async-storage';

let socket = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;

export const connectSocket = async (onEvent, onConnect, onDisconnect) => {
  if (socket && socket.connected) {
    return socket;
  }

  const token = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  if (!token) {
    console.warn('No token available, cannot connect socket');
    return null;
  }

  socket = io(API_BASE_URL, {
    path: '/socket.io',
    auth: { token },
    reconnection: true,
    reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
  });

  socket.on('connect', () => {
    console.log('Socket connected');
    reconnectAttempts = 0;
    if (onConnect) onConnect(socket);
  });

  socket.on('connect_error', (error) => {
    console.warn('Socket connection error:', error.message);
    reconnectAttempts++;
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error('Max reconnect attempts reached, giving up');
      socket.close();
    }
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
    if (onDisconnect) onDisconnect(reason);
  });

  socket.on('device:state-update', (data) => {
    console.log('Socket device update:', data);
    if (onEvent) onEvent(data);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    reconnectAttempts = 0;
    console.log('Socket disconnected manually');
  }
};

export const getSocket = () => socket;

export const joinRoom = (roomId) => {
  if (socket && socket.connected) {
    socket.emit('join:room', { roomId });
  } else {
    console.warn('Cannot join room: socket not connected');
  }
};

export const leaveRoom = () => {
  if (socket && socket.connected) {
    socket.emit('leave:room');
  }
};