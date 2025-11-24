// Estados de tarea asignada
export type TaskStatus = "pendiente" | "en_progreso" | "completa" | "atrasada" | "cancelada";
export type TaskPriority = "baja" | "media" | "alta" | "urgente";

// Entidad para instancias asignadas a personas en fechas específicas
export interface Task {
  id: string; // ID único de la tarea asignada
  sedeId: string; // ID de la sede (redundante para facilitar exports y collectionGroup)
  zonaId: string; // Zona operativa donde se ejecuta
  assignedTo: string; // UID del empleado asignado
  assignedBy: string; // UID de quien asignó la tarea
  tareaBaseId: string; // Referencia a la plantilla de tarea
  titulo: string; // Copia del título (snapshot para robustez si cambia la plantilla)
  descripcion?: string; // Descripción de la tarea
  fecha: string; // Fecha de ejecución en formato "dd/mm/yyyy"
  hora: string; // Hora objetivo en formato "HH:mm"
  estado: TaskStatus; // Estado actual de la tarea
  prioridad: TaskPriority; // Prioridad de la tarea
  evidenciaUrl?: string; // URL en Storage si está completa con foto
  observaciones?: string; // Observaciones del empleado o supervisor
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
  completedAt?: number; // Timestamp de completado
}

// Filtros para búsqueda de tareas asignadas
export interface TaskFilters {
  sedeId?: string;
  zonaId?: string;
  assignedTo?: string;
  assignedBy?: string;
  estado?: TaskStatus[];
  prioridad?: TaskPriority[];
  fecha?: {
    desde?: string; // "dd/mm/yyyy"
    hasta?: string; // "dd/mm/yyyy"
  };
  tareaBaseId?: string;
}
