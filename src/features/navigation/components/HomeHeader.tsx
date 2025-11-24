import { useState, useRef, useEffect } from "react";
import { useAuth, type User } from "../../../index";
import "../../dashboard/components/HomePage.css";

interface HomeHeaderProps {
  user: User;
}

// Función para obtener el nombre a mostrar del usuario
function getUserDisplayName(user: User): string {
  // Si tiene displayName configurado, usarlo
  if (user.name && user.name.trim() !== "") {
    return user.name;
  }
  
  // Si no, extraer el nombre del email (parte antes del @)
  const emailName = user.email.split('@')[0];
  
  // Capitalizar la primera letra de cada palabra
  return emailName
    .split('.')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export default function HomeHeader({ user }: HomeHeaderProps) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { signOut } = useAuth();

  // Cerrar menú al hacer click fuera
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setIsProfileMenuOpen(false);
  };


  return (
    <div className="home-header">
      <div className="header-content">
        {/* Saludo */}
        <div className="greeting-section">
          <p className="greeting-small">HELLO</p>
          <h1 className="greeting-main">
            {getUserDisplayName(user).toUpperCase()}
            <span className="greeting-emoji">👋</span>
          </h1>
          <p className="user-info">
            {user.roles && `${user.roles.toUpperCase()}${user.cargo ? " • " : ""}`}
            {user.cargo && `${user.cargo}`}
          </p>
        </div>

        {/* Botón de perfil */}
        <div className="profile-button-container" ref={menuRef}>
          <button
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="profile-button"
          >
            <svg
              className="profile-icon"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </button>

          {/* Menú desplegable */}
          {isProfileMenuOpen && (
            <div className="dropdown-menu">
              <div className="dropdown-user-info">
                <p className="dropdown-user-name">
                  {getUserDisplayName(user)}
                </p>
                <p className="dropdown-user-email">{user.email}</p>
                <div className="dropdown-user-details">
                  <p className="dropdown-user-role">
                    <strong>Rol:</strong> {user.roles}
                  </p>
                  {user.cargo && (
                    <p className="dropdown-user-cargo">
                      <strong>Cargo:</strong> {user.cargo}
                    </p>
                  )}
                </div>
              </div>
              
              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  // TODO: Implementar navegación a configuración de perfil
                }}
                className="dropdown-button"
              >
                <svg
                  className="dropdown-icon"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                Configurar Perfil
              </button>
              
              <button
                onClick={handleSignOut}
                className="dropdown-button signout"
              >
                <svg
                  className="dropdown-icon"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                Cerrar Sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
