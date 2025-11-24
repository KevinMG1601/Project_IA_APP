import { useState, useEffect } from "react";
import { 
  useAuth, 
  type User,
  FirebaseAuthRepository,
  FirebaseMetadataRepository,
  type Sede,
  type Zona,
  type Cargo
} from "../../../index.js";
import "../../dashboard/components/HomePage.css";
import "./EmployeesPage.css";
import { Icon } from "@iconify/react";
import CreateUserModal from "./CreateUserModal";
import EditUserModal from "./EditUserModal";
import { useEmployeePermissions } from "../hooks/useEmployeePermissions";
import { initializeMetadata, checkMetadataExists } from "../../../scripts/initMetadata";
import { CacheService } from "../../../shared/services/CacheService";
import { MessageService } from "../../../shared/services/MessageService";
import Modal from "../../../shared/components/Modal";
import ConfirmModal from "../../../shared/components/ConfirmModal";

interface DeletedUser {
  uid: string;
  email: string;
  name: string;
  deletedAt: number;
  deletedBy: string;
}

export default function EmployeesPage() {
  const { user } = useAuth();
  const { permissions, canAccessUser, canEditUser, canDeleteUser, isLoading: permissionsLoading } = useEmployeePermissions();
  const [users, setUsers] = useState<User[]>([]);
  const [deletedUsers, setDeletedUsers] = useState<DeletedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeletedUsersPanel, setShowDeletedUsersPanel] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [showUserMenu, setShowUserMenu] = useState<string | null>(null);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [cargos, setCargos] = useState<Cargo[]>([]);
  const [metadataLoading, setMetadataLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filtrar usuarios según los permisos del usuario actual
  useEffect(() => {
    if (!user || permissionsLoading || users.length === 0) return;

    console.log("=== DEBUG EMPLEADOS ===");
    console.log("Usuario actual:", user);
    console.log("Usuarios cargados:", users);
    console.log("Permissions:", permissions);
    
    // Filtrar usuarios según los permisos
    const filtered = users.filter(userItem => {
      const canAccess = canAccessUser(userItem);
      console.log(`Usuario ${userItem.name} - Puede acceder: ${canAccess}`);
      return canAccess;
    });
    
    console.log("Usuarios filtrados:", filtered);

    // Agrupar por sede
    const groupedUsers = filtered.reduce((acc, userItem) => {
      const sede = userItem.sedes.includes("todas") ? "Todas las sedes" : userItem.sedes[0];
      if (!acc[sede]) {
        acc[sede] = [];
      }
      acc[sede].push(userItem);
      return acc;
    }, {} as Record<string, User[]>);

    // Convertir a array plano manteniendo el orden por sede
    const orderedUsers = Object.entries(groupedUsers)
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([_, users]) => users);

    setFilteredUsers(orderedUsers);
  }, [users, user?.uid, permissionsLoading]);

  // Cargar usuarios
  useEffect(() => {
    if (!user) return;

    const loadUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const authRepository = new FirebaseAuthRepository();
        const allUsers = await authRepository.getAllUsers();
        
        setUsers(allUsers);
      } catch (err) {
        console.error("Error cargando usuarios:", err);
        setError("Error al cargar los usuarios");
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, [user]);

  // Cargar metadatos (sedes, zonas, cargos)
  useEffect(() => {
    let isMounted = true;
    
    const loadMetadata = async () => {
      try {
        setMetadataLoading(true);
        setIsInitializing(true);
        
        // Verificar si existen metadatos
        const exists = await checkMetadataExists();
        
        if (!exists) {
          console.log("Metadatos no encontrados, inicializando...");
          await initializeMetadata();
        } else {
          console.log("Metadatos ya existen");
        }
        
        if (!isMounted) return;
        
        // Cargar los metadatos
        const metadataRepository = new FirebaseMetadataRepository();
        
        const [sedesData, zonasData, cargosData] = await Promise.all([
          metadataRepository.getAllSedes(),
          metadataRepository.getAllZonas(),
          metadataRepository.getAllCargos()
        ]);
        
        if (!isMounted) return;
        
        setSedes(sedesData);
        setZonas(zonasData);
        setCargos(cargosData);
      } catch (err) {
        console.error("Error cargando metadatos:", err);
        if (isMounted) {
          setError("Error al cargar sedes, zonas y cargos");
        }
      } finally {
        if (isMounted) {
          setMetadataLoading(false);
          setIsInitializing(false);
        }
      }
    };

    loadMetadata();
    
    return () => {
      isMounted = false;
    };
  }, []); // Solo ejecutar una vez

  // Cerrar menú de usuario cuando se hace click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showUserMenu) {
        setShowUserMenu(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showUserMenu]);

  const handleCreateUser = () => {
    if (!permissions.canCreateUsers) {
      alert("No tienes permisos para crear usuarios");
      return;
    }
    setShowCreateModal(true);
  };

  const handleEditUser = (userToEdit: User) => {
    if (!canEditUser(userToEdit)) {
      alert("No tienes permisos para editar este usuario");
      return;
    }
    setSelectedUser(userToEdit);
    setShowEditModal(true);
  };

  const handleUserCreated = (newUser: Partial<User>) => {
    // Recargar la lista de usuarios
    setUsers(prev => [...prev, newUser as User]);
    setShowCreateModal(false);
  };

  const handleUserUpdated = (updatedUser: Partial<User>) => {
    // Actualizar el usuario en la lista
    setUsers(prev => 
      prev.map(u => 
        u.uid === updatedUser.uid 
          ? { ...u, ...updatedUser } 
          : u
      )
    );
    setShowEditModal(false);
    setSelectedUser(null);
  };

  const handleDeleteUser = async (userToDelete: User) => {
    if (!user || !canDeleteUser(userToDelete)) {
      MessageService.mostrarError(`No tienes permisos para eliminar a ${userToDelete.name}. Solo los usuarios con rol de admin, gerencia, jefe-cocina o jefe-meseros pueden eliminar usuarios.`);
      return;
    }
    
    setUserToDelete(userToDelete);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      setIsDeleting(true);
      
      // No podemos eliminar de Firebase Auth, así que lo marcamos como eliminado
      const deletedUser: DeletedUser = {
        uid: userToDelete.uid,
        email: userToDelete.email,
        name: userToDelete.name,
        deletedAt: Date.now(),
        deletedBy: user?.uid || 'unknown'
      };

      // Guardar en la lista de usuarios eliminados
      setDeletedUsers(prev => [...prev, deletedUser]);
      
      // Remover de la lista de usuarios activos
      setUsers(prev => prev.filter(u => u.uid !== userToDelete.uid));
      
      // Actualizar cache
      CacheService.eliminarEmpleadoCache(userToDelete.uid);
      
      MessageService.mostrarConfirmacion("Usuario eliminado correctamente");
      setShowDeleteConfirm(false);
      setUserToDelete(null);
      
      console.log("Usuario marcado como eliminado:", deletedUser);
    } catch (err) {
      console.error("Error eliminando usuario:", err);
      MessageService.mostrarError("Error al eliminar el usuario");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSendPasswordReset = async (email: string) => {
    try {
      const authRepository = new FirebaseAuthRepository();
      await authRepository.sendPasswordResetEmail(email);
      return Promise.resolve();
    } catch (err) {
      console.error("Error enviando email de recuperación:", err);
      throw err;
    }
  };

  const handleBack = () => {
    // Navegar de vuelta al dashboard
    window.history.back();
  };

  const handleShowDeletedUsers = () => {
    if (!permissions.canViewDeletedUsers) {
      alert("No tienes permisos para ver usuarios eliminados");
      return;
    }
    setShowDeletedUsersPanel(true);
  };

  const handleUserMenuToggle = (userId: string) => {
    setShowUserMenu(showUserMenu === userId ? null : userId);
  };

  const handleEditUserFromMenu = (userToEdit: User) => {
    if (!canEditUser(userToEdit)) {
      MessageService.mostrarError(`No tienes permisos para editar a ${userToEdit.name}. Solo los usuarios con rol de admin, gerencia, jefe-cocina o jefe-meseros pueden editar usuarios.`);
      setShowUserMenu(null);
      return;
    }
    setSelectedUser(userToEdit);
    setShowEditModal(true);
    setShowUserMenu(null);
  };

  const handleDeleteUserFromMenu = (userToDelete: User) => {
    setShowUserMenu(null);
    handleDeleteUser(userToDelete);
  };

  // Agrupar usuarios por sede para mostrar
  const groupedUsers = filteredUsers.reduce((acc, user) => {
    const sede = user.sedes.includes("todas") ? "Todas las sedes" : user.sedes[0];
    if (!acc[sede]) {
      acc[sede] = [];
    }
    acc[sede].push(user);
    return acc;
  }, {} as Record<string, User[]>);

  return (
    <div className="employees-page">
      {/* Header */}
      <div className="employees-header">
        <button className="back-button" onClick={handleBack}>
          <Icon icon="tabler:arrow-left" width="24" height="24" color="black" />
        </button>
        
        <h1 className="employees-title">Usuarios</h1>
        
        <div className="header-actions">
          {permissions.canViewDeletedUsers && (
            <button 
              className="deleted-users-button"
              onClick={handleShowDeletedUsers}
              title="Ver usuarios eliminados"
            >
              <Icon icon="tabler:trash" width="24" height="24" color="black" />
            </button>
          )}
          {permissions.canCreateUsers && (
            <button 
              className="add-user-button"
              onClick={handleCreateUser}
              title="Agregar usuario"
            >
              <Icon icon="tabler:plus" width="24" height="24" color="black" />
            </button>
          )}
        </div>
      </div>

      {/* Estado de carga */}
      {(loading || isInitializing) && (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>{isInitializing ? "Inicializando sistema..." : "Cargando usuarios..."}</p>
        </div>
      )}

      {/* Estado de error */}
      {error && (
        <div className="error-container">
          <p style={{ color: '#ef4444' }}>{error}</p>
        </div>
      )}

      {/* Lista de usuarios */}
      {!loading && !error && (
        <div className="users-list">
          {Object.entries(groupedUsers).map(([sede, sedeUsers]) => (
            <div key={sede} className="sede-section">
              <h2 className="sede-title">{sede}</h2>
              {sedeUsers.map((userItem) => (
                <div key={userItem.uid} className="user-card">
                  <div className="user-avatar">
                    <Icon icon="tabler:user" width="40" height="40" color="#666" />
                  </div>
                  
                  <div className="user-info">
                    <h3 className="user-name">{userItem.name}</h3>
                    <p className="user-email">{userItem.email}</p>
                    <p className="user-role">{userItem.roles}</p>
                    {userItem.cargo && (
                      <p className="user-cargo">{userItem.cargo}</p>
                    )}
                  </div>
                  
                  <div className="user-actions">
                    <div className="user-menu-container">
                        <button 
                          className="action-button menu-button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUserMenuToggle(userItem.uid);
                          }}
                          title="Opciones del usuario"
                        >
                          <Icon icon="tabler:dots-vertical" width="20" height="20" color="#666" />
                        </button>
                        
                        {showUserMenu === userItem.uid && (
                          <div className="user-menu">
                            <button 
                              className="menu-item"
                              onClick={() => handleEditUserFromMenu(userItem)}
                            >
                              <Icon icon="tabler:edit" width="16" height="16" />
                              Editar usuario
                            </button>
                            
                            <button 
                              className="menu-item delete-option"
                              onClick={() => handleDeleteUserFromMenu(userItem)}
                            >
                              <Icon icon="tabler:trash" width="16" height="16" />
                              Eliminar usuario
                            </button>
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Mensaje si no hay usuarios */}
      {!loading && !error && filteredUsers.length === 0 && (
        <div className="empty-state">
          <Icon icon="tabler:user-off" width="64" height="64" color="#ccc" />
          <h3>No hay usuarios disponibles</h3>
          <p>
            {!permissions.canCreateUsers 
              ? "No tienes permisos para ver usuarios." 
              : "No hay usuarios registrados en tu sede y zona asignadas."
            }
          </p>
        </div>
      )}

      {/* Panel de usuarios eliminados */}
      {showDeletedUsersPanel && permissions.canViewDeletedUsers && (
        <div className="modal-overlay">
          <div className="deleted-users-panel">
            <div className="panel-header">
              <h2>Usuarios Eliminados</h2>
              <button 
                className="close-button"
                onClick={() => setShowDeletedUsersPanel(false)}
              >
                <Icon icon="tabler:x" width="24" height="24" color="black" />
              </button>
            </div>
            
            <div className="deleted-users-list">
              {deletedUsers.map((deletedUser) => (
                <div key={deletedUser.uid} className="deleted-user-card">
                  <div className="deleted-user-info">
                    <h4>{deletedUser.name}</h4>
                    <p>{deletedUser.email}</p>
                    <p className="deleted-date">
                      Eliminado: {new Date(deletedUser.deletedAt).toLocaleDateString()}
                    </p>
                    <p className="deleted-uid">UID: {deletedUser.uid}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal de creación de usuario */}
      <CreateUserModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreateUser={handleUserCreated}
        sedes={sedes}
        zonas={zonas}
        cargos={cargos}
        metadataLoading={metadataLoading}
      />

      {/* Modal de edición de usuario */}
      <EditUserModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onUpdateUser={handleUserUpdated}
        onSendPasswordReset={handleSendPasswordReset}
        sedes={sedes}
        zonas={zonas}
        cargos={cargos}
        metadataLoading={metadataLoading}
      />

      {/* Modal de confirmación para eliminar usuario */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setUserToDelete(null);
        }}
        onConfirm={confirmDeleteUser}
        title="Eliminar Usuario"
        message={`¿Estás seguro de que quieres eliminar al usuario ${userToDelete?.name}?\n\nNota: El usuario no se eliminará de Firebase Auth, solo se marcará como eliminado en el sistema.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        type="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
