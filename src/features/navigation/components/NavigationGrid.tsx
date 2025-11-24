import { type User } from "../../../index.js";
import "../../dashboard/components/HomePage.css";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router-dom";

interface NavigationButton {
  id: string;
  icon: React.ReactNode;
  path: string;
  roles: string[];
  description?: string;
  isEmpty?: boolean;
  title?: string;
}

interface NavigationGridProps {
  user: User;
}

export default function NavigationGrid({ user }: NavigationGridProps) {
  const navigate = useNavigate();
  
  const navigationButtons: NavigationButton[] = [
    {
      id: "users",
      path: "/employees",
      roles: ["admin", "contador"],
      icon: (
        <Icon icon="tabler:user-filled" width="80" height="80" color="white"></Icon>
      ),
      description: "Gestionar usuarios"
    },
    {
      id: "vehiculos",
      path: "/vehiculos",
      roles: ["admin", "contador"],
      icon: (
        <Icon icon="tabler:car-filled" width="80" height="80" color="white"></Icon>
      ),
      description: "Gestionar vehículos"
    },
    {
      id: "viajes",
      path: "/viajes",
      roles: ["admin", "contador"],
      icon: (
        <Icon icon="tabler:route-filled" width="80" height="80" color="white"></Icon>
      ),
      description: "Gestionar viajes"
    },
    {
      id: "notifications",
      path: "/notifications",
      roles: ["admin", "contador", "driver"],
      icon: (
        <Icon icon="mingcute:notification-fill" width="80" height="80" color="white"></Icon>
      ),
      description: "Ver notificaciones"
    },
    {
      id: "reports",
      path: "/reports",
      roles: ["admin", "contador"],
      icon: (
        <Icon icon="tabler:chart-bar-filled" width="80" height="80" color="white"></Icon>
      ),
      description: "Ver reportes"
    }
  ];

  // Filtrar botones según el rol del usuario
  // Drivers solo ven notificaciones
  const availableButtons = user.roles === "driver"
    ? navigationButtons.filter(button => button.id === "notifications")
    : navigationButtons.filter(button => button.roles.includes(user.roles));

  // Para drivers, solo mostrar el botón de notificaciones sin rellenar
  // Para admin/contador, mantener el grid completo
  const buttonsToShow = user.roles === "driver" 
    ? availableButtons 
    : (() => {
        const totalButtons = 8;
        const buttons = [...availableButtons];
        // Rellenar con botones vacíos hasta llegar a 8
        while (buttons.length < totalButtons) {
          buttons.push({ 
            id: `empty-${buttons.length}`, 
            title: "",
            icon: null,
            path: "",
            roles: [],
            isEmpty: true 
          });
        }
        return buttons;
      })();

  const handleButtonClick = (path: string) => {
    navigate(path);
  };

  return (
    <div className="navigation-grid">
      {buttonsToShow.map((button) => {
        if (button.isEmpty) {
          return (
            <div key={button.id} className="empty-button">
              <div className="empty-button-content">
                <div className="empty-button-icon"></div>
                <div className="empty-button-title"></div>
              </div>
            </div>
          );
        }

        return (
          <button
            key={button.id}
            onClick={() => handleButtonClick(button.path)}
            className="nav-button"
          >
            <div className="nav-button-content">
              <div className="nav-button-icon">
                {button.icon}
              </div>
              <span className="nav-button-title">
                {button.title}
              </span>
            </div>
            
            {/* Tooltip con descripción */}
            <div className="tooltip">
              {button.description}
            </div>
          </button>
        );
      })}
    </div>
  );
}
