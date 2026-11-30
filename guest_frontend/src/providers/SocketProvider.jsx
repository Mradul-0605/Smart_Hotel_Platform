import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { selectIsAuthenticated, selectHasActiveStay, selectAuth } from '../store/slices/authSlice';
import { updateDeviceState } from '../store/slices/deviceSlice';
import { fetchRoomData } from '../store/slices/roomSlice';
import { connectSocket, disconnectSocket, joinRoom, leaveRoom } from '../socket';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const hasActiveStay = useAppSelector(selectHasActiveStay);
  const { stay } = useAppSelector(selectAuth);
  const [socketConnected, setSocketConnected] = useState(false);
  const roomIdRef = useRef(null);
  const prevRoomIdRef = useRef(null);
  const isInitializedRef = useRef(false);

  useEffect(() => {
    const currentRoomId = stay?.roomId || null;

    if (isAuthenticated && hasActiveStay && currentRoomId) {
      // Room changed: leave old, join new
      if (prevRoomIdRef.current && prevRoomIdRef.current !== currentRoomId) {
        leaveRoom();
      }

      roomIdRef.current = currentRoomId;
      prevRoomIdRef.current = currentRoomId;

      if (!isInitializedRef.current) {
        isInitializedRef.current = true;

        const onEvent = (data) => {
          if (data.deviceId && data.state) {
            dispatch(updateDeviceState({
              id: data.deviceId,
              state: data.state,
            }));
          }
        };

        const onConnect = () => {
          setSocketConnected(true);
          if (roomIdRef.current) {
            joinRoom(roomIdRef.current);
            // Reconcile state after reconnect
            dispatch(fetchRoomData()).catch(() => {});
          }
        };

        const onDisconnect = () => {
          setSocketConnected(false);
        };

        connectSocket(onEvent, onConnect, onDisconnect);
      } else {
        // Already initialized, ensure we are in the correct room
        if (socketConnected) {
          joinRoom(currentRoomId);
        }
      }
    } else {
      // Not authenticated or no active stay
      if (isInitializedRef.current) {
        disconnectSocket();
        setSocketConnected(false);
        isInitializedRef.current = false;
        prevRoomIdRef.current = null;
        roomIdRef.current = null;
      }
    }
  }, [isAuthenticated, hasActiveStay, stay, dispatch, socketConnected]);

  useEffect(() => {
    return () => {
      if (isInitializedRef.current) {
        disconnectSocket();
      }
    };
  }, []);

  const value = {
    connected: socketConnected,
    joinRoom,
    leaveRoom,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
