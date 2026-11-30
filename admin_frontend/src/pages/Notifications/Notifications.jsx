import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchNotifications, markNotificationRead, markAllNotificationsRead, removeNotification, fetchUnreadCount } from '../../store/slices/notificationsSlice';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { Check, CheckCheck, Trash } from 'lucide-react';

const Notifications = () => {
  const dispatch = useDispatch();
  const { list, isLoading, total, unreadCount } = useSelector((state) => state.notifications);
  const [filter, setFilter] = useState({ type: '', is_read: '' });
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    dispatch(fetchNotifications(filter));
    dispatch(fetchUnreadCount());
  }, [dispatch, filter]);

  const handleMarkRead = (id) => {
    dispatch(markNotificationRead(id));
  };

  const handleMarkAllRead = () => {
    dispatch(markAllNotificationsRead());
  };

  const handleDelete = (id) => {
    setConfirmDelete(id);
  };

  const confirmDeleteAction = async () => {
    if (confirmDelete) {
      await dispatch(removeNotification(confirmDelete));
      setConfirmDelete(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <Button onClick={handleMarkAllRead} variant="secondary"><CheckCheck size={16} className="inline mr-1" /> Mark All Read</Button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <select
          value={filter.type}
          onChange={(e) => setFilter({ ...filter, type: e.target.value })}
          className="border rounded px-3 py-1 text-sm"
        >
          <option value="">All Types</option>
          <option value="reception">Reception</option>
          <option value="maintenance">Maintenance</option>
          <option value="housekeeping">Housekeeping</option>
        </select>
        <select
          value={filter.is_read}
          onChange={(e) => setFilter({ ...filter, is_read: e.target.value })}
          className="border rounded px-3 py-1 text-sm"
        >
          <option value="">All</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
        <span className="text-sm text-gray-500 ml-2">{total} total, {unreadCount} unread</span>
      </div>
      {isLoading && <LoadingSpinner />}
      {!isLoading && list.length === 0 && <EmptyState title="No notifications" description="All caught up" />}
      <div className="space-y-3">
        {list.map(notif => (
          <div key={notif.id} className={`bg-white rounded-card shadow-small p-4 transition ${!notif.isRead ? 'border-l-4 border-primary' : ''}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium">{notif.message}</p>
                <div className="flex gap-3 text-sm text-gray-500 mt-1">
                  <span>Type: {notif.type}</span>
                  <span>Room: {notif.roomNumber || notif.roomId}</span>
                  <span>{notif.guestName ? `Guest: ${notif.guestName}` : ''}</span>
                  <span>{new Date(notif.time).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex gap-1">
                {!notif.isRead && (
                  <button onClick={() => handleMarkRead(notif.id)} className="p-1 text-primary hover:text-primary/70" title="Mark read"><Check size={16} /></button>
                )}
                <button onClick={() => handleDelete(notif.id)} className="p-1 text-red-500 hover:text-red-700"><Trash size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={confirmDeleteAction}
        title="Delete Notification"
        message="This action cannot be undone."
      />
    </div>
  );
};

export default Notifications;