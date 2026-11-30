import React from 'react';
import Modal from './Modal';

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Confirm', cancelText = 'Cancel' }) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="max-w-sm">
      <p className="text-gray-600 mb-4">{message}</p>
      <div className="flex justify-end gap-3">
        <button onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-button text-gray-700 hover:bg-gray-50">
          {cancelText}
        </button>
        <button onClick={onConfirm} className="px-4 py-2 bg-primary text-gray-800 rounded-button font-semibold hover:bg-opacity-90">
          {confirmText}
        </button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;