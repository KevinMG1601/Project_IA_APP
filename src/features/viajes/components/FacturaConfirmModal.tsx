import { useState, useEffect } from "react";
import "../../../shared/components/Modal.css";
import "./FacturaConfirmModal.css";

interface FacturaConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: FacturaFormData) => void;
  imagePreview?: string | null;
  imageUrl?: string | null; // URL de la imagen ya subida a Storage
  userId?: string | null; // ID del usuario
  viajeId?: string | null; // ID del viaje
  viaje?: any | null; // Objeto completo del viaje para asegurar que esté disponible
  loading?: boolean;
  uploadingImage?: boolean;
  extractingData?: boolean;
  initialData?: FacturaFormData | null;
}

export interface FacturaFormData {
  categoria: string;
  fecha: string;
  nit: string;
  razon: string;
  total: string;
  iva_porcentaje: string;
  iva_valor: string;
}

const DEFAULT_DATA: FacturaFormData = {
  categoria: "other",
  fecha: "",
  nit: "",
  razon: "",
  total: "",
  iva_porcentaje: "",
  iva_valor: "",
};

export function FacturaConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  imagePreview,
  imageUrl,
  userId,
  viajeId,
  loading = false,
  uploadingImage = false,
  extractingData = false,
  initialData = null,
}: FacturaConfirmModalProps) {
  const [formData, setFormData] = useState<FacturaFormData>(DEFAULT_DATA);

  useEffect(() => {
    if (isOpen) {
      // Si hay datos iniciales (extraídos por IA), usarlos; si no, usar valores por defecto
      if (initialData) {
        setFormData(initialData);
      } else {
        setFormData(DEFAULT_DATA);
      }
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleChange = (field: keyof FacturaFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onConfirm(formData);
  };

  return (
    <div className="modal-overlay modal-lg" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Confirmar Datos de la Factura</h3>
          <button className="modal-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <form className="modal-content factura-form" onSubmit={handleSubmit}>
          {extractingData && (
            <div className="factura-extracting">
              <div className="factura-extracting-spinner"></div>
              <p className="factura-extracting-text">
                Extrayendo datos de la factura con IA...
              </p>
            </div>
          )}

          {uploadingImage && (
            <div className="factura-extracting">
              <div className="factura-extracting-spinner"></div>
              <p className="factura-extracting-text">
                Subiendo imagen a Storage...
              </p>
            </div>
          )}

          {imagePreview && (
            <div className="factura-image-preview">
              <div className="factura-image-preview-title">Vista previa de la factura</div>
              <img
                src={imagePreview}
                alt="Factura capturada"
              />
            </div>
          )}

          <div className="factura-form-section">
            <h4 className="factura-form-section-title">Información General</h4>
            
            <div className="factura-form-row">
              <div className="factura-form-group">
                <label className="factura-form-label required">Categoría</label>
                <select
                  className="factura-form-select"
                  value={formData.categoria}
                  onChange={e => handleChange("categoria", e.target.value)}
                  required
                  disabled={extractingData}
                >
                  <option value="fuel">Combustible</option>
                  <option value="toll">Peajes</option>
                  <option value="meal">Alimentos</option>
                  <option value="hotel">Hotel</option>
                  <option value="repair">Reparación</option>
                  <option value="other">Otro</option>
                </select>
              </div>

              <div className="factura-form-group">
                <label className="factura-form-label required">Fecha</label>
                <input
                  className="factura-form-input"
                  type="date"
                  value={formData.fecha}
                  onChange={e => handleChange("fecha", e.target.value)}
                  required
                  disabled={extractingData}
                />
              </div>
            </div>
          </div>

          <div className="factura-form-section">
            <h4 className="factura-form-section-title">Datos del Proveedor</h4>
            
            <div className="factura-form-row">
              <div className="factura-form-group">
                <label className="factura-form-label">NIT</label>
                <input
                  className="factura-form-input"
                  type="text"
                  placeholder="Ej: 900123456-7"
                  value={formData.nit}
                  onChange={e => handleChange("nit", e.target.value)}
                  disabled={extractingData}
                />
              </div>

              <div className="factura-form-group factura-form-row-full">
                <label className="factura-form-label">Razón Social</label>
                <input
                  className="factura-form-input"
                  type="text"
                  placeholder="Nombre de la empresa"
                  value={formData.razon}
                  onChange={e => handleChange("razon", e.target.value)}
                  disabled={extractingData}
                />
              </div>
            </div>
          </div>

          <div className="factura-form-section">
            <h4 className="factura-form-section-title">Valores de la Factura</h4>
            
            <div className="factura-form-row">
              <div className="factura-form-group">
                <label className="factura-form-label required">Total (COP)</label>
                <input
                  className="factura-form-input"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.total}
                  onChange={e => handleChange("total", e.target.value)}
                  required
                  disabled={extractingData}
                />
              </div>

              <div className="factura-form-group">
                <label className="factura-form-label">IVA (%)</label>
                <input
                  className="factura-form-input"
                  type="number"
                  step="0.01"
                  placeholder="19"
                  value={formData.iva_porcentaje}
                  onChange={e => handleChange("iva_porcentaje", e.target.value)}
                  disabled={extractingData}
                />
              </div>

              <div className="factura-form-group">
                <label className="factura-form-label">IVA (COP)</label>
                <input
                  className="factura-form-input"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.iva_valor}
                  onChange={e => handleChange("iva_valor", e.target.value)}
                  disabled={extractingData}
                />
              </div>
            </div>
          </div>

          <div className="factura-form-actions">
            <button
              type="button"
              className="factura-form-button factura-form-button-secondary"
              onClick={onClose}
              disabled={loading || extractingData}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="factura-form-button factura-form-button-primary"
              disabled={loading || extractingData}
            >
              {loading ? "Guardando..." : extractingData ? "Extrayendo datos..." : "Guardar Factura"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

