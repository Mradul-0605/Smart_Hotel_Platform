import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHotel } from '../../store/slices/hotelSlice';
import { fetchFloors } from '../../store/slices/floorsSlice';
import { fetchActiveGuests } from '../../store/slices/guestsSlice';
import { fetchUnreadCount } from '../../store/slices/notificationsSlice';
import { Link } from 'react-router-dom';
import { Users, DoorOpen, DoorClosed, Wrench, Plus, Search } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import CheckinModal from './CheckinModal';

const Home = () => {
  const dispatch = useDispatch();
  const hotel = useSelector((state) => state.hotel.data);
  const floors = useSelector((state) => state.floors.data);
  const activeStays = useSelector((state) => state.guests.activeStays);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCheckin, setShowCheckin] = useState(false);

  useEffect(() => {
    dispatch(fetchHotel());
    dispatch(fetchFloors());
    dispatch(fetchActiveGuests());
    dispatch(fetchUnreadCount());
  }, [dispatch]);

  // Compute room stats from floors
  const allRooms = floors.flatMap(f => f.Rooms || []);
  const totalRooms = allRooms.length;
  const available = allRooms.filter(r => r.status === 'available').length;
  const occupied = allRooms.filter(r => r.status === 'occupied').length;
  const maintenance = allRooms.filter(r => r.status === 'maintenance').length;

  const filteredRooms = allRooms.filter(room => {
    const matchStatus = statusFilter === 'all' || room.status === statusFilter;
    const matchSearch = room.room_number?.includes(searchQuery) || false;
    return matchStatus && matchSearch;
  });

  return (
    <div>
      {/* Welcome + Stats */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {useSelector((state) => state.auth.admin?.name) || 'Admin'}</h1>
          <p className="text-gray-500">{hotel?.name || 'Hotel'}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/notifications" className="relative">
            <span className="text-gray-600 hover:text-gray-800">Notifications</span>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-2 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                {unreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-card p-4 shadow-small">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-full"><DoorOpen size={20} className="text-primary" /></div>
            <div><div className="text-sm text-gray-500">Total Rooms</div><div className="text-2xl font-bold">{totalRooms}</div></div>
          </div>
        </div>
        <div className="bg-white rounded-card p-4 shadow-small">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-full"><DoorOpen size={20} className="text-success" /></div>
            <div><div className="text-sm text-gray-500">Available</div><div className="text-2xl font-bold">{available}</div></div>
          </div>
        </div>
        <div className="bg-white rounded-card p-4 shadow-small">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-full"><DoorClosed size={20} className="text-blue-600" /></div>
            <div><div className="text-sm text-gray-500">Occupied</div><div className="text-2xl font-bold">{occupied}</div></div>
          </div>
        </div>
        <div className="bg-white rounded-card p-4 shadow-small">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-full"><Wrench size={20} className="text-yellow-600" /></div>
            <div><div className="text-sm text-gray-500">Maintenance</div><div className="text-2xl font-bold">{maintenance}</div></div>
          </div>
        </div>
      </div>

      {/* Guest Operations */}
<div className="bg-white rounded-card p-4 shadow-small mb-6">
  <h2 className="text-lg font-semibold mb-3">Guest Operations</h2>
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <button
      onClick={() => setShowCheckin(true)}
      className="flex items-center justify-center gap-2 bg-primary text-gray-800 font-semibold py-4 px-6 rounded-button hover:bg-opacity-90 transition shadow-small"
    >
      <Plus size={22} />
      <span>Check In</span>
    </button>
    <Link
      to="/guests"
      className="flex items-center justify-center gap-2 border border-gray-300 text-gray-700 font-semibold py-4 px-6 rounded-button hover:bg-gray-50 transition"
    >
      <Users size={22} />
      <span>Manage Guests</span>
    </Link>
  </div>
</div>

      {/* Room Status Details */}
      <div className="bg-white rounded-card shadow-small p-4">
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <h2 className="text-lg font-semibold">Room Status</h2>
          <input
            type="text"
            placeholder="Search room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all">All</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
        {filteredRooms.length === 0 ? (
          <EmptyState title="No rooms match" description="Try adjusting filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-2 text-left">Room</th>
                  <th className="p-2 text-left">Type</th>
                  <th className="p-2 text-left">Capacity</th>
                  <th className="p-2 text-left">Status</th>
                  <th className="p-2 text-left">Floor</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map(room => {
                  const floor = floors.find(f => f.id === room.floor_id);
                  return (
                    <tr key={room.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="p-2">{room.room_number}</td>
                      <td className="p-2">{room.room_type || '-'}</td>
                      <td className="p-2">{room.capacity || '-'}</td>
                      <td className="p-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          room.status === 'available' ? 'bg-green-100 text-green-700' :
                          room.status === 'occupied' ? 'bg-blue-100 text-blue-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {room.status}
                        </span>
                      </td>
                      <td className="p-2">{floor?.name || floor?.floor_number || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Active Guests Preview */}
      <div className="mt-6 bg-white rounded-card shadow-small p-4">
        <h2 className="text-lg font-semibold mb-3">Active Guests</h2>
        {activeStays.length === 0 ? (
          <EmptyState title="No active guests" description="All rooms are available" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-2 text-left">Guest</th>
                  <th className="p-2 text-left">Room</th>
                  <th className="p-2 text-left">Check-in</th>
                  <th className="p-2 text-left">Check-out</th>
                </tr>
              </thead>
              <tbody>
                {activeStays.map(stay => (
                  <tr key={stay.id} className="border-b border-gray-100">
                    <td className="p-2">{stay.Guest?.name || stay.guest_id}</td>
                    <td className="p-2">{stay.Room?.room_number || stay.room_id}</td>
                    <td className="p-2">{stay.check_in ? new Date(stay.check_in).toLocaleDateString() : '-'}</td>
                    <td className="p-2">{stay.check_out ? new Date(stay.check_out).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CheckinModal isOpen={showCheckin} onClose={() => setShowCheckin(false)} />
    </div>
  );
};

export default Home;