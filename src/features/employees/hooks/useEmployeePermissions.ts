import { useAuth, PermissionService, type User } from "../../../index.js";
import { useState, useEffect } from "react";

interface EmployeePermissions {
  canViewAllUsers: boolean;
  canCreateUsers: boolean;
  canEditUsers: boolean;
  canDeleteUsers: boolean;
  canViewDeletedUsers: boolean;
  canAssignRoles: boolean;
  accessibleSedes: string[];
  accessibleZonas: string[];
}

export function useEmployeePermissions() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<EmployeePermissions>({
    canViewAllUsers: false,
    canCreateUsers: false,
    canEditUsers: false,
    canDeleteUsers: false,
    canViewDeletedUsers: false,
    canAssignRoles: false,
    accessibleSedes: [],
    accessibleZonas: []
  });

  useEffect(() => {
    if (!user) return;

    console.log("=== DEBUG PERMISOS ===");
    console.log("Usuario recibido:", user);
    console.log("Roles del usuario:", user.roles);
    console.log("Tipo de roles:", typeof user.roles);
    console.log("Es array?", Array.isArray(user.roles));

    const calculatePermissions = () => {
      const newPermissions: EmployeePermissions = {
        canViewAllUsers: false,
        canCreateUsers: false,
        canEditUsers: false,
        canDeleteUsers: false,
        canViewDeletedUsers: false,
        canAssignRoles: false,
        accessibleSedes: [],
        accessibleZonas: []
      };

      // Gerencia: puede ver todos los usuarios de todas las sedes
      if (user.roles?.includes("gerencia")) {
        console.log("Usuario es GERENCIA - Permisos completos");
        newPermissions.canViewAllUsers = true;
        newPermissions.canCreateUsers = true;
        newPermissions.canEditUsers = true;
        newPermissions.canDeleteUsers = true;
        newPermissions.canViewDeletedUsers = false; // Solo admin puede ver eliminados
        newPermissions.canAssignRoles = true;
        newPermissions.accessibleSedes = ["todas"];
        newPermissions.accessibleZonas = ["todas"];
      }
      
      // Admin: puede ver usuarios de su sede y gestionar roles
      else if (user.roles?.includes("admin")) {
        console.log("Usuario es ADMIN - Permisos completos");
        newPermissions.canViewAllUsers = true; // Temporal: Admin puede ver todos
        newPermissions.canCreateUsers = true;
        newPermissions.canEditUsers = true;
        newPermissions.canDeleteUsers = true;
        newPermissions.canViewDeletedUsers = true; // Solo admin puede ver eliminados
        newPermissions.canAssignRoles = true;
        newPermissions.accessibleSedes = ["todas"]; // Temporal: acceso a todas las sedes
        newPermissions.accessibleZonas = ["todas"]; // Temporal: acceso a todas las zonas
      }
      
      // Jefes (cocina y meseros): pueden ver usuarios de su sede y zona
      else if (user.roles?.includes("jefe-cocina") || user.roles?.includes("jefe-meseros")) {
        console.log("Usuario es JEFE - Permisos de zona");
        newPermissions.canViewAllUsers = false; // Solo de su sede y zona
        newPermissions.canCreateUsers = true;
        newPermissions.canEditUsers = true;
        newPermissions.canDeleteUsers = true;
        newPermissions.canViewDeletedUsers = false;
        newPermissions.canAssignRoles = false; // No pueden asignar roles
        newPermissions.accessibleSedes = user.sedes || [];
        newPermissions.accessibleZonas = user.zonas || [];
      }
      
      // Empleados: no tienen acceso a gestión de usuarios
      else {
        console.log("Usuario es EMPLEADO - Sin permisos de gestión");
        // No tienen permisos
      }

      console.log("Permisos calculados:", newPermissions);
      setPermissions(newPermissions);
    };

    calculatePermissions();
  }, [user]);

  // Función para verificar si un usuario específico es accesible
  const canAccessUser = (targetUser: User): boolean => {
    if (!user || !permissions.canViewAllUsers && !permissions.canCreateUsers) {
      return false;
    }

    // Gerencia puede ver todos
    if (permissions.canViewAllUsers) {
      return true;
    }

    console.log(`=== VERIFICANDO ACCESO A: ${targetUser.name} ===`);
    console.log("Usuario actual sedes:", user.sedes);
    console.log("Usuario actual zonas:", user.zonas);
    console.log("Target user sedes:", targetUser.sedes);
    console.log("Target user zonas:", targetUser.zonas);
    console.log("Permissions accessibleSedes:", permissions.accessibleSedes);
    console.log("Permissions accessibleZonas:", permissions.accessibleZonas);

    // Otros roles: verificar sede y zona
    const hasSedeAccess = targetUser.sedes.some(sede => 
      permissions.accessibleSedes.includes(sede) || 
      permissions.accessibleSedes.includes("todas")
    );

    const hasZonaAccess = targetUser.zonas.some(zona => 
      permissions.accessibleZonas.includes(zona) || 
      permissions.accessibleZonas.includes("todas")
    );

    console.log("Has sede access:", hasSedeAccess);
    console.log("Has zona access:", hasZonaAccess);
    console.log("Final result:", hasSedeAccess && hasZonaAccess);

    return hasSedeAccess && hasZonaAccess;
  };

  // Función para verificar si se puede editar un usuario específico
  const canEditUser = (targetUser: User): boolean => {
    console.log(`=== VERIFICANDO EDITAR USUARIO: ${targetUser.name} ===`);
    console.log("Permissions.canEditUsers:", permissions.canEditUsers);
    console.log("Target user UID:", targetUser.uid);
    console.log("Current user UID:", user?.uid);
    
    if (!permissions.canEditUsers) {
      console.log("❌ No tiene permisos para editar usuarios");
      return false;
    }
    
    // No se puede editar a sí mismo ciertos campos
    if (targetUser.uid === user?.uid) {
      console.log("❌ No se puede editar a sí mismo");
      return false; // O podrías permitir edición limitada
    }

    const canAccess = canAccessUser(targetUser);
    console.log("✅ Puede editar usuario:", canAccess);
    return canAccess;
  };

  // Función para verificar si se puede eliminar un usuario específico
  const canDeleteUser = (targetUser: User): boolean => {
    console.log(`=== VERIFICANDO ELIMINAR USUARIO: ${targetUser.name} ===`);
    console.log("Permissions.canDeleteUsers:", permissions.canDeleteUsers);
    
    if (!permissions.canDeleteUsers) {
      console.log("❌ No tiene permisos para eliminar usuarios");
      return false;
    }
    
    // No se puede eliminar a sí mismo
    if (targetUser.uid === user?.uid) {
      console.log("❌ No se puede eliminar a sí mismo");
      return false;
    }

    // Gerencia no puede eliminar admins
    if (user?.roles?.includes("gerencia") && targetUser.roles?.includes("admin")) {
      console.log("❌ Gerencia no puede eliminar admins");
      return false;
    }

    const canAccess = canAccessUser(targetUser);
    console.log("✅ Puede eliminar usuario:", canAccess);
    return canAccess;
  };

  return {
    permissions,
    canAccessUser,
    canEditUser,
    canDeleteUser,
    isLoading: !user
  };
}

