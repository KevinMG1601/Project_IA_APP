import { useState, useEffect } from "react";
import { Icon } from "@iconify/react";
import { type User, FirebaseAuthRepository, type Sede, type Zona, type Cargo } from "../../../index.js";
import { MessageService } from "../../../shared/services/MessageService";
import { CacheService } from "../../../shared/services/CacheService";
import Modal from "../../../shared/components/Modal";

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateUser: (userData: Partial<User>) => void;
  sedes: Sede[];
  zonas: Zona[];
  cargos: Cargo[];
  metadataLoading: boolean;
}

export default function CreateUserModal({
  isOpen,
  onClose,
  onCreateUser,
  sedes,
  zonas,
  cargos,
  metadataLoading
}: CreateUserModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    roles: "empleado",
    sedeId: "",
    zonaId: "",
    cargoId: "",
    cargo: ""
  });

  const [availableZonas, setAvailableZonas] = useState<Zona[]>([]);
  const [availableCargos, setAvailableCargos] = useState<Cargo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  // Resetear formulario cuando se cierre el modal
  useEffect(() => {
    if (!isOpen) {
      setFormData({
        name: "",
        email: "",
        password: "",
        roles: "empleado",
        sedeId: "",
        zonaId: "",
        cargoId: "",
        cargo: ""
      });
      setAvailableZonas([]);
      setAvailableCargos([]);
      setError(null);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.password) {
      setError("Todos los campos son obligatorios");
      return;
    }

    if (formData.password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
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
      
      // Crear usuario en Firebase Auth
      const userCredential = await authRepository.createUserWithEmailAndPassword(
        formData.email,
        formData.password
      );

      // Obtener nombres de sede y zona
      const sede = sedes.find(s => s.id === formData.sedeId);
      const zona = zonas.find(z => z.id === formData.zonaId);
      
      // Crear datos del usuario para Firestore
      const newUser: Partial<User> = {
        uid: userCredential.user.uid,
        name: formData.name,
        email: formData.email,
        roles: [formData.roles],
        sedes: sede ? [sede.nombre] : [],
        zonas: zona ? [zona.nombre] : [],
        cargo: formData.cargo,
        active: true
      };

      // Guardar datos adicionales en Firestore
      await authRepository.updateUserProfile(userCredential.user.uid, newUser);

      // Actualizar cache
      const empleados = CacheService.obtenerEmpleadosCache();
      empleados.push(newUser as User);
      CacheService.guardarEmpleadosCache(empleados);

      MessageService.mostrarConfirmacion("Usuario creado correctamente");
      onClose();
      onCreateUser(newUser);
    } catch (err: any) {
      console.error("Error creando usuario:", err);
      setError(err.message || "Error al crear el usuario");
      MessageService.mostrarError(err.message || "Error al crear el usuario");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Crear Usuario">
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
          <input
            type="email"
            id="email"
            value={formData.email}
            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            required
            placeholder="usuario@ejemplo.com"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Contraseña</label>
          <input
            type="password"
            id="password"
            value={formData.password}
            onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
            required
            placeholder="Mínimo 6 caracteres"
            minLength={6}
          />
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
            {loading ? "Creando..." : "Crear Usuario"}
          </button>
        </div>
      </form>
    </Modal>
  );
}