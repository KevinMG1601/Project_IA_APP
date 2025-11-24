import { Timestamp } from "firebase/firestore";

// Estados de viaje
export type ViajeStatus = "programado" | "en progreso" | "terminado" | "cancelado";

// Entidad para viajes
export interface Viaje {
  id: string; // ID único del viaje
  driverid: string; // ID del usuario conductor
  vehicleid: string; // ID del vehículo asignado
  route: {
    from: string; // Origen
    to: string; // Destino
  };
  status: ViajeStatus; // Estado actual del viaje
  inicio_programado: Timestamp | null; // Fecha/hora programada de inicio
  fin_programado: Timestamp | null; // Fecha/hora programada de fin
  inicio: Timestamp | null; // Timestamp real cuando el conductor inicia el viaje
  fin: Timestamp | null; // Timestamp real cuando el conductor finaliza el viaje
  createat: Timestamp; // Timestamp de creación
  updateat: Timestamp; // Timestamp de última actualización
}

// Filtros para búsqueda de viajes
export interface ViajeFilters {
  driverid?: string;
  vehicleid?: string;
  status?: ViajeStatus[];
  fechaDesde?: Timestamp;
  fechaHasta?: Timestamp;
}

