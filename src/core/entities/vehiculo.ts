import { Timestamp } from "firebase/firestore";

// Entidad para vehículos
export interface Vehiculo {
  id: string; // ID único del vehículo
  active: boolean; // Si el vehículo está activo
  marca: string; // Marca del vehículo
  modelo: string; // Modelo del vehículo
  placa: string; // Placa del vehículo
  createat: Timestamp; // Timestamp de creación
  updateat: Timestamp; // Timestamp de última actualización
}

// Filtros para búsqueda de vehículos
export interface VehiculoFilters {
  active?: boolean;
  marca?: string;
  modelo?: string;
  placa?: string;
}

