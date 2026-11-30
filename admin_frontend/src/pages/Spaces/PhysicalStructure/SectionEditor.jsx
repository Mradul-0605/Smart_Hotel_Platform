import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { addSection, editSection } from '../../../store/slices/sectionsSlice';
import Modal from '../../../components/common/Modal';
import Input from '../../../components/common/Input';
import Button from '../../../components/common/Button';

const SectionEditor = ({ isOpen, onClose, section, onSave }) => {
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    room_id: '',
    name: '',
    display_order: 0,
  });

  useEffect(() => {
    if (section) {
      if (section.mode === 'add') {
        setForm({ ...form, room_id: section.roomId });
      } else {
        setForm({
          room_id: section.room_id,
          name: section.name,
          display_order: section.display_order || 0,
        });
      }
    }
  }, [section]);

  const handleSubmit = async () => {
    if (section && section.mode === 'add') {
      await dispatch(addSection(form));
    } else if (section && section.id) {
      await dispatch(editSection({ id: section.id, data: form }));
    }
    onSave();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={section?.mode === 'add' ? 'Add Section' : 'Edit Section'}>
      <Input label="Name" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
      <Input label="Display Order" type="number" value={form.display_order} onChange={(e) => setForm({...form, display_order: parseInt(e.target.value)})} />
      <div className="flex justify-end gap-3 mt-4">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit}>Save</Button>
      </div>
    </Modal>
  );
};

export default SectionEditor;