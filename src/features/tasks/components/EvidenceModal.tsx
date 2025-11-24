import './EvidenceModal.css';

interface EvidenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  taskTitle: string;
}

export function EvidenceModal({ isOpen, onClose, imageUrl, taskTitle }: EvidenceModalProps) {
  if (!isOpen) return null;

  return (
    <div className="evidence-modal-overlay" onClick={onClose}>
      <div className="evidence-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="evidence-modal-header">
          <h3>Evidencia: {taskTitle}</h3>
          <button 
            className="evidence-modal-close" 
            onClick={onClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
        
        <div className="evidence-modal-body">
          <img 
            src={imageUrl} 
            alt={`Evidencia de ${taskTitle}`}
            className="evidence-image"
            onError={(e) => {
              console.error('Error cargando imagen:', e);
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default EvidenceModal;