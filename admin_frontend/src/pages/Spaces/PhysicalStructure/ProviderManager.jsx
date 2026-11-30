import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProviders, addProvider, editProvider, removeProvider, reconnectProviderAction, reinitializeAllProviders, autoDiscoverAllProviders } from '../../../store/slices/providersSlice';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import Modal from '../../../components/common/Modal';
import Input from '../../../components/common/Input';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { Plus, Edit, Trash2, RefreshCw, Wifi, WifiOff } from 'lucide-react';

const ProviderManager = () => {
  const dispatch = useDispatch();
  const { data: providers, isLoading } = useSelector((state) => state.providers);
  const [showModal, setShowModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [form, setForm] = useState({
    type: 'sl_bus',
    name: '',
    config: { email: '', password: '', uuid: '', isLocal: false, gatewayIp: '' }, // ✅ Added uuid
  });
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    dispatch(fetchProviders());
  }, [dispatch]);

  const handleAdd = () => {
    setEditingProvider(null);
    setForm({ 
      type: 'sl_bus', 
      name: '', 
      config: { email: '', password: '', uuid: '', isLocal: false, gatewayIp: '' } // ✅ Added uuid
    });
    setShowModal(true);
  };

  const handleEdit = (provider) => {
    setEditingProvider(provider);
    setForm({
      type: provider.type,
      name: provider.name,
      config: provider.config || { email: '', password: '', uuid: '', isLocal: false, gatewayIp: '' }, // ✅ Added uuid
    });
    setShowModal(true);
  };

  const handleDelete = (id) => {
    setConfirmDelete({ id, message: 'Delete this provider? All devices mapped to it must be removed first.' });
  };

  const submitProvider = async () => {
    // ✅ Validate UUID for cloud mode
    if (form.type === 'sl_bus' && !form.config.isLocal && !form.config.uuid) {
      alert('UUID is required for SL Bus Cloud mode');
      return;
    }

    if (editingProvider) {
      await dispatch(editProvider({ id: editingProvider.id, data: form }));
    } else {
      await dispatch(addProvider(form));
    }
    setShowModal(false);
    dispatch(fetchProviders());
  };

  const handleReconnect = async (id) => {
    await dispatch(reconnectProviderAction(id));
    dispatch(fetchProviders());
  };

  const handleReinitialize = async () => {
    await dispatch(reinitializeAllProviders());
    dispatch(fetchProviders());
  };

  const handleAutoDiscover = async () => {
    await dispatch(autoDiscoverAllProviders());
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Providers</h3>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleReinitialize}><RefreshCw size={16} className="mr-1" /> Reinit</Button>
          <Button variant="secondary" onClick={handleAutoDiscover}>Auto-Discover</Button>
          <Button onClick={handleAdd}><Plus size={16} className="mr-1" /> Add Provider</Button>
        </div>
      </div>
      {providers.length === 0 ? (
        <p className="text-gray-500">No providers configured</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {providers.map((p) => (
            <Card key={p.id} className="p-4 flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-xs bg-gray-200 px-2 py-0.5 rounded">{p.type}</span>
                  {p.status === 'connected' ? (
                    <Wifi size={14} className="text-success" />
                  ) : (
                    <WifiOff size={14} className="text-red-500" />
                  )}
                </div>
                {/* ✅ Show UUID if it exists */}
                {p.type === 'sl_bus' && p.uuid && (
                  <p className="text-xs text-gray-400 mt-1 font-mono">
                    UUID: {p.uuid}
                  </p>
                )}
                <p className="text-sm text-gray-500">Status: {p.status || 'unknown'}</p>
              </div>
              <div className="flex gap-1">
                <Button variant="secondary" size="sm" onClick={() => handleReconnect(p.id)}>
                  <RefreshCw size={12} />
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleEdit(p)}>
                  <Edit size={12} />
                </Button>
                <Button variant="danger" size="sm" onClick={() => handleDelete(p.id)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingProvider ? 'Edit Provider' : 'Add Provider'}>
        <Input 
          label="Name" 
          value={form.name} 
          onChange={(e) => setForm({...form, name: e.target.value})} 
        />
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
          <select
            value={form.type}
            onChange={(e) => setForm({
              ...form, 
              type: e.target.value, 
              config: e.target.value === 'atomberg' ? {} : { email: '', password: '', uuid: '', isLocal: false, gatewayIp: '' }
            })}
            className="w-full border border-gray-300 rounded-lg px-4 py-3"
          >
            <option value="sl_bus">SL BUS</option>
            <option value="home_assistant">Home Assistant</option>
            <option value="atomberg">Atomberg</option>
          </select>
        </div>

        {form.type === 'sl_bus' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Connection Mode</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, config: { ...form.config, isLocal: false } })}
                  className={`flex-1 border rounded-lg px-4 py-2 text-sm font-medium transition ${
                    !form.config.isLocal ? 'border-primary bg-primary/10 text-primary' : 'border-gray-300 text-gray-600'
                  }`}
                >
                  Cloud
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, config: { ...form.config, isLocal: true } })}
                  className={`flex-1 border rounded-lg px-4 py-2 text-sm font-medium transition ${
                    form.config.isLocal ? 'border-primary bg-primary/10 text-primary' : 'border-gray-300 text-gray-600'
                  }`}
                >
                  Local Gateway
                </button>
              </div>
            </div>

            <Input 
              label="Email" 
              value={form.config.email || ''} 
              onChange={(e) => setForm({...form, config: {...form.config, email: e.target.value}})} 
            />

            <Input 
              label="Password" 
              type="password" 
              value={form.config.password || ''} 
              onChange={(e) => setForm({...form, config: {...form.config, password: e.target.value}})} 
            />

            {/* ✅ UUID FIELD - Only show for Cloud mode */}
            {!form.config.isLocal && (
              <div className="mb-4">
                <Input 
                  label="UUID" 
                  required
                  placeholder="e.g., 3834393432011971a841f4184521"
                  value={form.config.uuid || ''} 
                  onChange={(e) => setForm({...form, config: {...form.config, uuid: e.target.value}})} 
                />
                <p className="text-xs text-gray-400 mt-1">
                  Find the UUID in your SL Bus app or gateway settings
                </p>
              </div>
            )}

            {form.config.isLocal && (
              <Input
                label="Gateway IP"
                placeholder="192.168.1.50"
                value={form.config.gatewayIp || ''}
                onChange={(e) => setForm({...form, config: {...form.config, gatewayIp: e.target.value}})}
              />
            )}
          </>
        )}

        {form.type === 'home_assistant' && (
          <>
            <Input 
              label="URL" 
              value={form.config.url || ''} 
              onChange={(e) => setForm({...form, config: {...form.config, url: e.target.value}})} 
            />
            <Input 
              label="Token" 
              type="password" 
              value={form.config.token || ''} 
              onChange={(e) => setForm({...form, config: {...form.config, token: e.target.value}})} 
            />
          </>
        )}

        {form.type === 'atomberg' && (
          <p className="text-sm text-gray-500">
            Atomberg uses the API key and refresh token configured on the server (.env) — no fields needed here.
          </p>
        )}

        <div className="flex justify-end gap-3 mt-4">
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
          <Button onClick={submitProvider}>Save</Button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          await dispatch(removeProvider(confirmDelete.id));
          dispatch(fetchProviders());
          setConfirmDelete(null);
        }}
        title="Confirm Delete"
        message={confirmDelete?.message || 'Delete this provider?'}
        confirmText="Delete"
      />
    </div>
  );
};

export default ProviderManager;