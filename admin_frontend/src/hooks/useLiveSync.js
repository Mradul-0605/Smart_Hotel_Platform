import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHotel } from '../store/slices/hotelSlice';
import { fetchFloors } from '../store/slices/floorsSlice';
import { fetchActiveGuests } from '../store/slices/guestsSlice';
import { fetchUnreadCount } from '../store/slices/notificationsSlice';
import { fetchDevicesByRoom } from '../store/slices/devicesSlice';
import { getSocket } from '../lib/socket';

const POLL_INTERVAL_MS = 7000;

/**
 * Keeps the admin dashboard live without any manual refresh.
 *
 * Two mechanisms, used together so the app is correct even though the
 * backend's socket server is never actually started (src/socket/index.js
 * exports initSocket(), but nothing in the backend calls it — so
 * emitRoomUpdate/emitGlobalUpdate are silent no-ops today):
 *
 *  1. Polling (the mechanism that's guaranteed to work): every few seconds,
 *     silently re-fetch floors/rooms (source of Room.status -> dashboard
 *     counts + room table), active guests, unread notifications, and the
 *     device state for any room already loaded, so changes made in another
 *     tab, by another admin, or by Home Assistant show up on their own.
 *  2. A Socket.IO listener that, if/when the backend socket server does get
 *     wired up, triggers an *immediate* refetch on `room_update` /
 *     `notification:new` / `devices_updated` instead of waiting for the next
 *     poll tick. Connection failures here are silent and harmless — polling
 *     covers correctness on its own.
 */
export default function useLiveSync() {
  const dispatch = useDispatch();
  const isAuthed = useSelector((state) => !!state.auth.token);
  const devicesByRoom = useSelector((state) => state.devices.byRoom);
  const deviceRoomIdsRef = useRef(Object.keys(devicesByRoom));
  deviceRoomIdsRef.current = Object.keys(devicesByRoom);

  const refreshAll = () => {
    dispatch(fetchFloors());
    dispatch(fetchActiveGuests());
    dispatch(fetchUnreadCount());
    deviceRoomIdsRef.current.forEach((roomId) => dispatch(fetchDevicesByRoom(roomId)));
  };

  useEffect(() => {
    if (!isAuthed) return undefined;

    // Initial load
    dispatch(fetchHotel());
    refreshAll();

    // 1. Polling fallback — always on, guarantees live data regardless of
    // whether the backend's socket layer is active.
    const intervalId = setInterval(refreshAll, POLL_INTERVAL_MS);

    // 2. Socket listener — best effort, immediate updates when available.
    const socket = getSocket();
    const handleUpdate = () => refreshAll();
    socket.on('room_update', handleUpdate);
    socket.on('admin:connected', handleUpdate);
    socket.on('notification:new', () => dispatch(fetchUnreadCount()));
    socket.on('devices_updated', handleUpdate);
    socket.on('guest:checked-in', handleUpdate);
    socket.on('guest:checked-out', handleUpdate);

    return () => {
      clearInterval(intervalId);
      socket.off('room_update', handleUpdate);
      socket.off('admin:connected', handleUpdate);
      socket.off('notification:new');
      socket.off('devices_updated', handleUpdate);
      socket.off('guest:checked-in', handleUpdate);
      socket.off('guest:checked-out', handleUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthed, dispatch]);
}
