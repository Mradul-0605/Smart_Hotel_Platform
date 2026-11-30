import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHotel, updateHotelInfo } from '../../store/slices/hotelSlice';
import { fetchProviders } from '../../store/slices/providersSlice';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';

const Profile = () => {
  const dispatch = useDispatch();
  const admin = useSelector((state) => state.auth.admin);
  const hotel = useSelector((state) => state.hotel.data);
  const providers = useSelector((state) => state.providers.data);
  const [editModal, setEditModal] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    dispatch(fetchHotel());
    dispatch(fetchProviders());
  }, [dispatch]);

  useEffect(() => {
    if (hotel) setFormData(hotel);
  }, [hotel]);

  const handleUpdate = async () => {
    await dispatch(updateHotelInfo(formData));
    setEditModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-card shadow-small p-4">
        <h2 className="text-lg font-semibold mb-2">Admin Profile</h2>
        <p><strong>Name:</strong> {admin?.name}</p>
        <p><strong>Email:</strong> {admin?.email}</p>
      </div>

      <div className="bg-white rounded-card shadow-small p-4">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-lg font-semibold">Hotel Information</h2>
          <Button onClick={() => setEditModal(true)}>Edit</Button>
        </div>
        {hotel && (
          <div className="space-y-1 text-sm">
            <p><strong>Name:</strong> {hotel.name}</p>
            <p><strong>Address:</strong> {hotel.address}</p>
            <p><strong>Contact:</strong> {hotel.contact_number}</p>
            <p><strong>Email:</strong> {hotel.email}</p>
            <p><strong>Timezone:</strong> {hotel.timezone}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-card shadow-small p-4">
        <h2 className="text-lg font-semibold mb-2">Providers</h2>
        {providers.length === 0 ? (
          <p className="text-gray-500">No providers configured</p>
        ) : (
          providers.map(p => (
            <div key={p.id} className="border-b border-gray-100 py-2 flex justify-between items-center">
              <span>{p.name} ({p.type})</span>
              <span className={`text-sm ${p.status === 'connected' ? 'text-success' : 'text-red-500'}`}>{p.status}</span>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Hotel">
        <div className="space-y-2">
          <label className="block text-sm">Name</label>
          <input value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full border rounded px-3 py-2" />
          <label className="block text-sm">Address</label>
          <input value={formData.address || ''} onChange={(e) => setFormData({...formData, address: e.target.value})} className="w-full border rounded px-3 py-2" />
          <label className="block text-sm">Contact Number</label>
          <input value={formData.contact_number || ''} onChange={(e) => setFormData({...formData, contact_number: e.target.value})} className="w-full border rounded px-3 py-2" />
          <label className="block text-sm">Email</label>
          <input value={formData.email || ''} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full border rounded px-3 py-2" />
          <label className="block text-sm">Timezone</label>
          <input value={formData.timezone || ''} onChange={(e) => setFormData({...formData, timezone: e.target.value})} className="w-full border rounded px-3 py-2" />
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
            <Button onClick={handleUpdate}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Profile;