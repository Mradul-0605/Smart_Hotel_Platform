import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { fetchFloors, addFloor, editFloor, removeFloor } from '../../../store/slices/floorsSlice';
import { fetchRoomsByFloor, addRoom, editRoom, removeRoom } from '../../../store/slices/roomsSlice';
import { fetchSectionsByRoom, addSection, editSection, removeSection } from '../../../store/slices/sectionsSlice';
import {
  fetchDevicesByRoom,
  addDevice,
  editDevice,
  removeDevice,
  controlDeviceAction,
  syncDeviceState,
   updateDeviceState
} from '../../../store/slices/devicesSlice';
import { fetchProviders, discoverProviderDevices } from '../../../store/slices/providersSlice';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import EmptyState from '../../../components/common/EmptyState';
import Button from '../../../components/common/Button';
import Modal from '../../../components/common/Modal';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import {
  Plus,
  Edit,
  Trash,
  ChevronDown,
  ChevronRight,
  Zap,
  Power,
  Sun,
  Thermometer,
  RefreshCw,
  Search,
  Lock,
  Unlock,
  Wind,
  Volume2,
  VolumeX,
  Palette,
  AlertCircle,
} from 'lucide-react';

// Different providers/devices may name the same capability differently
// (e.g. "power" vs "on_off" vs "switch"). This maps common aliases to one
// canonical key so the control panel below works regardless of naming.
const CAPABILITY_ALIASES = {
  on_off: 'on_off', power: 'on_off', switch: 'on_off', toggle: 'on_off',
  brightness: 'brightness', dim: 'brightness', dimming: 'brightness',
  color_temperature: 'color_temperature', color_temp: 'color_temperature', colortemperature: 'color_temperature',
  color: 'color', rgb: 'color', rgb_color: 'color',
  temperature: 'temperature', set_temperature: 'temperature', target_temperature: 'temperature', thermostat: 'temperature',
  position: 'position', open_close: 'position', cover: 'position',
  fan_speed: 'fan_speed', speed: 'fan_speed',
  lock_unlock: 'lock_unlock', lock: 'lock_unlock',
  volume: 'volume',
  mute: 'mute',
};
const normalizeCapabilities = (caps) => {
  const canonical = new Set();
  const unknown = [];
  (caps || []).forEach((c) => {
    const key = CAPABILITY_ALIASES[String(c).toLowerCase().trim()];
    if (key) canonical.add(key);
    else if (c) unknown.push(c);
  });
  return { canonical, unknown };
};

// Simple tree node component for floors -> rooms -> sections -> devices
const TreeNode = ({ label, children, level = 0, onAdd, onEdit, onDelete, onControl, type }) => {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = children && children.length > 0;
  return (
    <div className="ml-4" style={{ marginLeft: level * 12 }}>
      <div className="flex items-center gap-2 py-1 hover:bg-gray-50 rounded px-2">
        {hasChildren && (
          <button onClick={() => setExpanded(!expanded)} className="p-0.5">
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        )}
        <span className="font-medium">{label}</span>
        <div className="flex gap-1 ml-auto">
          {onControl && <button onClick={onControl} className="text-amber-500 hover:text-amber-600" title="Control device"><Zap size={16} /></button>}
          {onAdd && <button onClick={onAdd} className="text-primary hover:text-primary/70" title="Add"><Plus size={16} /></button>}
          {onEdit && <button onClick={onEdit} className="text-gray-500 hover:text-gray-700" title="Edit"><Edit size={16} /></button>}
          {onDelete && <button onClick={onDelete} className="text-red-500 hover:text-red-700" title="Delete"><Trash size={16} /></button>}
        </div>
      </div>
      {expanded && hasChildren && (
        <div>{children.map((child, idx) => React.cloneElement(child, { key: idx }))}</div>
      )}
    </div>
  );
};

