import type { PermissionOverride } from './user';

// Entidad para membresía de usuario en una sede específica
export interface Membership {
  uid: string; // Usuario referido
  sedeId: string; // Sede de la membresía
  roleIds: string[]; // Roles activos en esta sede
  zonas: string[]; // Zonas habilitadas en esta sede
  overrides?: PermissionOverride[]; // Overrides locales (sólo aplican aquí)
  effectivePermissionsSede: string[]; // Cache de permisos efectivos en la sede
  active: boolean; // Si la membresía está activa
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
}
