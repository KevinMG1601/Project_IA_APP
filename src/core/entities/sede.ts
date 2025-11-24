// Entidad para metadatos de sedes
export interface Sede {
  id: string; // Id lógico de la sede
  name: string; // Nombre de la sede
  status: "active" | "inactive"; // Estado de la sede
  address?: string; // Dirección física
  phone?: string; // Teléfono de contacto
  manager?: string; // UID del gerente principal
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
}

// Estado de la sede
export type SedeStatus = "active" | "inactive";
