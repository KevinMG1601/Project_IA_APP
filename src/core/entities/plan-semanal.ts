// Entidad para programación semanal (plantilla → instancias)
export interface PlanSemanal {
  id: string; // Convención útil: PS-{empleadoId}-{YYYY-Www}
  sedeId: string; // ID de la sede
  empleadoId: string; // UID del empleado al que aplica el plan
  semanaISO: string; // Formato "YYYY-Www" para claridad (ej: "2024-W01")
  dias: {
    lunes?: string[]; // IDs de TareaBase para lunes
    martes?: string[]; // IDs de TareaBase para martes
    miercoles?: string[]; // IDs de TareaBase para miércoles
    jueves?: string[]; // IDs de TareaBase para jueves
    viernes?: string[]; // IDs de TareaBase para viernes
    sabado?: string[]; // IDs de TareaBase para sábado
    domingo?: string[]; // IDs de TareaBase para domingo
  };
  createdBy: string; // UID de quien creó el plan
  isActive: boolean; // Si el plan está activo
  createdAt: number; // Timestamp de creación
  updatedAt: number; // Timestamp de última actualización
}

// Filtros para búsqueda de planes semanales
export interface PlanSemanalFilters {
  sedeId?: string;
  empleadoId?: string;
  semanaISO?: string;
  isActive?: boolean;
  createdBy?: string;
}

// Helper para generar ID de plan semanal
export function generatePlanSemanalId(empleadoId: string, semanaISO: string): string {
  return `PS-${empleadoId}-${semanaISO}`;
}

// Helper para obtener semana ISO actual
export function getCurrentWeekISO(): string {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const pastDaysOfYear = (now.getTime() - startOfYear.getTime()) / 86400000;
  const weekNumber = Math.ceil((pastDaysOfYear + startOfYear.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${weekNumber.toString().padStart(2, '0')}`;
}