// Toggle switch used in the device Control panel for on/off style capabilities
const ToggleRow = ({ label, icon: Icon, on, onToggle, busy }) => (
  <div className="flex items-center justify-between py-2">
    <div className="flex items-center gap-2 text-sm text-gray-700">
      {Icon && <Icon size={16} className="text-gray-400" />}
      {label}
    </div>
    <button
      type="button"
      disabled={busy}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-50 ${on ? 'bg-primary' : 'bg-gray-300'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${on ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  </div>
);

// A capability the device reports that we don't have a dedicated widget for still
// gets a working control here: type a value, hit Send. Ensures every capability the
// device supports is reachable, not just the common ones with custom UI above.
const UnknownCapabilityRow = ({ capability, busy, onSend }) => {
  const [value, setValue] = useState('');
  return (
    <div className="py-2 border-t border-gray-100 flex items-center gap-2">
      <span className="text-sm text-gray-700 flex-1 truncate" title={capability}>{capability}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="value"
        className="w-24 border rounded px-2 py-1 text-sm"
      />
      <Button variant="secondary" disabled={busy} onClick={() => onSend(value)}>Send</Button>
    </div>
  );
};

const PhysicalStructure = () => {
  const dispatch = useDispatch();
  const floors = useSelector((state) => state.floors.data);
  const roomsByFloor = useSelector((state) => state.rooms.byFloor);
  const sectionsByRoom = useSelector((state) => state.sections.byRoom);
  const devicesByRoom = useSelector((state) => state.devices.byRoom);
  // BUG FIX: this selector used to be called *inside* the device form's JSX
  // (`{useSelector(...).map(...)}`), only reachable when modalType === 'device'.
  // Calling a hook conditionally like that violates the Rules of Hooks — React
  // throws "Rendered more/fewer hooks than during the previous render" the moment
  // you open or close the device modal, crashing the Spaces page. It now lives
  // at the top of the component like every other selector, unconditionally.
  const providers = useSelector((state) => state.providers.data);
  const discoveredByProvider = useSelector((state) => state.providers.discovered);
  const isLoading = useSelector((state) => state.floors.isLoading || state.rooms.isLoading || state.sections.isLoading || state.devices.isLoading);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState(''); // floor, room, section, device
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, itemId: null, onConfirm: null });
  const [discovering, setDiscovering] = useState(false);

  // Device control panel (separate from the add/edit modal)
  const [controlOpen, setControlOpen] = useState(false);
  const [controlDevice, setControlDevice] = useState(null);
  const [controlBusy, setControlBusy] = useState(false);
  const [lastControlError, setLastControlError] = useState(null);
  const [brightnessDraft, setBrightnessDraft] = useState(50);
  const [temperatureDraft, setTemperatureDraft] = useState(4000);
  const [colorTempDraft, setColorTempDraft] = useState(50);
  const [volumeDraft, setVolumeDraft] = useState(50);
  const [fanSpeedDraft, setFanSpeedDraft] = useState(50);
  const [positionDraft, setPositionDraft] = useState(100);
  const [colorDraft, setColorDraft] = useState('#ffffff');
  const [rawActionType, setRawActionType] = useState('');
  const [rawActionData, setRawActionData] = useState('{}');
  const [showRawPanel, setShowRawPanel] = useState(false);

  useEffect(() => {
    dispatch(fetchFloors());
    dispatch(fetchProviders());
  }, [dispatch]);

  // BUG FIX: fetchRoomsByFloor was imported but never dispatched anywhere, so
  // roomsByFloor stayed empty and no room ever appeared under a floor. Once floors
  // load, fetch each floor's rooms (tracked in a ref so we only fetch once per floor).
  const fetchedFloorRoomsRef = React.useRef(new Set());
  useEffect(() => {
    floors.forEach((floor) => {
      if (!fetchedFloorRoomsRef.current.has(floor.id)) {
        fetchedFloorRoomsRef.current.add(floor.id);
        dispatch(fetchRoomsByFloor(floor.id));
      }
    });
  }, [floors, dispatch]);

  // BUG FIX: same problem one level down — fetchSectionsByRoom / fetchDevicesByRoom
  // were also never dispatched, so sections and devices never loaded either.
  const fetchedRoomChildrenRef = React.useRef(new Set());
  useEffect(() => {
    Object.values(roomsByFloor).flat().forEach((room) => {
      if (!fetchedRoomChildrenRef.current.has(room.id)) {
        fetchedRoomChildrenRef.current.add(room.id);
        dispatch(fetchSectionsByRoom(room.id));
        dispatch(fetchDevicesByRoom(room.id));
      }
    });
  }, [roomsByFloor, dispatch]);

  const openModal = (type, item = null) => {
    setModalType(type);
    // BUG FIX: previously `setEditingItem(item)` treated ANY truthy item as "editing
    // an existing record" — including a prefilled seed object like { floor_id: 3 }
    // passed in when clicking "+" to add a new room under a floor. That object has
    // no `id`, so Save would call editRoom({ id: undefined, ... }) -> PUT
    // /admin/rooms/undefined instead of POST /admin/rooms, silently failing.
    // Only treat it as an edit when the item actually has an id.
    const isExistingRecord = item && item.id != null;
    setEditingItem(isExistingRecord ? item : null);
    setFormData(item ? { ...item } : {});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    setFormData({});
  };

  const handleSave = async () => {
    try {
      if (modalType === 'floor') {
        if (editingItem) {
          await dispatch(editFloor({ id: editingItem.id, data: formData })).unwrap();
        } else {
          await dispatch(addFloor(formData)).unwrap();
        }
      } else if (modalType === 'room') {
        const data = { ...formData, floor_id: editingItem?.floor_id || formData.floor_id };
        if (editingItem) {
          await dispatch(editRoom({ id: editingItem.id, data })).unwrap();
        } else {
          await dispatch(addRoom(data)).unwrap();
        }
      } else if (modalType === 'section') {
        const data = { ...formData, room_id: editingItem?.room_id || formData.room_id };
        if (editingItem) {
          await dispatch(editSection({ id: editingItem.id, data })).unwrap();
        } else {
          await dispatch(addSection(data)).unwrap();
        }
      } else if (modalType === 'device') {
        const data = { ...formData, room_id: editingItem?.room_id || formData.room_id, section_id: editingItem?.section_id || formData.section_id };
        if (editingItem) {
          await dispatch(editDevice({ id: editingItem.id, data })).unwrap();
        } else {
          if (!data.provider_id || !data.provider_device_id) {
            toast.error('Select a provider and pick (or enter) a device before saving.');
            return;
          }
          await dispatch(addDevice(data)).unwrap();
        }
      }
      closeModal();
    } catch (e) {
      // error toast already shown by the slice; keep the modal open so the admin can fix it
    }
  };

  const handleDelete = (type, id) => {
    setConfirmDialog({
      isOpen: true,
      itemId: id,
      onConfirm: async () => {
        if (type === 'floor') await dispatch(removeFloor(id));
        else if (type === 'room') await dispatch(removeRoom(id));
        else if (type === 'section') await dispatch(removeSection(id));
        else if (type === 'device') await dispatch(removeDevice(id));
        setConfirmDialog({ isOpen: false, itemId: null, onConfirm: null });
      }
    });
  };

  // ---- Device discovery (Add/Edit Device modal) ----
  // Lists every device the selected provider (Home Assistant, SL Bus, etc.) already
  // knows about, so the admin can click to map one instead of typing IDs by hand.
  const handleScanProvider = async (providerId) => {
    if (!providerId) return;
    setDiscovering(true);
    try {
      await dispatch(discoverProviderDevices(providerId)).unwrap();
    } catch (e) {
      // toast already shown by the slice
    } finally {
      setDiscovering(false);
    }
  };

  const applyDiscoveredDevice = (d) => {
    const providerDeviceId = d.device_id ?? d.provider_device_id ?? d.id ?? d.entity_id;
    setFormData((prev) => ({
      ...prev,
      provider_device_id: String(providerDeviceId),
      name: prev.name || d.name || d.friendly_name || String(providerDeviceId),
      category: prev.category || d.category || d.type || d.domain || '',
      icon: prev.icon || d.icon || '💡',
      capabilities: (prev.capabilities && prev.capabilities.length ? prev.capabilities : d.capabilities) || [],
    }));
  };

  const discoveredList = Array.isArray(discoveredByProvider[formData.provider_id]) ? discoveredByProvider[formData.provider_id] : [];

  // ---- Device control panel ----
  const openControlModal = (device) => {
    setControlDevice(device);
    const state = device.current_state || {};
    setBrightnessDraft(typeof state.brightness === 'number' ? state.brightness : 50);
    setTemperatureDraft(typeof state.temperature === 'number' ? state.temperature : 4000);
    setColorTempDraft(typeof state.color_temperature === 'number' ? state.color_temperature : 50);
    setVolumeDraft(typeof state.volume === 'number' ? state.volume : 50);
    setFanSpeedDraft(typeof state.fan_speed === 'number' ? state.fan_speed : 50);
    setPositionDraft(typeof state.position === 'number' ? state.position : 100);
    setColorDraft(state.color || '#ffffff');
    setRawActionType('');
    setRawActionData('{}');
    setLastControlError(null);
    setControlOpen(true);
  };

  const closeControlModal = () => {
    setControlOpen(false);
    setControlDevice(null);
    setLastControlError(null);
  };

  // Sends a command to POST /admin/devices/:id/control. Per the API docs this endpoint
  // only ever takes a flat { "action": "<name>" } or { "action": "<name>", "value": <scalar> }
  // body (e.g. { action: "turn_on" }, { action: "set_brightness", value: 75 }) — never a
  // nested object. Every call site below passes a plain action name and, when needed, a
  // single scalar value so what we send always matches that shape. Use the "Advanced / Raw
  // Command" panel in the UI if the backend needs something outside this convention.
 const sendControl = async (actionType, value) => {
    if (!controlDevice) return;
    setControlBusy(true);
    setLastControlError(null);
    
    // ✅ OPTIMISTIC UPDATE - UI changes immediately
    if (actionType === 'turn_on' || actionType === 'turn_off') {
        const newPower = actionType === 'turn_on';
        dispatch(updateDeviceState({
            deviceId: controlDevice.id,
            newState: { power: newPower }
        }));
    }
    
    try {
        const result = await dispatch(
            controlDeviceAction({
                id: controlDevice.id,
                action: actionType,
                ...(value !== undefined ? { value } : {}),
            })
        ).unwrap();
        
        toast.success('Command sent successfully');
        
    } catch (msg) {
        // ✅ ROLLBACK on failure
        if (actionType === 'turn_on' || actionType === 'turn_off') {
            const newPower = actionType === 'turn_off'; // revert
            dispatch(updateDeviceState({
                deviceId: controlDevice.id,
                newState: { power: newPower }
            }));
        }
        setLastControlError(typeof msg === 'string' ? msg : 'Command failed. See console for details.');
        toast.error(`Command failed: ${typeof msg === 'string' ? msg : 'Unknown error'}`);
    } finally {
        setControlBusy(false);
    }
};

  const sendRawControl = async () => {
    if (!rawActionType.trim()) {
      toast.error('Enter an action first');
      return;
    }
    let parsedValue;
    const trimmed = rawActionData.trim();
    if (trimmed) {
      try {
        // Numbers, booleans, strings ("in quotes"), and objects all parse fine as JSON.
        parsedValue = JSON.parse(trimmed);
      } catch (e) {
        // Not valid JSON — treat it as a plain string value (e.g. "on") instead of failing.
        parsedValue = trimmed;
      }
    }
    await sendControl(rawActionType.trim(), parsedValue);
  };

  const handleSync = async () => {
    if (!controlDevice) return;
    setControlBusy(true);
    setLastControlError(null);
    try {
      const result = await dispatch(syncDeviceState(controlDevice.id)).unwrap();
      const state = result?.state || {};
      if (typeof state.brightness === 'number') setBrightnessDraft(state.brightness);
      if (typeof state.temperature === 'number') setTemperatureDraft(state.temperature);
      if (typeof state.color_temperature === 'number') setColorTempDraft(state.color_temperature);
      if (typeof state.volume === 'number') setVolumeDraft(state.volume);
      if (typeof state.fan_speed === 'number') setFanSpeedDraft(state.fan_speed);
      if (typeof state.position === 'number') setPositionDraft(state.position);
      if (state.color) setColorDraft(state.color);
    } catch (msg) {
      setLastControlError(typeof msg === 'string' ? msg : 'Sync failed. See console for details.');
    } finally {
      setControlBusy(false);
    }
  };

  const liveControlDevice = controlDevice
    ? Object.values(devicesByRoom).flat().find((d) => d.id === controlDevice.id) || controlDevice
    : null;
  const { canonical: capSet, unknown: unknownCaps } = normalizeCapabilities(
    liveControlDevice?.capabilities && liveControlDevice.capabilities.length
      ? liveControlDevice.capabilities
      // unknown capabilities -> show every common control, harmless if the device ignores unused ones
      : ['on_off', 'brightness', 'temperature', 'color_temperature', 'color', 'position', 'fan_speed', 'lock_unlock', 'volume']
  );
  const state = liveControlDevice?.current_state || {};

  useEffect(() => {
    if (!liveControlDevice) return;

    const s = liveControlDevice.current_state || {};

    if (typeof s.brightness === "number")
        setBrightnessDraft(s.brightness);

    if (typeof s.temperature === "number")
        setTemperatureDraft(s.temperature);

    if (typeof s.color_temperature === "number")
        setColorTempDraft(s.color_temperature);

    if (typeof s.fan_speed === "number")
        setFanSpeedDraft(s.fan_speed);

    if (typeof s.position === "number")
        setPositionDraft(s.position);

    if (typeof s.volume === "number")
        setVolumeDraft(s.volume);

    if (s.color)
        setColorDraft(s.color);

}, [liveControlDevice]);

const isOn = Boolean(
    state.power === true ||
    state.power === "on" ||
    state.power === 1 ||
    state.on === true
);


  if (isLoading && floors.length === 0) {
    return <LoadingSpinner />;
  }

  // Build tree
  const tree = floors.map(floor => {
    const rooms = (roomsByFloor[floor.id] || []).map(room => {
      const sections = (sectionsByRoom[room.id] || []).map(section => {
        const devices = (devicesByRoom[room.id] || []).filter(d => d.section_id === section.id).map(device => (
          <TreeNode
            key={device.id}
            label={`${device.name} (${device.category || 'device'})`}
            level={3}
            onControl={() => openControlModal(device)}
            onEdit={() => openModal('device', device)}
            onDelete={() => handleDelete('device', device.id)}
            type="device"
          />
        ));
        return (
          <TreeNode
            key={section.id}
            label={section.name}
            level={2}
            children={devices}
            onAdd={() => openModal('device', { section_id: section.id, room_id: room.id })}
            onEdit={() => openModal('section', section)}
            onDelete={() => handleDelete('section', section.id)}
            type="section"
          />
        );
      });
      // if no sections, show "Add Section"
      const sectionChildren = sections.length > 0 ? sections : [
        <div key="add-section" className="ml-8 text-sm text-gray-400 py-1">No sections, click + to add</div>
      ];
      return (
        <TreeNode
          key={room.id}
          label={`${room.room_number} (${room.room_type || 'Standard'})`}
          level={1}
          children={sectionChildren}
          onAdd={() => openModal('section', { room_id: room.id })}
          onEdit={() => openModal('room', room)}
          onDelete={() => handleDelete('room', room.id)}
          type="room"
        />
      );
    });
    const roomChildren = rooms.length > 0 ? rooms : [
      <div key="add-room" className="ml-4 text-sm text-gray-400 py-1">No rooms, click + to add</div>
    ];
    return (
      <TreeNode
        key={floor.id}
        label={`Floor ${floor.floor_number} - ${floor.name}`}
        level={0}
        children={roomChildren}
        onAdd={() => openModal('room', { floor_id: floor.id })}
        onEdit={() => openModal('floor', floor)}
        onDelete={() => handleDelete('floor', floor.id)}
        type="floor"
      />
    );
  });

  // BUG FIX: controlDevice was a one-time snapshot captured when the modal opened.
  // After a successful control command updated the device in the store, this modal
  // kept showing the old snapshot, so the toggle/slider looked like it "snapped back".
  // Re-resolve the live device from the store on every render instead.
  

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Hotel Structure</h2>
        <Button onClick={() => openModal('floor')}><Plus size={16} className="inline mr-1" /> Add Floor</Button>
      </div>
      <div className="bg-white rounded-card p-4 shadow-small">
        {tree.length === 0 ? (
          <EmptyState title="No floors yet" description="Add your first floor to start building" />
        ) : (
          tree
        )}
      </div>

      {/* Modal for create/edit */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingItem ? `Edit ${modalType}` : `Add ${modalType}`}
        size={modalType === 'device' ? 'max-w-2xl' : 'max-w-md'}
      >
        {modalType === 'floor' && (
          <div className="space-y-2">
            <label className="block text-sm">Floor Number</label>
            <input type="number" value={formData.floor_number ?? ''} onChange={(e) => setFormData({...formData, floor_number: e.target.value === '' ? '' : parseInt(e.target.value)})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Name</label>
            <input type="text" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full border rounded px-3 py-2" />
          </div>
        )}
        {modalType === 'room' && (
          <div className="space-y-2">
            <label className="block text-sm">Room Number</label>
            <input type="text" value={formData.room_number || ''} onChange={(e) => setFormData({...formData, room_number: e.target.value})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Room Type</label>
            <input type="text" value={formData.room_type || ''} onChange={(e) => setFormData({...formData, room_type: e.target.value})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Capacity</label>
            <input type="number" value={formData.capacity ?? ''} onChange={(e) => setFormData({...formData, capacity: e.target.value === '' ? '' : parseInt(e.target.value)})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Floor</label>
            <select value={formData.floor_id ?? ''} onChange={(e) => setFormData({...formData, floor_id: e.target.value === '' ? '' : parseInt(e.target.value)})} className="w-full border rounded px-3 py-2">
              <option value="">Select floor</option>
              {floors.map(f => <option key={f.id} value={f.id}>Floor {f.floor_number} - {f.name}</option>)}
            </select>
            <label className="block text-sm">Description (optional)</label>
            <input type="text" value={formData.description || ''} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full border rounded px-3 py-2" />
          </div>
        )}
        {modalType === 'section' && (
          <div className="space-y-2">
            <label className="block text-sm">Section Name</label>
            <input type="text" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Display Order</label>
            <input type="number" value={formData.display_order ?? 0} onChange={(e) => setFormData({...formData, display_order: e.target.value === '' ? 0 : parseInt(e.target.value)})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Room</label>
            <select value={formData.room_id ?? ''} onChange={(e) => setFormData({...formData, room_id: e.target.value === '' ? '' : parseInt(e.target.value)})} className="w-full border rounded px-3 py-2">
              <option value="">Select room</option>
              {floors.flatMap(f => (roomsByFloor[f.id] || []).map(r => <option key={r.id} value={r.id}>{r.room_number}</option>))}
            </select>
          </div>
        )}
        {modalType === 'device' && (
          <div className="space-y-2">
            <label className="block text-sm">Provider (Home Assistant, SL Bus, etc.)</label>
            <select
              value={formData.provider_id ?? ''}
              onChange={(e) => {
                const providerId = e.target.value === '' ? '' : parseInt(e.target.value);
                setFormData({ ...formData, provider_id: providerId, provider_device_id: formData.provider_id === providerId ? formData.provider_device_id : '' });
              }}
              className="w-full border rounded px-3 py-2"
            >
              <option value="">Select provider</option>
              {providers.map(p => <option key={p.id} value={p.id}>{p.name}{p.type ? ` (${p.type})` : ''}</option>)}
            </select>

            {formData.provider_id && (
              <div className="border border-gray-200 rounded p-3 bg-gray-50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Devices on this provider</span>
                  <Button variant="secondary" onClick={() => handleScanProvider(formData.provider_id)} disabled={discovering}>
                    <Search size={14} className="inline mr-1" /> {discovering ? 'Scanning...' : 'Scan for Devices'}
                  </Button>
                </div>
                {discoveredList.length === 0 ? (
                  <p className="text-xs text-gray-400">
                    Click "Scan for Devices" to automatically list every device this provider can see — then click one to map it.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto space-y-1">
                    {discoveredList.map((d) => {
                      const devId = String(d.device_id ?? d.provider_device_id ?? d.id ?? d.entity_id);
                      const isSelected = String(formData.provider_device_id) === devId;
                      return (
                        <button
                          type="button"
                          key={devId}
                          onClick={() => applyDiscoveredDevice(d)}
                          className={`w-full text-left px-2 py-1.5 rounded text-sm flex items-center justify-between border ${isSelected ? 'bg-primary/20 border-primary' : 'border-transparent hover:bg-gray-100'}`}
                        >
                          <span className="truncate">{d.name || d.friendly_name || devId}</span>
                          <span className="text-xs text-gray-400 shrink-0 ml-2">{d.category || d.type || d.domain || ''}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <label className="block text-sm">Device Name</label>
            <input type="text" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Category (light, climate, cover, etc.)</label>
            <input type="text" value={formData.category || ''} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Icon (emoji)</label>
            <input type="text" value={formData.icon || '💡'} onChange={(e) => setFormData({...formData, icon: e.target.value})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Capabilities (comma separated: on_off, brightness, temperature, etc.)</label>
            <input type="text" value={formData.capabilities ? formData.capabilities.join(',') : ''} onChange={(e) => setFormData({...formData, capabilities: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})} className="w-full border rounded px-3 py-2" />
            <label className="block text-sm">Provider Device ID</label>
            <input type="text" value={formData.provider_device_id || ''} onChange={(e) => setFormData({...formData, provider_device_id: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="Auto-filled when you pick a scanned device, or type manually" />
            <label className="block text-sm">Room</label>
            <select value={formData.room_id ?? ''} onChange={(e) => setFormData({...formData, room_id: e.target.value === '' ? '' : parseInt(e.target.value)})} className="w-full border rounded px-3 py-2">
              <option value="">Select room</option>
              {floors.flatMap(f => (roomsByFloor[f.id] || []).map(r => <option key={r.id} value={r.id}>{r.room_number}</option>))}
            </select>
            <label className="block text-sm">Section</label>
            <select value={formData.section_id ?? ''} onChange={(e) => setFormData({...formData, section_id: e.target.value === '' ? '' : parseInt(e.target.value)})} className="w-full border rounded px-3 py-2">
              <option value="">Select section</option>
              {formData.room_id && (sectionsByRoom[formData.room_id] || []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button onClick={handleSave}>Save</Button>
        </div>
      </Modal>

      {/* Device control panel: covers every capability the device reports, plus a raw
          command fallback for anything custom or for diagnosing a contract mismatch. */}
      <Modal isOpen={controlOpen} onClose={closeControlModal} title={liveControlDevice ? `Control: ${liveControlDevice.name}` : 'Control device'} size="max-w-lg">
        {liveControlDevice && (
          <div className="space-y-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-400">{liveControlDevice.category || 'device'} · Provider device {liveControlDevice.provider_device_id}</span>
              <button onClick={handleSync} disabled={controlBusy} className="text-xs text-primary hover:underline flex items-center gap-1">
                <RefreshCw size={12} className={controlBusy ? 'animate-spin' : ''} /> Sync state
              </button>
            </div>

            {lastControlError && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs rounded p-2 mb-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{lastControlError}</span>
              </div>
            )}

            {capSet.has('on_off') && (
              <ToggleRow
                label="Power"
                icon={Power}
                on={isOn}
                busy={controlBusy}
                onToggle={() => sendControl(isOn ? 'turn_off' : 'turn_on')}
              />
            )}

            {capSet.has('brightness') && (
              <div className="py-2 border-t border-gray-100">
                <div className="flex items-center justify-between text-sm text-gray-700 mb-1">
                  <span className="flex items-center gap-2"><Sun size={16} className="text-gray-400" /> Brightness</span>
                  <span>{brightnessDraft}%</span>
                </div>
                <input
                  type="range" min={0} max={100} value={brightnessDraft} disabled={controlBusy}
                  onChange={(e) => setBrightnessDraft(parseInt(e.target.value))}
                  onMouseUp={(e) => sendControl('set_brightness', parseInt(e.target.value))}
onTouchEnd={(e) => sendControl('set_brightness', parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            {capSet.has('color_temperature') && (
              <div className="py-2 border-t border-gray-100">
                <div className="flex items-center justify-between text-sm text-gray-700 mb-1">
                  <span className="flex items-center gap-2"><Sun size={16} className="text-gray-400" /> Color Temperature</span>
                  <span>{colorTempDraft} K</span>
                </div>
                <input
    type="range"
    min={2000}
    max={6500}
    step={100}
    value={colorTempDraft}
    disabled={controlBusy}
    onChange={(e) => setColorTempDraft(parseInt(e.target.value))}
    onMouseUp={(e) =>
        sendControl(
            'set_color_temperature',
            parseInt(e.target.value)
        )
    }
    onTouchEnd={(e) =>
        sendControl(
            'set_color_temperature',
            parseInt(e.target.value)
        )
    }
    className="w-full"
/>
                <div className="flex justify-between text-[10px] text-gray-400"><span>Warm</span><span>Cool</span></div>
              </div>
            )}

            {capSet.has('color') && (
              <div className="py-2 border-t border-gray-100 flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-gray-700"><Palette size={16} className="text-gray-400" /> Color</span>
                <input
                  type="color" value={colorDraft} disabled={controlBusy}
                  onChange={(e) => setColorDraft(e.target.value)}
                  onBlur={(e) => sendControl('set_color', e.target.value)}
                  className="h-8 w-14 border rounded cursor-pointer"
                />
              </div>
            )}


            {capSet.has('fan_speed') && (
              <div className="py-2 border-t border-gray-100">
                <div className="flex items-center justify-between text-sm text-gray-700 mb-1">
                  <span className="flex items-center gap-2"><Wind size={16} className="text-gray-400" /> Fan Speed</span>
                  <span>{fanSpeedDraft}%</span>
                </div>
                <input
                  type="range" min={0} max={100} value={fanSpeedDraft} disabled={controlBusy}
                  onChange={(e) => setFanSpeedDraft(parseInt(e.target.value))}
                  onMouseUp={(e) => sendControl('set_fan_speed', parseInt(e.target.value))}
                  onTouchEnd={(e) => sendControl('set_fan_speed', parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            {capSet.has('position') && (
              <div className="py-2 border-t border-gray-100">
                <div className="flex items-center justify-between text-sm text-gray-700 mb-2">
                  <span className="text-sm text-gray-700">Curtain / Cover</span>
                  <div className="flex gap-2">
                    <Button variant="secondary" disabled={controlBusy} onClick={() => { setPositionDraft(0); sendControl('close'); }}>Close</Button>
                    <Button variant="secondary" disabled={controlBusy} onClick={() => { setPositionDraft(100); sendControl('open'); }}>Open</Button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1"><span>Position</span><span>{positionDraft}%</span></div>
                <input
                  type="range" min={0} max={100} value={positionDraft} disabled={controlBusy}
                  onChange={(e) => setPositionDraft(parseInt(e.target.value))}
                  onMouseUp={(e) => sendControl('set_position', parseInt(e.target.value))}
                  onTouchEnd={(e) => sendControl('set_position', parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            {capSet.has('lock_unlock') && (
              <div className="py-2 border-t border-gray-100 flex items-center justify-between">
                <span className="text-sm text-gray-700">Lock</span>
                <div className="flex gap-2">
                  <Button variant="secondary" disabled={controlBusy} onClick={() => sendControl('lock')}><Lock size={14} className="inline mr-1" /> Lock</Button>
                  <Button variant="secondary" disabled={controlBusy} onClick={() => sendControl('unlock')}><Unlock size={14} className="inline mr-1" /> Unlock</Button>
                </div>
              </div>
            )}

            {capSet.has('volume') && (
              <div className="py-2 border-t border-gray-100">
                <div className="flex items-center justify-between text-sm text-gray-700 mb-1">
                  <span className="flex items-center gap-2"><Volume2 size={16} className="text-gray-400" /> Volume</span>
                  <span>{volumeDraft}%</span>
                </div>
                <input
                  type="range" min={0} max={100} value={volumeDraft} disabled={controlBusy}
                  onChange={(e) => setVolumeDraft(parseInt(e.target.value))}
                  onMouseUp={(e) => sendControl('set_volume', parseInt(e.target.value))}
                  onTouchEnd={(e) => sendControl('set_volume', parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            {capSet.has('mute') && (
              <ToggleRow
                label="Mute"
                icon={VolumeX}
                on={!!liveControlDevice?.current_state?.muted}
                busy={controlBusy}
                onToggle={() => sendControl(liveControlDevice?.current_state?.muted ? 'unmute' : 'mute')}
              />
            )}

            {/* Any capability the device reports that we don't have a dedicated control
                for yet still gets a working control — text value + Send — so nothing
                the device supports is ever unreachable from the admin UI. */}
            {unknownCaps.map((cap) => (
              <UnknownCapabilityRow key={cap} capability={cap} busy={controlBusy} onSend={(value) => sendControl(cap, value)} />
            ))}

            <div className="pt-3 mt-2 border-t border-gray-200">
              <button className="text-xs text-gray-400 hover:text-gray-600" onClick={() => setShowRawPanel((v) => !v)}>
                {showRawPanel ? 'Hide' : 'Show'} advanced / raw command
              </button>
              {showRawPanel && (
                <div className="mt-2 space-y-2 bg-gray-50 border border-gray-200 rounded p-3">
                  <p className="text-xs text-gray-400">
                    Sends <code>{'{ action, value }'}</code> to <code>POST /admin/devices/{liveControlDevice.id}/control</code> —
                    useful for an action name not covered above, or for a capability with no dedicated control yet.
                  </p>
                  <input
                    type="text" placeholder="action (e.g. turn_on, set_brightness, open)" value={rawActionType}
                    onChange={(e) => setRawActionType(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm"
                  />
                  <textarea
                    placeholder='value — a number, string, or JSON object (e.g. 75 or {"r":255})' value={rawActionData}
                    onChange={(e) => setRawActionData(e.target.value)} rows={2} className="w-full border rounded px-2 py-1.5 text-sm font-mono"
                  />
                  <Button variant="secondary" disabled={controlBusy} onClick={sendRawControl} className="w-full">
                    {controlBusy ? 'Sending...' : 'Send Raw Command'}
                  </Button>
                </div>
              )}
            </div>

            <div className="flex justify-end mt-4">
              <Button variant="secondary" onClick={closeControlModal}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, itemId: null, onConfirm: null })}
        onConfirm={confirmDialog.onConfirm || (() => {})}
        title="Confirm Delete"
        message="Are you sure you want to delete this item? This action cannot be undone."
      />
    </div>
  );
};

export default PhysicalStructure;
