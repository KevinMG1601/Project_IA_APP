// Entidad para el catálogo canónico de permisos
export interface Permission {
  id: string; // Identificador único. Ej: "tasks.assign"
  name: string; // Nombre legible. Ej: "Asignar tareas"
  category: "tasks" | "users" | "sedes" | "reports" | "settings"; // Categoría del permiso
  resource: string; // Recurso principal (p.ej. "tasks")
  action: string; // Acción (p.ej. "assign")
  active: boolean; // Habilitado para uso
  updatedAt: number; // Marca de tiempo de última edición (epoch ms)
}

// Tipos de permisos disponibles por categoría
export type PermissionCategory = "tasks" | "users" | "sedes" | "reports" | "settings";

// Permisos específicos por categoría
export type TasksPermission = 
  | "tasks.create"
  | "tasks.read"
  | "tasks.update"
  | "tasks.delete"
  | "tasks.assign"
  | "tasks.approve"
  | "tasks.update_own";

export type UsersPermission = 
  | "users.create"
  | "users.read"
  | "users.update"
  | "users.delete"
  | "users.assign_roles"
  | "users.manage";

export type SedesPermission = 
  | "sedes.create"
  | "sedes.read"
  | "sedes.update"
  | "sedes.delete"
  | "sedes.manage";

export type ReportsPermission = 
  | "reports.view_all"
  | "reports.view_own"
  | "reports.export";

export type SettingsPermission = 
  | "settings.modify"
  | "settings.view";

export type AllPermissions = 
  | TasksPermission 
  | UsersPermission 
  | SedesPermission 
  | ReportsPermission 
  | SettingsPermission;
