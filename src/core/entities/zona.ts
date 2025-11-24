// Entidad para zonas operativas dentro de una sede
export interface Zona {
  id: string; // Id de la zona. Ej: "cocina", "meseros", "barra"
  sedeId: string; // ID de la sede a la que pertenece
  name: string; // Nombre legible de la zona
  description?: string; // Descripción de la zona
  active: boolean; // Si la zona está activa
  color?: string; // Color para UI (hex)
  icon?: string; // Icono para UI
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
}

// Tipos de zonas comunes
export type ZonaType = 
  | "cocina"
  | "meseros"
  | "barra"
  | "caja"
  | "limpieza"
  | "almacen"
  | "recepcion";
