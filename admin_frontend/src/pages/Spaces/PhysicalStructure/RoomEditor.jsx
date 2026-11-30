import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { addRoom, editRoom } from '../../../store/slices/roomsSlice';
import Modal from '../../../components/common/Modal';
import Input from '../../../components/common/Input';
import Button from '../../../components/common/Button';

const RoomEditor = ({ isOpen, onClose, room, floors, onSave }) => {
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    floor_id: '',
    room_number: '',
    room_type: 'Standard',
    capacity: 2,
    description: '',
    status: 'available',
  });

  useEffect(() => {
    if (room) {
      if (room.mode === 'add') {
        setForm({ ...form, floor_id: room.floorId });
      } else {
        setForm({
          floor_id: room.floor_id,
          room_number: room.room_number,
          room_type: room.room_type || 'Standard',
          capacity: room.capacity || 2,
          description: room.description || '',
          status: room.status || 'available',
        });
      }
    }
  }, [room]);

  const handleSubmit = async () => {
    if (room && room.mode === 'add') {
      await dispatch(addRoom(form));
    } else if (room && room.id) {
      await dispatch(editRoom({ id: room.id, data: form }));
    }
    onSave();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={room?.mode === 'add' ? 'Add Room' : 'Edit Room'}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Floor</label>
          <select
            value={form.floor_id}
            onChange={(e) => setForm({...form, floor_id: parseInt(e.target.value)})}
            className="w-full border border-gray-300 rounded-lg px-4 py-3"
            disabled={room?.mode !== 'add'}
          >
            <option value="">Select Floor</option>
            {floors.map(f => (
              <option key={f.id} value={f.id}>Floor {f.floor_number}: {f.name}</option>
            ))}
          </select>
        </div>
        <Input label="Room Number" value={form.room_number} onChange={(e) => setForm({...form, room_number: e.target.value})} />
        <Input label="Room Type" value={form.room_type} onChange={(e) => setForm({...form, room_type: e.target.value})} />
        <Input label="Capacity" type="number" value={form.capacity} onChange={(e) => setForm({...form, capacity: parseInt(e.target.value)})} />
        <Input label="Description" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({...form, status: e.target.value})}
            className="w-full border border-gray-300 rounded-lg px-4 py-3"
          >
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit}>Save</Button>
        </div>
      </div>
    </Modal>
  );
};

export default RoomEditor;