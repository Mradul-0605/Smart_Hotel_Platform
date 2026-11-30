import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  fetchExperiences, 
  addExperience, 
  editExperience, 
  removeExperience, 
  addExperienceAction, 
  removeExperienceAction, 
  assignExperienceToRoom, 
  unassignExperienceFromRoom, 
  executeExperienceInRoom, 
  clearExecutionResult 
} from '../../store/slices/experiencesSlice';
import { fetchFloors } from '../../store/slices/floorsSlice';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { Plus, Edit, Trash, Play, Link, Unlink, ChevronUp, ChevronDown, X } from 'lucide-react';

// ✅ Device Categories with their available actions
const DEVICE_CATEGORIES = [
  { value: 'light', label: '💡 Light' },
  { value: 'fan', label: '🌀 Fan' },
  { value: 'climate', label: '🌡️ AC / Climate' },
  { value: 'cover', label: '🪟 Curtain / Cover' },
  { value: 'media_player', label: '📺 TV / Media' },
  { value: 'switch', label: '🔌 Switch' },
  { value: 'outlet', label: '🔌 Outlet' },
  { value: 'controller', label: '🎮 Controller' },
];

// ✅ Actions available for each category
const ACTIONS_BY_CATEGORY = {
  light: [
    { value: 'turn_on', label: 'Turn On' },
    { value: 'turn_off', label: 'Turn Off' },
    { value: 'set_brightness', label: 'Set Brightness', hasValue: true, valueType: 'number', min: 0, max: 100, unit: '%' },
    { value: 'set_color_temperature', label: 'Set Color Temperature', hasValue: true, valueType: 'number', min: 2000, max: 6500, unit: 'K' },
    { value: 'set_color', label: 'Set Color', hasValue: true, valueType: 'color' },
  ],
  fan: [
    { value: 'turn_on', label: 'Turn On' },
    { value: 'turn_off', label: 'Turn Off' },
    { value: 'set_speed', label: 'Set Speed', hasValue: true, valueType: 'number', min: 1, max: 6, unit: '' },
    { value: 'sleep_on', label: 'Sleep Mode On' },
    { value: 'sleep_off', label: 'Sleep Mode Off' },
  ],
  climate: [
    { value: 'turn_on', label: 'Turn On' },
    { value: 'turn_off', label: 'Turn Off' },
    { value: 'set_temperature', label: 'Set Temperature', hasValue: true, valueType: 'number', min: 16, max: 30, unit: '°C' },
    { value: 'set_mode', label: 'Set Mode', hasValue: true, valueType: 'select', options: ['auto', 'cool', 'heat', 'fan_only', 'dry'] },
  ],
  cover: [
    { value: 'open', label: 'Open' },
    { value: 'close', label: 'Close' },
    { value: 'set_position', label: 'Set Position', hasValue: true, valueType: 'number', min: 0, max: 100, unit: '%' },
  ],
  media_player: [
    { value: 'turn_on', label: 'Turn On' },
    { value: 'turn_off', label: 'Turn Off' },
    { value: 'set_volume', label: 'Set Volume', hasValue: true, valueType: 'number', min: 0, max: 100, unit: '%' },
    { value: 'mute', label: 'Mute' },
    { value: 'unmute', label: 'Unmute' },
  ],
  switch: [
    { value: 'turn_on', label: 'Turn On' },
    { value: 'turn_off', label: 'Turn Off' },
  ],
  outlet: [
    { value: 'turn_on', label: 'Turn On' },
    { value: 'turn_off', label: 'Turn Off' },
  ],
  controller: [
    { value: 'turn_on', label: 'Turn On' },
    { value: 'turn_off', label: 'Turn Off' },
  ],
};

// ✅ Get default action data based on action type
const getDefaultActionData = (actionType) => {
  const defaults = {
    'set_brightness': { brightness: 80 },
    'set_color_temperature': { color_temperature: 4000 },
    'set_color': { color: '#ffffff' },
    'set_speed': { speed: 3 },
    'set_temperature': { temperature: 24 },
    'set_mode': { mode: 'auto' },
    'set_position': { position: 50 },
    'set_volume': { volume: 50 },
  };
  return defaults[actionType] || {};
};

