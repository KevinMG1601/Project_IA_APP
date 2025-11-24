export interface Cargo {
  id: string; // Id del cargo. Ej: "cocinero", "mesero", "cajero"
  sedeId: string; // ID de la sede a la que pertenece
  name: string; // Nombre del cargo
  description?: string; // Descripción del cargo
  zonaId?: string; // Zona típica del cargo (opcional)
  active: boolean; // Si el cargo está activo
  color?: string; // Color para UI (hex)
  icon?: string; // Icono para UI
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
}

// Tipos de cargos comunes
export type CargoType = 
  | "cocinero"
  | "mesero"
  | "cajero"
  | "bartender"
  | "limpieza"
  | "supervisor"
  | "gerente"
  | "recepcionista";
