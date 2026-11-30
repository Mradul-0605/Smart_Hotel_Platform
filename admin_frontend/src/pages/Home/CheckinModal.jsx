import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Modal from '../../components/common/Modal';
import { searchGuestList, addGuest } from '../../store/slices/guestsSlice';
import { fetchFloors } from '../../store/slices/floorsSlice';
import { checkinGuest } from '../../store/slices/staysSlice';
import Button from '../../components/common/Button';
import toast from 'react-hot-toast';

const CheckinModal = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const floors = useSelector((state) => state.floors.data);
  const searchResults = useSelector((state) => state.guests.searchResults);
  const [step, setStep] = useState(1);
  const [guestSearch, setGuestSearch] = useState('');
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [newGuestData, setNewGuestData] = useState({ name: '', email: '', phone: '', password: '' });
  const [selectedRoom, setSelectedRoom] = useState('');
  
  // ✅ CHANGED: Date + Time fields
  const [checkInDate, setCheckInDate] = useState('');
  const [checkInTime, setCheckInTime] = useState('14:00');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('11:00');
  const [bookingRef, setBookingRef] = useState('');

  useEffect(() => {
    if (isOpen) {
      dispatch(fetchFloors());
      setStep(1);
      setSelectedGuest(null);
      setSelectedRoom('');
      setGuestSearch('');
      setCheckInDate('');
      setCheckInTime('14:00');
      setCheckOutDate('');
      setCheckOutTime('11:00');
      setBookingRef('');
    }
  }, [isOpen, dispatch]);

  const handleSearch = () => {
    if (guestSearch.trim()) dispatch(searchGuestList(guestSearch));
  };

  const handleCreateGuest = async () => {
    if (!newGuestData.name || !newGuestData.phone) {
      toast.error('Name and phone are required');
      return;
    }
    const result = await dispatch(addGuest(newGuestData));
    if (addGuest.fulfilled.match(result)) {
      setSelectedGuest(result.payload);
      setStep(2);
    }
  };

  const handleNext = () => {
    if (step === 1 && !selectedGuest) {
      toast.error('Select or create a guest');
      return;
    }
    if (step === 2 && !selectedRoom) {
      toast.error('Select a room');
      return;
    }
    // ✅ CHANGED: Validate date AND time
    if (step === 2 && (!checkInDate || !checkInTime || !checkOutDate || !checkOutTime)) {
      toast.error('Set check-in and check-out dates and times');
      return;
    }
    // ✅ CHANGED: Validate check-out > check-in
    if (step === 2) {
      const checkIn = new Date(`${checkInDate}T${checkInTime}`);
      const checkOut = new Date(`${checkOutDate}T${checkOutTime}`);
      if (checkOut <= checkIn) {
        toast.error('Check-out must be after check-in');
        return;
      }
    }
    if (step === 2) setStep(3);
    else if (step === 3) handleConfirm();
  };

  const handleConfirm = async () => {
    // ✅ CHANGED: Combine date and time to ISO string
    const checkIn = new Date(`${checkInDate}T${checkInTime}`).toISOString();
    const checkOut = new Date(`${checkOutDate}T${checkOutTime}`).toISOString();
    
    const data = {
      guestId: selectedGuest.id,
      roomId: parseInt(selectedRoom),
      checkIn: checkIn,
      checkOut: checkOut,
      bookingReference: bookingRef || undefined,
    };
    const result = await dispatch(checkinGuest(data));
    if (checkinGuest.fulfilled.match(result)) {
      onClose();
    }
  };

  const availableRooms = floors.flatMap(f => (f.Rooms || []).filter(r => r.status === 'available'));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Check In Guest" size="max-w-lg">
      {step === 1 && (
        <div>
          <p className="text-sm text-gray-500 mb-3">Step 1: Select or create guest</p>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              placeholder="Search by name, email, phone"
              value={guestSearch}
              onChange={(e) => setGuestSearch(e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <Button onClick={handleSearch}>Search</Button>
          </div>
          {searchResults.length > 0 && (
            <div className="max-h-40 overflow-y-auto border border-gray-200 rounded mb-2">
              {searchResults.map(g => (
                <div
                  key={g.id}
                  className={`p-2 cursor-pointer hover:bg-gray-50 ${selectedGuest?.id === g.id ? 'bg-primary/10' : ''}`}
                  onClick={() => setSelectedGuest(g)}
                >
                  {g.name} ({g.phone})
                </div>
              ))}
            </div>
          )}
          <hr className="my-3" />
          <p className="text-sm font-medium">Or create new guest</p>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <input placeholder="Name *" value={newGuestData.name} onChange={(e) => setNewGuestData({...newGuestData, name: e.target.value})} className="border border-gray-300 rounded px-3 py-2 text-sm" />
            <input placeholder="Phone *" value={newGuestData.phone} onChange={(e) => setNewGuestData({...newGuestData, phone: e.target.value})} className="border border-gray-300 rounded px-3 py-2 text-sm" />
            <input placeholder="Email" value={newGuestData.email} onChange={(e) => setNewGuestData({...newGuestData, email: e.target.value})} className="border border-gray-300 rounded px-3 py-2 text-sm" />
            <input placeholder="Password" type="password" value={newGuestData.password} onChange={(e) => setNewGuestData({...newGuestData, password: e.target.value})} className="border border-gray-300 rounded px-3 py-2 text-sm" />
          </div>
          <Button onClick={handleCreateGuest} className="mt-2 w-full">Create Guest</Button>
          {selectedGuest && (
            <div className="mt-2 p-2 bg-green-50 text-green-700 rounded flex justify-between items-center">
              <span>Selected: {selectedGuest.name}</span>
              <Button onClick={() => setStep(2)}>Next</Button>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div>
          <p className="text-sm text-gray-500 mb-3">Step 2: Assign room and dates</p>
          <div className="mb-2">
            <label className="block text-sm font-medium">Guest: {selectedGuest?.name}</label>
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium">Select available room</label>
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">-- choose --</option>
              {availableRooms.map(r => (
                <option key={r.id} value={r.id}>{r.room_number} ({r.room_type || 'Standard'})</option>
              ))}
            </select>
          </div>
          
          {/* ✅ CHANGED: Check-in with Date + Time */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium">Check-in Date</label>
              <input 
                type="date" 
                value={checkInDate} 
                onChange={(e) => setCheckInDate(e.target.value)} 
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Check-in Time</label>
              <input 
                type="time" 
                value={checkInTime} 
                onChange={(e) => setCheckInTime(e.target.value)} 
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                step="900"
              />
            </div>
          </div>
          
          {/* ✅ CHANGED: Check-out with Date + Time */}
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div>
              <label className="block text-sm font-medium">Check-out Date</label>
              <input 
                type="date" 
                value={checkOutDate} 
                onChange={(e) => setCheckOutDate(e.target.value)} 
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                min={checkInDate || new Date().toISOString().split('T')[0]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Check-out Time</label>
              <input 
                type="time" 
                value={checkOutTime} 
                onChange={(e) => setCheckOutTime(e.target.value)} 
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                step="900"
              />
            </div>
          </div>
          
          <div className="mt-2">
            <label className="block text-sm font-medium">Booking reference (optional)</label>
            <input type="text" value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} className="w-full border border-gray-300 rounded px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
            <Button onClick={handleNext}>Review</Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <p className="text-sm text-gray-500 mb-3">Step 3: Confirm check-in</p>
          <div className="bg-gray-100 p-3 rounded mb-4">
            <p><strong>Guest:</strong> {selectedGuest?.name}</p>
            <p><strong>Room:</strong> {availableRooms.find(r => r.id === parseInt(selectedRoom))?.room_number}</p>
            {/* ✅ CHANGED: Show date + time */}
            <p><strong>Check-in:</strong> {checkInDate} {checkInTime}</p>
            <p><strong>Check-out:</strong> {checkOutDate} {checkOutTime}</p>
            {bookingRef && <p><strong>Booking ref:</strong> {bookingRef}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
            <Button onClick={handleConfirm}>Confirm Check-in</Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default CheckinModal;