import { useAuth, HomeHeader, NavigationGrid } from "../../../index";
import ViajesSummary from "../../viajes/components/ViajesSummary";
import "./HomePage.css";

export default function HomePage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="loading-container">
        <div className="loading-content">
          <div className="loading-spinner"></div>
          <p className="loading-text">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="home-page">
      <div className="home-container">
        {/* Header con saludo y perfil */}
        <HomeHeader user={user} />

        {/* Resumen de viajes (drivers) o conductores (admin/contador) */}
        <ViajesSummary />

        {/* Grid de navegación */}
        <NavigationGrid user={user} />
      </div>
    </div>
  );
}
