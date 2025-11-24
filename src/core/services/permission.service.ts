import { type User, type Membership, type Role, DEFAULT_ROLE_PERMISSIONS, type Permission, type AllPermissions, db } from '../../index';
import { 
  doc, 
  getDoc, 
  collection, 
  writeBatch,
  updateDoc
} from 'firebase/firestore';

export class PermissionService {
  
  /**
   * Calcula los permisos efectivos de un usuario combinando roles y overrides
   */
  static async calculateEffectivePermissions(
    user: User,
    sedeId?: string
  ): Promise<string[]> {
    const permissions = new Set<string>();

    // 1. Agregar permisos de rol global
    const role = await this.getRole(user.roles);
    if (role && role.active) {
      role.permissions.forEach(perm => permissions.add(perm));
    }

    // 2. Si es para una sede específica, agregar permisos de membresía
    if (sedeId) {
      const membership = await this.getMembership(user.uid, sedeId);
      if (membership && membership.active) {
        // Agregar permisos de rol local
        const localRole = await this.getRole(membership.roleIds[0]);
        if (localRole && localRole.active) {
          localRole.permissions.forEach(perm => permissions.add(perm));
        }
        
        // Aplicar overrides locales
        if (membership.overrides) {
          membership.overrides.forEach((override: any) => {
            if (override.granted) {
              permissions.add(override.id);
            } else {
              permissions.delete(override.id);
            }
          });
        }
      }
    }

    // 3. Aplicar overrides globales
    if (user.overrides) {
      user.overrides.forEach(override => {
        if (override.granted) {
          permissions.add(override.id);
        } else {
          permissions.delete(override.id);
        }
      });
    }

    return Array.from(permissions);
  }

  /**
   * Verifica si un usuario tiene un permiso específico
   */
  static async hasPermission(
    user: User,
    permission: AllPermissions,
    sedeId?: string
  ): Promise<boolean> {
    const effectivePermissions = sedeId 
      ? await this.calculateEffectivePermissions(user, sedeId)
      : user.effectivePermissions;
    
    return effectivePermissions.includes(permission);
  }

  /**
   * Verifica si un usuario tiene acceso a una sede
   */
  static hasSedeAccess(user: User, sedeId: string): boolean {
    return user.sedes.includes('todas') || user.sedes.includes(sedeId);
  }

  /**
   * Verifica si un usuario tiene acceso a una zona en una sede
   */
  static async hasZonaAccess(
    user: User, 
    sedeId: string, 
    zonaId: string
  ): Promise<boolean> {
    const membership = await this.getMembership(user.uid, sedeId);
    if (!membership || !membership.active) return false;
    
    return membership.zonas.includes('todas') || membership.zonas.includes(zonaId);
  }

  /**
   * Actualiza los permisos efectivos de un usuario
   */
  static async updateUserEffectivePermissions(userId: string): Promise<void> {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) return;
    
    const user = userSnap.data() as User;
    const effectivePermissions = await this.calculateEffectivePermissions(user);
    
