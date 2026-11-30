import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchActiveGuests, searchGuestList, fetchGuestHistory, removeGuest } from '../../store/slices/guestsSlice';
import { checkoutGuest, extendGuestStay, transferGuestRoom } from '../../store/slices/staysSlice';
import { fetchFloors } from '../../store/slices/floorsSlice';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const Guests = () => {
  const dispatch = useDispatch();
  const activeStays = useSelector((state) => state.guests.activeStays);
  const searchResults = useSelector((state) => state.guests.searchResults);
  const history = useSelector((state) => state.guests.history);
  const floors = useSelector((state) => state.floors.data);

  const [query, setQuery] = useState('');
  const [historyView, setHistoryView] = useState(null);
  const [activeStay, setActiveStay] = useState(null);
  const [extendModal, setExtendModal] = useState(false);
  const [transferModal, setTransferModal] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    dispatch(fetchActiveGuests());
    dispatch(fetchFloors());
  }, [dispatch]);

  const handleSearch = () => {
    if (query.trim()) dispatch(searchGuestList(query));
  };

  const handleViewHistory = (guestId) => {
    dispatch(fetchGuestHistory(guestId));
    setHistoryView(guestId);
  };

  const handleCheckout = (stayId) => {
    if (window.confirm('Check out this guest?')) {
      dispatch(checkoutGuest(stayId));
    }
  };

  const openExtend = (stay) => {
    setActiveStay(stay);
    setNewDate('');
    setExtendModal(true);
  };

  const openTransfer = (stay) => {
    setActiveStay(stay);
    setNewRoom('');
    setTransferModal(true);
  };

  const confirmExtend = async () => {
    if (!newDate || !activeStay) return;
    await dispatch(extendGuestStay({ stayId: activeStay.id, newCheckOut: newDate }));
    setExtendModal(false);
    setActiveStay(null);
  };

  const confirmTransfer = async () => {
    if (!newRoom || !activeStay) return;
    await dispatch(transferGuestRoom({ stayId: activeStay.id, newRoomId: parseInt(newRoom) }));
    setTransferModal(false);
    setActiveStay(null);
  };

  const handleDeleteGuest = (guestId) => {
    setConfirmDelete(guestId);
  };

  const confirmDeleteAction = async () => {
    if (confirmDelete) {
      await dispatch(removeGuest({ id: confirmDelete, force: false }));
      setConfirmDelete(null);
    }
  };

  const availableRooms = floors.flatMap(f => (f.Rooms || []).filter(r => r.status === 'available'));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Manage Guests</h1>

      {/* Active Stays */}
      <div className="bg-white rounded-card shadow-small p-4 mb-6">
        <h3 className="font-semibold mb-2">Active Stays</h3>
        {activeStays.length === 0 ? (
          <p className="text-gray-500 text-sm">No active guests</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-2 text-left">Guest</th>
                  <th className="p-2 text-left">Room</th>
                  <th className="p-2 text-left">Check-in</th>
                  <th className="p-2 text-left">Check-out</th>
                  <th className="p-2 text-left">Status</th>  {/* ✅ NEW COLUMN */}
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {activeStays.map(stay => (
                  <tr key={stay.id} className={stay.is_overdue ? 'bg-red-50 border-b border-red-200' : 'border-b border-gray-100'}>
                    <td className="p-2">{stay.Guest?.name || stay.guest_id}</td>
                    <td className="p-2">{stay.Room?.room_number || stay.room_id}</td>
                    <td className="p-2">{stay.check_in ? new Date(stay.check_in).toLocaleString() : '-'}</td>  {/* ✅ CHANGED to toLocaleString */}
                    <td className="p-2">{stay.check_out ? new Date(stay.check_out).toLocaleString() : '-'}</td>  {/* ✅ CHANGED to toLocaleString */}
                    <td className="p-2">
                      {stay.is_overdue ? (
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-medium whitespace-nowrap">
                          ⏰ Overdue
                        </span>
                      ) : (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-medium whitespace-nowrap">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="p-2">
                      <div className="flex gap-2 flex-wrap">
                        <Button variant="secondary" size="sm" onClick={() => openExtend(stay)}>Extend</Button>
                        <Button variant="secondary" size="sm" onClick={() => openTransfer(stay)}>Transfer</Button>
                        <Button variant="danger" size="sm" onClick={() => handleCheckout(stay.id)}>Checkout</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Guest Search */}
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by name, email, phone"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 border rounded px-3 py-2"
        />
        <Button onClick={handleSearch}>Search</Button>
      </div>
      {searchResults.length > 0 && (
        <div className="bg-white rounded-card shadow-small p-4">
          <h3 className="font-semibold mb-2">Results</h3>
          {searchResults.map(g => (
            <div key={g.id} className="border-b py-2 flex justify-between items-center">
              <span>{g.name} ({g.phone})</span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => handleViewHistory(g.id)}>History</Button>
                <Button variant="danger" size="sm" onClick={() => handleDeleteGuest(g.id)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {historyView && history[historyView] && (
        <div className="mt-4 bg-white rounded-card shadow-small p-4">
          <h3 className="font-semibold">Guest History</h3>
          {history[historyView].length === 0 ? <p>No history</p> : (
            <ul>
              {history[historyView].map(h => (
                <li key={h.id}>Room {h.Room?.room_number} | {new Date(h.check_in).toLocaleString()} - {new Date(h.check_out).toLocaleString()}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Extend Modal */}
      <Modal isOpen={extendModal} onClose={() => setExtendModal(false)} title="Extend Stay">
        <div>
          {activeStay && (
            <p className="text-sm text-gray-500 mb-2">
              {activeStay.Guest?.name || 'Guest'} — Room {activeStay.Room?.room_number || activeStay.room_id}
              <br />
              Current checkout: {activeStay.check_out ? new Date(activeStay.check_out).toLocaleString() : '-'}
            </p>
          )}
          <label>New Check-out Date & Time</label>
          <input 
            type="datetime-local" 
            value={newDate} 
            onChange={(e) => setNewDate(e.target.value)} 
            className="w-full border rounded px-3 py-2" 
          />
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setExtendModal(false)}>Cancel</Button>
            <Button onClick={confirmExtend}>Extend</Button>
          </div>
        </div>
      </Modal>

      {/* Transfer Modal */}
      <Modal isOpen={transferModal} onClose={() => setTransferModal(false)} title="Transfer Room">
        <div>
          {activeStay && (
            <p className="text-sm text-gray-500 mb-2">
              {activeStay.Guest?.name || 'Guest'} — currently in Room {activeStay.Room?.room_number || activeStay.room_id}
            </p>
          )}
          <label className="block text-sm font-medium mb-1">New Room</label>
          <select value={newRoom} onChange={(e) => setNewRoom(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">-- choose available room --</option>
            {availableRooms.map(r => (
              <option key={r.id} value={r.id}>{r.room_number} ({r.room_type || 'Standard'})</option>
            ))}
          </select>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setTransferModal(false)}>Cancel</Button>
            <Button onClick={confirmTransfer}>Transfer</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={confirmDeleteAction}
        title="Delete Guest"
        message="This will delete the guest profile. Use force=true if they have active stay."
      />
    </div>
  );
};

export default Guests;