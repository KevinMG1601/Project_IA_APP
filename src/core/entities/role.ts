import type { AllPermissions } from './permission';

// Entidad para plantillas de rol (permisos base + sugerencia de alcance)
export interface Role {
  id: string; // Id del rol. Ej: "jefe-cocina"
  name: string; // Nombre legible
  description?: string; // Descripción del rol
  permissions: string[]; // Lista de PermissionId. Ej: ["tasks.create","tasks.read",...]
  scope: RoleScope; // Sugerencia de alcance por defecto (documental, no obliga reglas)
  active: boolean; // Rol en uso
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Última edición
}

// Alcance sugerido del rol
export interface RoleScope {
  sedes: "own" | "all" | string[]; // Alcance típico del rol por sede
  zonas: "all" | string[]; // Zonas típicas del rol
  cargos?: "all" | string[]; // Restricción por cargo si aplica
}

// Roles predefinidos del sistema
export type SystemRole = 
  | "admin"
  | "gerencia" 
  | "jefe"
  | "jefe-meseros"
  | "jefe-cocina"
  | "empleado";

// Configuración de permisos por rol (para inicialización)
export interface RolePermissionConfig {
  [key: string]: {
    permissions: AllPermissions[];
    scope: RoleScope;
  };
}

// Configuración predefinida de roles
export const DEFAULT_ROLE_PERMISSIONS: RolePermissionConfig = {
  admin: {
    permissions: [
      "users.create", "users.read", "users.update", "users.delete", "users.assign_roles", "users.manage",
      "tasks.create", "tasks.read", "tasks.update", "tasks.delete", "tasks.assign", "tasks.approve",
      "sedes.create", "sedes.read", "sedes.update", "sedes.delete", "sedes.manage",
      "reports.view_all", "reports.export",
      "settings.modify", "settings.view"
    ],
    scope: {
      sedes: "all",
      zonas: "all",
      cargos: "all"
    }
  },
  gerencia: {
    permissions: [
      "users.read", "users.update",
      "tasks.create", "tasks.read", "tasks.update", "tasks.assign", "tasks.approve",
      "sedes.read",
      "reports.view_all", "reports.export",
      "settings.view"
    ],
    scope: {
      sedes: "all",
      zonas: "all"
    }
  },
  jefe: {
    permissions: [
      "users.read",
      "tasks.create", "tasks.read", "tasks.update", "tasks.assign", "tasks.approve",
      "sedes.read",
      "reports.view_own"
    ],
    scope: {
      sedes: "own",
      zonas: "all"
    }
  },
  "jefe-meseros": {
    permissions: [
      "users.read",
      "tasks.create", "tasks.read", "tasks.update", "tasks.assign", "tasks.approve",
      "sedes.read",
      "reports.view_own"
    ],
    scope: {
      sedes: "own",
      zonas: ["meseros", "barra"]
    }
  },
  "jefe-cocina": {
    permissions: [
      "users.read",
      "tasks.create", "tasks.read", "tasks.update", "tasks.assign", "tasks.approve",
      "sedes.read",
      "reports.view_own"
    ],
    scope: {
      sedes: "own",
      zonas: ["cocina"]
    }
  },
  empleado: {
    permissions: [
      "tasks.read", "tasks.update_own"
    ],
    scope: {
      sedes: "own",
      zonas: "all"
    }
  }
};
