// Tipos de permisos y overrides
export interface PermissionOverride {
  id: string;
  granted: boolean;
}

export interface User {
  uid: string;
  email: string;
  name: string;
  roles: string; // ID de roles (plantillas) a nivel global
  sedes: string[]; // Alcance global por sede. Puede incluir "todas"
  zonas: string[]; // Alcance global por zona. Puede incluir "todas"
  cargo?: string; // Cargo global/nominal (útil para UI)
  deviceId?: string | null; // Control de dispositivo permitido
  overrides?: PermissionOverride[]; // Ajustes puntuales globales de permisos
  effectivePermissions: string[]; // Cache de permisos efectivos globales
  active: boolean; // Si la cuenta está vigente
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
}