const Experiences = () => {
  const dispatch = useDispatch();
  const experiences = useSelector((state) => state.experiences.list);
  const floors = useSelector((state) => state.floors.data);
  const isLoading = useSelector((state) => state.experiences.isLoading);
  const executionResult = useSelector((state) => state.experiences.executionResult);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', icon: '🎬', display_order: 0 });
  const [actions, setActions] = useState([]);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, itemId: null, onConfirm: null });
  const [assignModal, setAssignModal] = useState({ open: false, expId: null });
  const [selectedRoom, setSelectedRoom] = useState('');
  const [expandedAction, setExpandedAction] = useState(null);

  useEffect(() => {
    dispatch(fetchExperiences());
    dispatch(fetchFloors());
  }, [dispatch]);

  useEffect(() => {
    if (executionResult) {
      setTimeout(() => dispatch(clearExecutionResult()), 5000);
    }
  }, [executionResult, dispatch]);

  const openEditModal = (exp = null) => {
    if (exp) {
      setEditingExp(exp);
      setFormData({ 
        name: exp.name, 
        description: exp.description || '', 
        icon: exp.icon || '🎬', 
        display_order: exp.display_order || 0 
      });
      setActions(exp.ExperienceActions || []);
    } else {
      setEditingExp(null);
      setFormData({ name: '', description: '', icon: '🎬', display_order: 0 });
      setActions([]);
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingExp(null);
    setActions([]);
  };

  const handleSaveExperience = async () => {
    const data = { ...formData, actions };
    if (editingExp) {
      await dispatch(editExperience({ id: editingExp.id, data }));
    } else {
      await dispatch(addExperience(data));
    }
    closeModal();
  };

  const handleDelete = (id) => {
    setConfirmDialog({
      isOpen: true,
      itemId: id,
      onConfirm: async () => {
        await dispatch(removeExperience(id));
        setConfirmDialog({ isOpen: false, itemId: null, onConfirm: null });
      }
    });
  };

  // ✅ ADD ACTION
  const handleAddAction = () => {
    const newAction = {
      device_category: 'light',
      action_type: 'turn_on',
      action_data: {},
      delay_ms: 0,
      order_index: actions.length
    };
    setActions([...actions, newAction]);
    setExpandedAction(actions.length);
  };

  // ✅ REMOVE ACTION
  const handleRemoveAction = (idx) => {
    setActions(actions.filter((_, i) => i !== idx));
    if (expandedAction === idx) setExpandedAction(null);
  };

  // ✅ MOVE ACTION UP
  const moveActionUp = (idx) => {
    if (idx === 0) return;
    const newActions = [...actions];
    [newActions[idx - 1], newActions[idx]] = [newActions[idx], newActions[idx - 1]];
    setActions(newActions);
  };

  // ✅ MOVE ACTION DOWN
  const moveActionDown = (idx) => {
    if (idx === actions.length - 1) return;
    const newActions = [...actions];
    [newActions[idx + 1], newActions[idx]] = [newActions[idx], newActions[idx + 1]];
    setActions(newActions);
  };

  // ✅ UPDATE ACTION
  const handleActionChange = (idx, field, value) => {
    const newActions = [...actions];
    
    if (field === 'device_category') {
      // Reset action_type when category changes
      newActions[idx].device_category = value;
      newActions[idx].action_type = 'turn_on';
      newActions[idx].action_data = {};
    } else if (field === 'action_type') {
      newActions[idx].action_type = value;
      newActions[idx].action_data = getDefaultActionData(value);
    } else if (field === 'action_data') {
      newActions[idx].action_data = { ...newActions[idx].action_data, ...value };
    } else if (field === 'delay_ms') {
      newActions[idx].delay_ms = parseInt(value) || 0;
    } else {
      newActions[idx][field] = value;
    }
    
    setActions(newActions);
  };

  // ✅ GET ACTION CONFIG
  const getActionConfig = (category, actionType) => {
    const actionsList = ACTIONS_BY_CATEGORY[category] || [];
    return actionsList.find(a => a.value === actionType);
  };

  // ✅ RENDER ACTION VALUE INPUT
  const renderActionValueInput = (action, idx) => {
    const config = getActionConfig(action.device_category, action.action_type);
    if (!config || !config.hasValue) return null;

    const value = action.action_data[config.value] || '';

    if (config.valueType === 'number') {
      return (
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">{config.label}:</label>
          <input
            type="range"
            min={config.min || 0}
            max={config.max || 100}
            value={value}
            onChange={(e) => handleActionChange(idx, 'action_data', { [config.value]: parseInt(e.target.value) })}
            className="w-32"
          />
          <span className="text-sm font-medium w-12">{value}{config.unit || ''}</span>
        </div>
      );
    }

    if (config.valueType === 'select') {
      return (
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">{config.label}:</label>
          <select
            value={value || config.options[0]}
            onChange={(e) => handleActionChange(idx, 'action_data', { [config.value]: e.target.value })}
            className="border rounded px-2 py-1 text-sm"
          >
            {config.options.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      );
    }

    if (config.valueType === 'color') {
      return (
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">{config.label}:</label>
          <input
            type="color"
            value={value || '#ffffff'}
            onChange={(e) => handleActionChange(idx, 'action_data', { [config.value]: e.target.value })}
            className="w-10 h-10 border rounded cursor-pointer"
          />
          <span className="text-sm text-gray-500">{value || '#ffffff'}</span>
        </div>
      );
    }

    return null;
  };

  const handleAssign = (expId) => {
    setAssignModal({ open: true, expId });
    setSelectedRoom('');
  };

  const handleAssignConfirm = async () => {
    if (!selectedRoom) return;
    await dispatch(assignExperienceToRoom({ experienceId: assignModal.expId, roomId: parseInt(selectedRoom) }));
    setAssignModal({ open: false, expId: null });
  };

  const handleUnassign = (expId, roomId) => {
    dispatch(unassignExperienceFromRoom({ experienceId: expId, roomId }));
  };

  const handleExecute = (expId) => {
    const roomId = prompt('Enter room ID to execute this experience in:');
    if (roomId) {
      dispatch(executeExperienceInRoom({ experienceId: expId, roomId: parseInt(roomId) }));
    }
  };

  const allRooms = floors.flatMap(f => f.Rooms || []);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Experiences (Presets)</h2>
        <Button onClick={() => openEditModal()}><Plus size={16} className="inline mr-1" /> Create Experience</Button>
      </div>
      
      {isLoading && <LoadingSpinner />}
      
      {!isLoading && experiences.length === 0 && (
        <EmptyState title="No experiences" description="Create your first room preset" />
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {experiences.map(exp => (
          <div key={exp.id} className="bg-white rounded-card shadow-small p-4 border border-gray-100 hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-2xl">{exp.icon || '🎬'}</div>
                <h3 className="font-semibold">{exp.name}</h3>
                <p className="text-sm text-gray-500">{exp.description}</p>
                <div className="mt-1 text-xs text-gray-400">{exp.ExperienceActions?.length || 0} actions</div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEditModal(exp)} className="p-1 text-gray-500 hover:text-gray-700" title="Edit"><Edit size={16} /></button>
                <button onClick={() => handleDelete(exp.id)} className="p-1 text-red-500 hover:text-red-700" title="Delete"><Trash size={16} /></button>
                <button onClick={() => handleExecute(exp.id)} className="p-1 text-primary hover:text-primary/70" title="Execute"><Play size={16} /></button>
                <button onClick={() => handleAssign(exp.id)} className="p-1 text-blue-500 hover:text-blue-700" title="Assign to Room"><Link size={16} /></button>
              </div>
            </div>
            {/* Show action preview */}
            {exp.ExperienceActions && exp.ExperienceActions.length > 0 && (
              <div className="mt-2 text-xs text-gray-500 border-t pt-2">
                {exp.ExperienceActions.slice(0, 3).map((a, i) => (
                  <span key={i} className="inline-block bg-gray-100 rounded px-2 py-0.5 mr-1 mb-1">
                    {a.device_category}: {a.action_type}
                  </span>
                ))}
                {exp.ExperienceActions.length > 3 && (
                  <span className="text-gray-400">+{exp.ExperienceActions.length - 3} more</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Execution result */}
      {executionResult && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
          <p><strong>✅ Execution:</strong> {executionResult.experience} in room {executionResult.roomId}</p>
          <pre className="text-xs mt-1">{JSON.stringify(executionResult.results, null, 2)}</pre>
        </div>
      )}

      {/* ============================================ */}
      {/* ✅ EXPERIENCE BUILDER MODAL - VISUAL */}
      {/* ============================================ */}
      <Modal isOpen={modalOpen} onClose={closeModal} title={editingExp ? '✏️ Edit Experience' : '✨ Create Experience'} size="max-w-3xl">
        <div className="space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">Name *</label>
              <input 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                placeholder="e.g. Welcome Mode"
                className="w-full border rounded px-3 py-2" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Icon</label>
              <input 
                value={formData.icon} 
                onChange={(e) => setFormData({...formData, icon: e.target.value})} 
                placeholder="🎬"
                className="w-full border rounded px-3 py-2" 
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <input 
              value={formData.description} 
              onChange={(e) => setFormData({...formData, description: e.target.value})} 
              placeholder="What does this experience do?"
              className="w-full border rounded px-3 py-2" 
            />
          </div>

          <hr />

          {/* Actions Section */}
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-700">🎯 Actions</h4>
            <Button onClick={handleAddAction} size="sm">
              <Plus size={14} className="inline mr-1" /> Add Action
            </Button>
          </div>

          {actions.length === 0 && (
            <div className="text-center py-6 text-gray-400 border-2 border-dashed rounded">
              <p>No actions yet. Click "Add Action" to build your experience.</p>
            </div>
          )}

          {/* Action List */}
          {actions.map((act, idx) => {
            const config = getActionConfig(act.device_category, act.action_type);
            const availableActions = ACTIONS_BY_CATEGORY[act.device_category] || [];

            return (
              <div key={idx} className="border rounded p-3 bg-gray-50 hover:bg-gray-100 transition">
                <div className="flex items-center gap-2">
                  {/* Order Number */}
                  <span className="text-sm font-medium text-gray-400 w-6">#{idx + 1}</span>

                  {/* Category Dropdown */}
                  <select
                    value={act.device_category}
                    onChange={(e) => handleActionChange(idx, 'device_category', e.target.value)}
                    className="border rounded px-2 py-1 text-sm bg-white"
                  >
                    {DEVICE_CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>

                  {/* Action Dropdown */}
                  <select
                    value={act.action_type}
                    onChange={(e) => handleActionChange(idx, 'action_type', e.target.value)}
                    className="border rounded px-2 py-1 text-sm bg-white flex-1"
                  >
                    {availableActions.map(a => (
                      <option key={a.value} value={a.value}>{a.label}</option>
                    ))}
                  </select>

                  {/* Delay */}
                  <div className="flex items-center gap-1">
                    <label className="text-xs text-gray-500">Delay</label>
                    <input
                      type="number"
                      value={act.delay_ms || 0}
                      onChange={(e) => handleActionChange(idx, 'delay_ms', parseInt(e.target.value))}
                      className="w-16 border rounded px-1 py-1 text-sm"
                      min="0"
                      step="100"
                    />
                    <span className="text-xs text-gray-400">ms</span>
                  </div>

                  {/* Action Buttons */}
                  <button 
                    onClick={() => moveActionUp(idx)} 
                    disabled={idx === 0}
                    className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button 
                    onClick={() => moveActionDown(idx)} 
                    disabled={idx === actions.length - 1}
                    className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ChevronDown size={16} />
                  </button>
                  <button 
                    onClick={() => handleRemoveAction(idx)} 
                    className="p-1 text-red-400 hover:text-red-600"
                    title="Remove"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* ✅ Action Value Input (conditional) */}
                {config?.hasValue && (
                  <div className="mt-2 pl-6">
                    {renderActionValueInput(act, idx)}
                  </div>
                )}

                {/* Action Preview */}
                <div className="mt-1 text-xs text-gray-400 pl-6">
                  <span className="font-mono">
                    {act.device_category} → {act.action_type}
                    {config?.hasValue && Object.keys(act.action_data).length > 0 && (
                      <span className="text-gray-500"> = {JSON.stringify(act.action_data)}</span>
                    )}
                    {act.delay_ms > 0 && (
                      <span className="text-blue-400"> ⏱️ {act.delay_ms}ms</span>
                    )}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Save/Cancel */}
          <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button onClick={handleSaveExperience}>💾 Save Experience</Button>
          </div>
        </div>
      </Modal>

      {/* Assign Modal */}
      <Modal isOpen={assignModal.open} onClose={() => setAssignModal({ open: false, expId: null })} title="Assign Experience to Room">
        <div>
          <label className="block text-sm font-medium text-gray-700">Select Room</label>
          <select value={selectedRoom} onChange={(e) => setSelectedRoom(e.target.value)} className="w-full border rounded px-3 py-2 mt-1">
            <option value="">-- Choose a room --</option>
            {allRooms.map(r => <option key={r.id} value={r.id}>Room {r.room_number}</option>)}
          </select>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setAssignModal({ open: false, expId: null })}>Cancel</Button>
            <Button onClick={handleAssignConfirm}>Assign</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, itemId: null, onConfirm: null })}
        onConfirm={confirmDialog.onConfirm || (() => {})}
        title="Delete Experience"
        message="This will permanently delete the experience and all its actions."
      />
    </div>
  );
};

export default Experiences;