    await updateDoc(userRef, {
      effectivePermissions,
      updatedAt: Date.now()
    });
  }

  /**
   * Actualiza los permisos efectivos de una membresía
   */
  static async updateMembershipEffectivePermissions(
    userId: string, 
    sedeId: string
  ): Promise<void> {
    const membershipRef = doc(db, 'sedes', sedeId, 'usuarios', userId);
    const membershipSnap = await getDoc(membershipRef);
    
    if (!membershipSnap.exists()) return;
    
    const user = await this.getUser(userId);
    
    if (!user) return;
    
    const effectivePermissionsSede = await this.calculateEffectivePermissions(user, sedeId);
    
    await updateDoc(membershipRef, {
      effectivePermissionsSede,
      updatedAt: Date.now()
    });
  }

  /**
   * Asigna rol a un usuario
   */
  static async assignRoleToUser(
    userId: string,
    role: string,
    actorId: string
  ): Promise<void> {
    const batch = writeBatch(db);
    
    // Actualizar usuario
    const userRef = doc(db, 'users', userId);
    batch.update(userRef, {
      roles: role,
      updated_at: Date.now()
    });
    
    // Registrar auditoría
    const auditRef = doc(collection(db, 'permission_audit'));
    batch.set(auditRef, {
      target: { type: 'user', uid: userId },
      change: { permissionId: 'role', granted: true },
      actor: actorId,
      at: Date.now(),
      reason: `Rol asignado: ${role}`
    });
    
    await batch.commit();
    
    // Actualizar permisos efectivos
    await this.updateUserEffectivePermissions(userId);
  }

  /**
   * Asigna rol local a un usuario en una sede
   */
  static async assignLocalRoleToUser(
    userId: string,
    sedeId: string,
    roleId: string,
    actorId: string
  ): Promise<void> {
    const batch = writeBatch(db);
    
    // Actualizar membresía
    const membershipRef = doc(db, 'sedes', sedeId, 'usuarios', userId);
    batch.update(membershipRef, {
      roleId,
      updated_at: Date.now()
    });
    
    // Registrar auditoría
    const auditRef = doc(collection(db, 'permission_audit'));
    batch.set(auditRef, {
      target: { type: 'membership', uid: userId, sedeId },
      change: { permissionId: 'local_role', granted: true },
      actor: actorId,
      at: Date.now(),
      reason: `Rol local asignado: ${roleId}`
    });
    
    await batch.commit();
    
    // Actualizar permisos efectivos de la membresía
    await this.updateMembershipEffectivePermissions(userId, sedeId);
  }

  /**
   * Agrega un override de permiso a un usuario
   */
  static async addUserPermissionOverride(
    userId: string,
    permissionId: string,
    granted: boolean,
    actorId: string,
    reason?: string
  ): Promise<void> {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) return;
    
    const user = userSnap.data() as User;
    const overrides = user.overrides || [];
    
    // Remover override existente si existe
    const filteredOverrides = overrides.filter(o => o.id !== permissionId);
    
    // Agregar nuevo override
    filteredOverrides.push({ id: permissionId, granted });
    
    const batch = writeBatch(db);
    
    batch.update(userRef, {
      overrides: filteredOverrides,
      updatedAt: Date.now()
    });
    
    // Registrar auditoría
    const auditRef = doc(collection(db, 'permission_audit'));
    batch.set(auditRef, {
      target: { type: 'user', uid: userId },
      change: { permissionId, granted },
      actor: actorId,
      at: Date.now(),
      reason
    });
    
    await batch.commit();
    
    // Actualizar permisos efectivos
    await this.updateUserEffectivePermissions(userId);
  }

  // Métodos helper para obtener datos
  private static async getRole(roleId: string): Promise<Role | null> {
    const roleRef = doc(db, 'roles', roleId);
    const roleSnap = await getDoc(roleRef);
    return roleSnap.exists() ? (roleSnap.data() as Role) : null;
  }

  private static async getUser(userId: string): Promise<User | null> {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    return userSnap.exists() ? (userSnap.data() as User) : null;
  }

  private static async getMembership(userId: string, sedeId: string): Promise<Membership | null> {
    const membershipRef = doc(db, 'sedes', sedeId, 'usuarios', userId);
    const membershipSnap = await getDoc(membershipRef);
    return membershipSnap.exists() ? (membershipSnap.data() as Membership) : null;
  }

  /**
   * Inicializa los permisos por defecto del sistema
   */
  static async initializeDefaultPermissions(): Promise<void> {
    const batch = writeBatch(db);
    
    // Crear permisos básicos
    const permissions: Permission[] = [
      // Tasks
      { id: 'tasks.create', name: 'Crear Tareas', category: 'tasks', resource: 'tasks', action: 'create', active: true, updatedAt: Date.now() },
      { id: 'tasks.read', name: 'Ver Tareas', category: 'tasks', resource: 'tasks', action: 'read', active: true, updatedAt: Date.now() },
      { id: 'tasks.update', name: 'Actualizar Tareas', category: 'tasks', resource: 'tasks', action: 'update', active: true, updatedAt: Date.now() },
      { id: 'tasks.delete', name: 'Eliminar Tareas', category: 'tasks', resource: 'tasks', action: 'delete', active: true, updatedAt: Date.now() },
      { id: 'tasks.assign', name: 'Asignar Tareas', category: 'tasks', resource: 'tasks', action: 'assign', active: true, updatedAt: Date.now() },
      { id: 'tasks.approve', name: 'Aprobar Tareas', category: 'tasks', resource: 'tasks', action: 'approve', active: true, updatedAt: Date.now() },
      { id: 'tasks.update_own', name: 'Actualizar Propias Tareas', category: 'tasks', resource: 'tasks', action: 'update_own', active: true, updatedAt: Date.now() },
      
      // Users
      { id: 'users.create', name: 'Crear Usuarios', category: 'users', resource: 'users', action: 'create', active: true, updatedAt: Date.now() },
      { id: 'users.read', name: 'Ver Usuarios', category: 'users', resource: 'users', action: 'read', active: true, updatedAt: Date.now() },
      { id: 'users.update', name: 'Actualizar Usuarios', category: 'users', resource: 'users', action: 'update', active: true, updatedAt: Date.now() },
      { id: 'users.delete', name: 'Eliminar Usuarios', category: 'users', resource: 'users', action: 'delete', active: true, updatedAt: Date.now() },
      { id: 'users.assign_roles', name: 'Asignar Roles', category: 'users', resource: 'users', action: 'assign_roles', active: true, updatedAt: Date.now() },
      { id: 'users.manage', name: 'Gestionar Usuarios', category: 'users', resource: 'users', action: 'manage', active: true, updatedAt: Date.now() },
      
      // Sedes
      { id: 'sedes.create', name: 'Crear Sedes', category: 'sedes', resource: 'sedes', action: 'create', active: true, updatedAt: Date.now() },
      { id: 'sedes.read', name: 'Ver Sedes', category: 'sedes', resource: 'sedes', action: 'read', active: true, updatedAt: Date.now() },
      { id: 'sedes.update', name: 'Actualizar Sedes', category: 'sedes', resource: 'sedes', action: 'update', active: true, updatedAt: Date.now() },
      { id: 'sedes.delete', name: 'Eliminar Sedes', category: 'sedes', resource: 'sedes', action: 'delete', active: true, updatedAt: Date.now() },
      { id: 'sedes.manage', name: 'Gestionar Sedes', category: 'sedes', resource: 'sedes', action: 'manage', active: true, updatedAt: Date.now() },
      
      // Reports
      { id: 'reports.view_all', name: 'Ver Todos los Reportes', category: 'reports', resource: 'reports', action: 'view_all', active: true, updatedAt: Date.now() },
      { id: 'reports.view_own', name: 'Ver Reportes Propios', category: 'reports', resource: 'reports', action: 'view_own', active: true, updatedAt: Date.now() },
      { id: 'reports.export', name: 'Exportar Reportes', category: 'reports', resource: 'reports', action: 'export', active: true, updatedAt: Date.now() },
      
      // Settings
      { id: 'settings.modify', name: 'Modificar Configuración', category: 'settings', resource: 'settings', action: 'modify', active: true, updatedAt: Date.now() },
      { id: 'settings.view', name: 'Ver Configuración', category: 'settings', resource: 'settings', action: 'view', active: true, updatedAt: Date.now() }
    ];

    // Crear permisos
    permissions.forEach(permission => {
      const permissionRef = doc(db, 'permissions', permission.id);
      batch.set(permissionRef, permission);
    });

    // Crear roles por defecto
    Object.entries(DEFAULT_ROLE_PERMISSIONS).forEach(([roleId, config]) => {
      const role: Role = {
        id: roleId,
        name: this.getRoleDisplayName(roleId),
        description: this.getRoleDescription(roleId),
        permissions: config.permissions,
        scope: config.scope,
        active: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      
      const roleRef = doc(db, 'roles', roleId);
      batch.set(roleRef, role);
    });

    await batch.commit();
  }

  private static getRoleDisplayName(roleId: string): string {
    const names: Record<string, string> = {
      admin: 'Administrador',
      gerencia: 'Gerencia',
      jefe: 'Jefe General',
      'jefe-meseros': 'Jefe de Meseros',
      'jefe-cocina': 'Jefe de Cocina',
      empleado: 'Empleado'
    };
    return names[roleId] || roleId;
  }

  private static getRoleDescription(roleId: string): string {
    const descriptions: Record<string, string> = {
      admin: 'Acceso completo al sistema',
      gerencia: 'Acceso de gestión y supervisión',
      jefe: 'Supervisión general de operaciones',
      'jefe-meseros': 'Supervisión de área de meseros',
      'jefe-cocina': 'Supervisión de área de cocina',
      empleado: 'Operaciones básicas del empleado'
    };
    return descriptions[roleId] || '';
  }
}
