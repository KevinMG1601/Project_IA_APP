import React from 'react';
import { Icon } from '@iconify/react';
import Modal from './Modal';
import './ConfirmModal.css';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  type = 'warning',
  isLoading = false
}: ConfirmModalProps) {
  const getIcon = () => {
    switch (type) {
      case 'danger':
        return <Icon icon="tabler:alert-triangle" width="48" height="48" color="#dc2626" />;
      case 'warning':
        return <Icon icon="tabler:alert-circle" width="48" height="48" color="#d97706" />;
      case 'info':
        return <Icon icon="tabler:info-circle" width="48" height="48" color="#2563eb" />;
      default:
        return <Icon icon="tabler:alert-circle" width="48" height="48" color="#d97706" />;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} className={`modal-confirm modal-${type}`}>
      <div className="confirm-modal-content">
        <div className="confirm-icon">
          {getIcon()}
        </div>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn btn-${type}`}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Icon icon="tabler:loader-2" width="16" height="16" className="animate-spin" />
                Procesando...
              </>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}





