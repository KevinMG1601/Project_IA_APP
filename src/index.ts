// ========================================
// 🎯 BARREL EXPORTS CENTRALIZADO
// ========================================
// Este archivo centraliza todas las exportaciones del proyecto
// para facilitar las importaciones y mantener un solo punto de entrada

// ========================================
// 📁 APP - Configuración y Hooks
// ========================================
export { useAuth } from './app/hooks/useAuth';
export { AuthProvider } from './app/providers/AuthProvider';
export * from './app/config/firebase';

// ========================================
// 🎨 SHARED - Componentes y Utilidades Reutilizables
// ========================================
// Componentes UI Base
export { Button } from './shared/components/ui/Button/Button';
export { Icon } from './shared/components/ui/Icon/Icon';
export { LoadingSpinner } from './shared/components/ui/LoadingSpinner/LoadingSpinner';
export { default as Modal } from './shared/components/Modal';
export { default as ConfirmModal } from './shared/components/ConfirmModal';

// Utilidades
export * from './shared/utils/dateHelpers';
export * from './shared/utils/storageService';

// Servicios
export { MessageService } from './shared/services/MessageService';
export { CacheService } from './shared/services/CacheService';
export { extractFacturaData } from './shared/services/facturaAIService';
export type { FacturaAIData, FacturaAIResponse } from './shared/services/facturaAIService';

// Tema
export { theme } from './shared/theme/theme';
export type { Theme } from './shared/theme/theme';

// ========================================
// 🔐 FEATURES - Auth
// ========================================
export { default as LoginPage } from './features/auth/components/LoginPage';
export { default as ProtectedRoute } from './features/auth/components/ProtectedRoute';

// ========================================
// 📋 FEATURES - Tasks
// ========================================
export { default as TasksSummary } from './features/tasks/components/TasksSummary';
export { default as CameraModal } from './features/tasks/components/CameraModal';
export { default as EvidenceModal } from './features/tasks/components/EvidenceModal';

// ========================================
// 🚗 FEATURES - Viajes
// ========================================
export { default as ViajesSummary } from './features/viajes/components/ViajesSummary';

// ========================================
// 👥 FEATURES - Employees
// ========================================
export { default as EmployeesPage } from './features/employees/components/EmployeesPage';
export { default as CreateUserModal } from './features/employees/components/CreateUserModal';
export { default as EditUserModal } from './features/employees/components/EditUserModal';
export { useEmployeePermissions } from './features/employees/hooks/useEmployeePermissions';
export { useMetadataInitializer } from './features/employees/hooks/useMetadataInitializer';

// ========================================
// 🧭 FEATURES - Navigation
// ========================================
export { default as NavigationGrid } from './features/navigation/components/NavigationGrid';
export { default as HomeHeader } from './features/navigation/components/HomeHeader';

// ========================================
// 🧭 FEATURES - Employees
// ========================================

// ========================================
// 🏠 FEATURES - Dashboard
// ========================================
export { default as HomePage } from './features/dashboard/components/HomePage';

// ========================================
// 🏗️ CORE - Entidades y Lógica de Negocio
// ========================================
// Entidades
export type { User, PermissionOverride } from './core/entities/user';
export type { Task, TaskFilters } from './core/entities/task';
export type { Role } from './core/entities/role';
export type { Membership } from './core/entities/membership';
export type { Permission } from './core/entities/permission';
export type { Sede } from './core/entities/sede';
export type { Zona } from './core/entities/zona';
export type { Cargo } from './core/entities/cargo';
export type { TareaBase } from './core/entities/tarea-base';
export type { PlanSemanal } from './core/entities/plan-semanal';
export type { Viaje, ViajeFilters } from './core/entities/viaje';
export type { Vehiculo, VehiculoFilters } from './core/entities/vehiculo';
export type { Factura, FacturaFilters } from './core/entities/factura';

// Repositorios
export type { AuthRepository } from './core/repositories/authrepository';
export type { TaskRepository } from './core/repositories/taskrepository';

// Casos de Uso
export { GetTasks } from './core/usecases/gettasks';
export { GetTasksForToday } from './core/usecases/gettasksfortoday';
export { SignIn } from './core/usecases/signin';

// Servicios
export { PermissionService } from './core/services/permission.service';

// Constantes y tipos adicionales
export { DEFAULT_ROLE_PERMISSIONS } from './core/entities/role';
export type { AllPermissions } from './core/entities/permission';

// ========================================
// 🔧 INFRASTRUCTURE - Implementaciones Técnicas
// ========================================
export { FirebaseAuthRepository } from './infrastructure/firebase/firebase/firebaseauthrepository';
export { FirebaseTaskRepository } from './infrastructure/firebase/firebase/firebasetaskrepository';
export { FirebaseMetadataRepository } from './infrastructure/firebase/firebase/firebasemetadatarepository';
export { FirebaseViajeRepository } from './infrastructure/firebase/firebase/firebaseviajerepository';
export { FirebaseVehiculoRepository } from './infrastructure/firebase/firebase/firebasevehiculorepository';
export { FirebaseFacturaRepository } from './infrastructure/firebase/firebase/firebasefacturarepository';

// ========================================
// 🛠️ SCRIPTS - Utilidades y Scripts
// ========================================
export { createTestViaje } from './scripts/createTestViaje';

// ========================================
// 🚗 FEATURES - Viajes
// ========================================
export { default as AllViajesPage } from './features/viajes/components/AllViajesPage';

// ========================================
// 🎨 ASSETS - Recursos Estáticos
// ========================================
export { default as logoImage } from './assets/images/logo.png';

// ========================================
// 🎨 GLOBAL STYLES
// ========================================
export { default as GlobalStyle } from './shared/theme/GlobalStyle';
