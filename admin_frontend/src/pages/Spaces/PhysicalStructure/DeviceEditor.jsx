import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { addDevice, editDevice } from '../../../store/slices/devicesSlice';
import { discoverProviderDevices } from '../../../store/slices/providersSlice';
import Modal from '../../../components/common/Modal';
import Input from '../../../components/common/Input';
import Button from '../../../components/common/Button';
import { useSelector } from 'react-redux';

const DeviceEditor = ({ isOpen, onClose, device, providers, onSave }) => {
  const dispatch = useDispatch();
  const discoveredDevices = useSelector((state) => state.providers.discovered);
  const [form, setForm] = useState({
    room_id: '',
    section_id: '',
    provider_id: '',
    provider_device_id: '',
    name: '',
    category: 'light',
    icon: '💡',
    display_order: 0,
    capabilities: [],
  });
  const [discoveredList, setDiscoveredList] = useState([]);
  const [isDiscovering, setIsDiscovering] = useState(false);

  useEffect(() => {
    if (device) {
      if (device.mode === 'add') {
        setForm({ ...form, room_id: device.roomId, section_id: device.sectionId });
      } else {
        setForm({
          room_id: device.room_id,
          section_id: device.section_id,
          provider_id: device.provider_id || '',
          provider_device_id: device.provider_device_id || '',
          name: device.name,
          category: device.category || 'light',
          icon: device.icon || '💡',
          display_order: device.display_order || 0,
          capabilities: device.capabilities || [],
        });
      }
    }
  }, [device]);

  const handleDiscover = async () => {
    if (!form.provider_id) return;
    setIsDiscovering(true);
    await dispatch(discoverProviderDevices(form.provider_id));
    const devs = discoveredDevices[form.provider_id] || [];
    setDiscoveredList(devs);
    setIsDiscovering(false);
  };

  useEffect(() => {
    if (form.provider_id) {
      const devs = discoveredDevices[form.provider_id] || [];
      setDiscoveredList(devs);
    }
  }, [form.provider_id, discoveredDevices]);

  const handleSubmit = async () => {
    if (device && device.mode === 'add') {
      await dispatch(addDevice(form));
    } else if (device && device.id) {
      await dispatch(editDevice({ id: device.id, data: form }));
    }
    onSave();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={device?.mode === 'add' ? 'Add Device' : 'Edit Device'}>
      <div className="space-y-4">
        <Input label="Name" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
          <select
            value={form.category}
            onChange={(e) => setForm({...form, category: e.target.value})}
            className="w-full border border-gray-300 rounded-lg px-4 py-3"
          >
            <option value="light">Light</option>
            <option value="climate">Climate</option>
            <option value="fan">Fan</option>
            <option value="cover">Curtain</option>
            <option value="tv">TV</option>
            <option value="audio">Audio</option>
            <option value="lock">Lock</option>
            <option value="sensor">Sensor</option>
          </select>
        </div>
        <Input label="Icon (emoji)" value={form.icon} onChange={(e) => setForm({...form, icon: e.target.value})} />
        <Input label="Display Order" type="number" value={form.display_order} onChange={(e) => setForm({...form, display_order: parseInt(e.target.value)})} />

        <div className="border-t border-gray-200 pt-4">
          <h4 className="font-medium mb-2">Provider Mapping</h4>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
            <select
              value={form.provider_id}
              onChange={(e) => setForm({...form, provider_id: parseInt(e.target.value), provider_device_id: ''})}
              className="w-full border border-gray-300 rounded-lg px-4 py-3"
            >
              <option value="">Select Provider</option>
              {providers.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.type})</option>
              ))}
            </select>
          </div>
          <div className="mt-2 flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Provider Device ID</label>
              <select
                value={form.provider_device_id}
                onChange={(e) => setForm({...form, provider_device_id: e.target.value})}
                className="w-full border border-gray-300 rounded-lg px-4 py-3"
                disabled={!form.provider_id}
              >
                <option value="">Select Device</option>
                {discoveredList.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.id})</option>
                ))}
              </select>
            </div>
            <Button variant="outline" onClick={handleDiscover} disabled={!form.provider_id || isDiscovering}>
              {isDiscovering ? '...' : 'Discover'}
            </Button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Capabilities (comma separated)</label>
          <input
            type="text"
            value={form.capabilities.join(', ')}
            onChange={(e) => setForm({...form, capabilities: e.target.value.split(',').map(s => s.trim())})}
            className="w-full border border-gray-300 rounded-lg px-4 py-3"
            placeholder="on_off, brightness, color_temperature"
          />
        </div>

        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit}>Save</Button>
        </div>
      </div>
    </Modal>
  );
};

export default DeviceEditor;