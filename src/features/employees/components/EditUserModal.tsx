import { useState, useEffect } from "react";
import { Icon } from "@iconify/react";
import { type User, FirebaseAuthRepository, type Sede, type Zona, type Cargo } from "../../../index.js";
import { MessageService } from "../../../shared/services/MessageService";
import { CacheService } from "../../../shared/services/CacheService";
import Modal from "../../../shared/components/Modal";

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUpdateUser: (userData: Partial<User>) => void;
  onSendPasswordReset: (email: string) => Promise<void>;
  sedes: Sede[];
  zonas: Zona[];
  cargos: Cargo[];
  metadataLoading: boolean;
}

export default function EditUserModal({
  isOpen,
  onClose,
  user,
  onUpdateUser,
  onSendPasswordReset,
  sedes,
  zonas,
  cargos,
  metadataLoading
}: EditUserModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    roles: "",
    sedeId: "",
    zonaId: "",
    cargoId: "",
    cargo: ""
  });

  const [availableZonas, setAvailableZonas] = useState<Zona[]>([]);
  const [availableCargos, setAvailableCargos] = useState<Cargo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordResetSent, setPasswordResetSent] = useState(false);

  // Función para cargar zonas basadas en la sede seleccionada
  const cargarZonas = (sedeId: string) => {
    if (!sedeId) {
      setAvailableZonas([]);
      return;
    }
    
    const zonasFiltered = zonas.filter(zona => zona.sedeId === sedeId);
    setAvailableZonas(zonasFiltered);
  };

  // Función para cargar cargos basados en la zona seleccionada
  const cargarCargos = (sedeId: string, zonaId: string) => {
    if (!sedeId || !zonaId) {
      setAvailableCargos([]);
      return;
    }
    
    const cargosFiltered = cargos.filter(cargo => cargo.zonaId === zonaId);
    setAvailableCargos(cargosFiltered);
  };

  // Manejar cambio de sede
  const handleSedeChange = (sedeId: string) => {
    setFormData(prev => ({ 
      ...prev, 
      sedeId,
      zonaId: "",
      cargoId: "",
      cargo: ""
    }));
    cargarZonas(sedeId);
  };

  // Manejar cambio de zona
  const handleZonaChange = (zonaId: string) => {
    setFormData(prev => ({ 
      ...prev, 
      zonaId,
      cargoId: "",
      cargo: ""
    }));
    cargarCargos(formData.sedeId, zonaId);
  };

  // Manejar cambio de cargo
  const handleCargoChange = (cargoId: string) => {
    const cargo = availableCargos.find(c => c.id === cargoId);
    setFormData(prev => ({
      ...prev,
      cargoId,
      cargo: cargo ? cargo.nombre : ""
    }));
  };

  // Inicializar datos del formulario cuando cambie el usuario
  useEffect(() => {
    if (user && isOpen) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        roles: user.roles?.[0] || "",
        sedeId: "",
        zonaId: "",
        cargoId: "",
        cargo: user.cargo || ""
      });

      // Encontrar sedeId basado en sedes del usuario
      if (user.sedes && user.sedes.length > 0) {
        const sede = sedes.find(s => s.nombre === user.sedes[0]);
        if (sede) {
          setFormData(prev => ({ ...prev, sedeId: sede.id }));
          cargarZonas(sede.id);
        }
      }

      // Encontrar zonaId basado en zonas del usuario
      if (user.zonas && user.zonas.length > 0) {
        const zona = zonas.find(z => z.nombre === user.zonas[0]);
        if (zona) {
          setFormData(prev => ({ ...prev, zonaId: zona.id }));
          cargarCargos(zona.sedeId, zona.id);
        }
      }

      // Encontrar cargoId basado en cargo del usuario
      if (user.cargo) {
        const cargo = cargos.find(c => c.nombre === user.cargo);
        if (cargo) {
          setFormData(prev => ({ ...prev, cargoId: cargo.id }));
        }
      }
    }
  }, [user, isOpen, sedes, zonas, cargos]);

  // Resetear formulario cuando se cierre el modal
  useEffect(() => {
    if (!isOpen) {
      setFormData({
        name: "",
        email: "",
        roles: "",
        sedeId: "",
        zonaId: "",
        cargoId: "",
        cargo: ""
      });
      setAvailableZonas([]);
      setAvailableCargos([]);
      setError(null);
      setPasswordResetSent(false);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !formData.name || !formData.email) {
      setError("Todos los campos son obligatorios");
      return;
    }

    if (!formData.sedeId || !formData.zonaId || !formData.cargoId) {
      setError("Debe seleccionar sede, zona y cargo");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const authRepository = new FirebaseAuthRepository();

      // Obtener nombres de sede y zona
      const sede = sedes.find(s => s.id === formData.sedeId);
      const zona = zonas.find(z => z.id === formData.zonaId);

      // Crear datos actualizados del usuario
      const userData: Partial<User> = {
        name: formData.name,
        roles: [formData.roles],
        sedes: sede ? [sede.nombre] : [],
        zonas: zona ? [zona.nombre] : [],
        cargo: formData.cargo,
        active: true
      };

      // Actualizar datos en Firestore
      await authRepository.updateUserProfile(user.uid, userData);

      // Actualizar cache
      const empleados = CacheService.obtenerEmpleadosCache();
      const updatedEmpleados = empleados.map(emp => 
        emp.uid === user.uid ? { ...emp, ...userData } : emp
      );
      CacheService.guardarEmpleadosCache(updatedEmpleados);

      MessageService.mostrarConfirmacion("Usuario actualizado correctamente");
      onUpdateUser(userData);
      onClose();
    } catch (err: any) {
      console.error("Error actualizando usuario:", err);
      setError(err.message || "Error al actualizar el usuario");
      MessageService.mostrarError(err.message || "Error al actualizar el usuario");
    } finally {
      setLoading(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user) return;
    
    try {
      await onSendPasswordReset(user.email);
      setPasswordResetSent(true);
      MessageService.mostrarConfirmacion("Email de recuperación enviado");
      setTimeout(() => setPasswordResetSent(false), 3000);
    } catch (err) {
      setError("Error al enviar el email de recuperación");
      MessageService.mostrarError("Error al enviar el email de recuperación");
    }
  };

  if (!isOpen || !user) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar Usuario">
      <form onSubmit={handleSubmit} className="modal-form">
        <div className="form-group">
          <label htmlFor="name">Nombre completo</label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            required
            placeholder="Nombre completo del usuario"
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Correo electrónico</label>
          <div className="disabled-input">
            <input
              type="email"
              id="email"
              value={formData.email}
              disabled
              className="disabled-input"
            />
            <span className="field-note">No se puede cambiar el correo electrónico</span>
          </div>
        </div>

        <div className="form-group">
          <label>Contraseña</label>
          <div className="password-reset-section">
            <div className="readonly-field">
              <input
                type="password"
                value="••••••••"
                disabled
                className="disabled-input"
              />
              <span className="field-note">No se puede cambiar la contraseña</span>
            </div>
            <button
              type="button"
              onClick={handleSendPasswordReset}
              className="password-reset-button"
              disabled={passwordResetSent}
            >
              {passwordResetSent ? (
                <>
                  <Icon icon="tabler:check" width="16" height="16" />
                  Email enviado
                </>
              ) : (
                <>
                  <Icon icon="tabler:mail" width="16" height="16" />
                  Enviar email de recuperación
                </>
              )}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="roles">Rol</label>
          <select
            id="roles"
            value={formData.roles}
            onChange={(e) => setFormData(prev => ({ ...prev, roles: e.target.value }))}
          >
            <option value="empleado">Empleado</option>
            <option value="jefe-cocina">Jefe de Cocina</option>
            <option value="jefe-meseros">Jefe de Meseros</option>
            <option value="admin">Administrador</option>
            <option value="gerencia">Gerencia</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="sedeId">Sede</label>
          <select
            id="sedeId"
            value={formData.sedeId}
            onChange={(e) => handleSedeChange(e.target.value)}
            disabled={metadataLoading}
          >
            <option value="">Seleccionar sede</option>
            {sedes.map((sede) => (
              <option key={sede.id} value={sede.id}>
                {sede.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="zonaId">Zona</label>
          <select
            id="zonaId"
            value={formData.zonaId}
            onChange={(e) => handleZonaChange(e.target.value)}
            disabled={!formData.sedeId || metadataLoading}
          >
            <option value="">Seleccionar zona</option>
            {availableZonas.map((zona) => (
              <option key={zona.id} value={zona.id}>
                {zona.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="cargoId">Cargo</label>
          <select
            id="cargoId"
            value={formData.cargoId}
            onChange={(e) => handleCargoChange(e.target.value)}
            disabled={!formData.zonaId || metadataLoading}
          >
            <option value="">Seleccionar cargo</option>
            {availableCargos.map((cargo) => (
              <option key={cargo.id} value={cargo.id}>
                {cargo.nombre}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" onClick={onClose} className="cancel-button">
            Cancelar
          </button>
          <button type="submit" disabled={loading} className="submit-button">
            {loading ? "Actualizando..." : "Actualizar Usuario"}
          </button>
        </div>
      </form>
    </Modal>
  );
}