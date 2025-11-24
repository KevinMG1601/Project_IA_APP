// Entidad para plantillas de tareas recurrentes para asignación
export interface TareaBase {
  id: string; // ID único de la tarea base
  titulo: string; // Título visible de la tarea
  descripcion?: string; // Descripción/indicaciones de la tarea
  sedeId: string; // ID de la sede (redundante para facilitar exports y collectionGroup)
  zonaId: string; // A qué zona pertenece la tarea
  cargoId?: string; // Cargo recomendado (filtro UI, no obligatorio en asignación)
  hora: string; // Hora objetivo en formato "HH:mm"
  duracionEstimada?: number; // Duración estimada en minutos
  prioridad: "baja" | "media" | "alta" | "urgente"; // Prioridad de la tarea
  tags?: string[]; // Tags para categorización
  activa: boolean; // Habilitada para ser asignada
  createdBy: string; // UID de quien creó la tarea
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
}

// Tipos de prioridad
export type TareaPrioridad = "baja" | "media" | "alta" | "urgente";

// Filtros para búsqueda de tareas base
export interface TareaBaseFilters {
  sedeId?: string;
  zonaId?: string;
  cargoId?: string;
  prioridad?: TareaPrioridad[];
  activa?: boolean;
  tags?: string[];
  hora?: {
    desde?: string; // "HH:mm"
    hasta?: string; // "HH:mm"
  };
}
